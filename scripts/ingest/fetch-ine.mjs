// Ingesta de los indicadores MENSUALES del INE: IPC, ECH (actividad, empleo y
// desempleo) e IMS. Son los únicos que cambian todos los meses y hasta ahora se
// cargaban a mano, así que la tarea automática mensual no los tocaba.
//
// Genera src/data/observations/ine-mensual.ts con provenance completo.
// Uso:
//   node scripts/ingest/fetch-ine.mjs                # desde 2024-01 hasta hoy
//   node scripts/ingest/fetch-ine.mjs --desde 2026-01
//   node scripts/ingest/fetch-ine.mjs --fresh        # ignora la caché
//
// Fuente: cada informe técnico del INE tiene una URL predecible
//   gub.uy/instituto-nacional-estadistica/comunicacion/publicaciones/<serie>-<mes>-<año>
// y una frase resumen con las cifras. El script parsea esa frase.
//
// El salario real no está en esa frase: sale del informe completo del IMS que
// la página enlaza en www5.ine.gub.uy (cuadro 2, "IPC, IMS Real…"). Antes de
// escribirlo se controla que sea el mismo informe y que cierre con la cuenta
// (1 + IMS nominal) / (1 + IPC) − 1.
//
// Filosofía (igual que el resto de la ingesta): ante la duda, romper. Si el INE
// cambia la redacción, el script FALLA en vez de escribir datos incompletos en
// silencio. Un archivo con menos observaciones que el anterior también aborta.

import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import tls from "node:tls";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = path.join(ROOT, "src", "data", "observations", "ine-mensual.ts");
const CACHE = path.join(ROOT, "scripts", "ingest", ".cache", "ine");
const CERTS = path.join(ROOT, "scripts", "ingest", "certs", "ine-intermedios.pem");
const BASE =
  "https://www.gub.uy/instituto-nacional-estadistica/comunicacion/publicaciones";
const TODAY = new Date().toISOString().slice(0, 10);

// El WAF de gub.uy responde 403 a clientes sin User-Agent de navegador.
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";

// "setiembre", no "septiembre": es la grafía que usa el INE en sus URLs.
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre",
];
// El INE escribe las dos formas en el cuerpo de las páginas.
const ALIAS_MES = { septiembre: "setiembre" };

// www5.ine.gub.uy (informe completo del IMS) manda un intermedio equivocado: se
// suma el correcto, como en fetch-ine-anuales.mjs.
const intermedios = (await readFile(CERTS, "utf8")).match(
  /-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g
);
tls.setDefaultCACertificates([...tls.getCACertificates("default"), ...intermedios]);

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const DESDE = opt("--desde", "2024-01");
const FRESH = flag("--fresh");
// Los últimos meses se re-consultan siempre: el INE a veces corrige un informe
// después de publicarlo.
const REVALIDAR_MESES = 3;

/** Texto plano, sin acentos ni etiquetas: los regex quedan inmunes al encoding. */
function normalize(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** "0,24" → 0.24 (coma decimal del INE). */
function num(raw, campo, url) {
  const v = Number(raw.replace(/−/g, "-").replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(v)) throw new Error(`No se pudo leer ${campo} ("${raw}") en ${url}`);
  return v;
}

const RANGOS = {
  "inflacion-interanual": [-10, 100],
  "tasa-desempleo": [0, 40],
  "tasa-empleo": [20, 80],
  "tasa-actividad": [20, 90],
  "indice-medio-salarios": [-20, 200],
  "salario-real": [-30, 30],
};

function checkRango(indicatorId, value, url) {
  const [min, max] = RANGOS[indicatorId];
  if (value < min || value > max) {
    throw new Error(`${indicatorId} = ${value} fuera del rango [${min}, ${max}] en ${url}`);
  }
}

// `slugs`: cómo arranca la dirección del informe; si hay varias, se prueban en
// orden. `plazoDias`: días desde que termina el mes hasta que el informe ya
// tendría que estar. De enero de 2024 a octubre de 2026 el INE nunca tardó más
// de 5 días con el IPC, 31 con el IMS y 36 con la ECH.
const SERIES = [
  {
    key: "ipc",
    slugs: ["indice-precios-del-consumo-ipc"],
    plazoDias: 7,
    // "El IPC de Agosto 2026 registro una variacion mensual de 0,24%,
    //  acumulada en el ano 3,65% y en los ultimos 12 meses de 4,55%"
    re: /variacion mensual de ([-−]?[\d.,]+) ?%,? acumulada en el ano (?:de )?(?:([-−]?[\d.,]+) ?% )?y en los ultimos 12 meses (?:de )?([-−]?[\d.,]+) ?%/i,
    build([mensual, acumulada = null, interanual], ctx) {
      const acum = acumulada ?? interanual;
      return [
        {
          indicatorId: "inflacion-interanual",
          value: interanual,
          notes: `Variación mensual: ${ctx.fmt(mensual)}%. Acumulada en el año: ${ctx.fmt(acum)}%. Informe técnico del INE publicado el ${ctx.publicado}.`,
        },
      ];
    },
  },
  {
    key: "ech",
    slugs: ["actividad-empleo-desempleo-ech"],
    plazoDias: 40,
    // "la tasa de actividad se situo en 64,1%, la tasa de empleo en 59,6%
    //  y la tasa de desempleo en 7,0%"
    re: /tasa de actividad se situo en ([-−]?[\d.,]+) ?%,? la tasa de empleo en ([-−]?[\d.,]+) ?% y la tasa de desempleo en ([-−]?[\d.,]+) ?%/i,
    build([actividad, empleo, desempleo], ctx) {
      // Chequeo cruzado: desempleo = (actividad − empleo) / actividad × 100.
      // Si el orden de captura se rompiera, esto lo detecta.
      const esperado = ((actividad - empleo) / actividad) * 100;
      if (Math.abs(esperado - desempleo) > 0.4) {
        throw new Error(
          `ECH ${ctx.period}: desempleo ${desempleo}% no cierra con actividad ${actividad}% y empleo ${empleo}% (esperado ~${esperado.toFixed(1)}%) en ${ctx.url}`
        );
      }
      const nota = `Informe técnico del INE publicado el ${ctx.publicado}.`;
      return [
        { indicatorId: "tasa-actividad", value: actividad, notes: nota },
        { indicatorId: "tasa-empleo", value: empleo, notes: nota },
        { indicatorId: "tasa-desempleo", value: desempleo, notes: nota },
      ];
    },
    // El boletín técnico que enlaza la página abre las tres tasas por sexo
    // (cuadro 2) y por grupos de edad (cuadro 3). Los publica desde mayo de
    // 2025: de ahí en adelante, si un boletín no los trae, el script falla.
    desglose: {
      desde: "2025-05",
      link: /href="(https:\/\/www5\.ine\.gub\.uy\/[^"]+\.html)"/i,
      cuadros: [
        {
          dimension: "sexo",
          cabecera: "Sexo Actividad (%) Empleo (%) Desempleo (%)",
          grupos: [
            { fila: "Hombres", group: "hombres", label: "Hombres" },
            { fila: "Mujeres", group: "mujeres", label: "Mujeres" },
          ],
        },
        {
          dimension: "edad",
          cabecera: "Edad Actividad (%) Empleo (%) Desempleo (%)",
          grupos: [
            { fila: "14 a 24", group: "14-24", label: "14 a 24 años" },
            { fila: "25 a 29", group: "25-29", label: "25 a 29 años" },
            { fila: "30 a 34", group: "30-34", label: "30 a 34 años" },
            { fila: "35 a 44", group: "35-44", label: "35 a 44 años" },
            { fila: "45 a 54", group: "45-54", label: "45 a 54 años" },
            { fila: "55 a 64", group: "55-64", label: "55 a 64 años" },
            { fila: "65 y mas", group: "65+", label: "65 años o más" },
          ],
        },
      ],
    },
  },
  {
    key: "ims",
    // En octubre de 2026 el INE sacó "(IMS)" del título y la dirección cambió.
    slugs: ["indice-medio-salarios-ims", "indice-medio-salarios"],
    plazoDias: 32,
    re: /variacion mensual de ([-−]?[\d.,]+) ?%,? acumulada en el ano (?:de )?(?:([-−]?[\d.,]+) ?% )?y en los ultimos 12 meses (?:de )?([-−]?[\d.,]+) ?%/i,
    build([mensual, acumulada = null, interanual], ctx) {
      const acum = acumulada ?? interanual;
      return [
        {
          indicatorId: "indice-medio-salarios",
          value: interanual,
          notes: `Variación nominal interanual. Mensual: ${ctx.fmt(mensual)}%; acumulada en el año: ${ctx.fmt(acum)}%. Informe técnico del INE publicado el ${ctx.publicado}.`,
        },
      ];
    },
    completo: {
      link: /href="(https:\/\/www5\.ine\.gub\.uy\/[^"]+\.html)"/i,
      // Cuadro 2, columnas índice, mes, acumulado en el año y últimos 12 meses:
      // "Indice de precios del consumo 361,20 0,24 3,65 4,55
      //  Indice Medio de Salarios REAL 147,45 0,07 1,43 1,28"
      re: /Indice de precios del consumo [\d.,]+ [-−]?[\d.,]+ [-−]?[\d.,]+ ([-−]?[\d.,]+) Indice Medio de Salarios REAL [\d.,]+ ([-−]?[\d.,]+) ([-−]?[\d.,]+) ([-−]?[\d.,]+)/i,
      build([ipc, mensual, acumulada, interanual], [, , nominal], ctx) {
        const ipcSerie = ctx.observado("inflacion-interanual");
        if (ipcSerie !== undefined && Math.abs(ipcSerie - ipc) > 0.005) {
          throw new Error(
            `IMS ${ctx.period}: el informe completo trae un IPC de ${ipc}% y el informe del IPC, ${ipcSerie}%. Revisar ${ctx.url}`
          );
        }
        const cuenta = ((1 + nominal / 100) / (1 + ipc / 100) - 1) * 100;
        if (Math.abs(cuenta - interanual) > 0.05) {
          throw new Error(
            `IMS ${ctx.period}: salario real ${interanual}% no cierra con IMS ${nominal}% e IPC ${ipc}% (esperado ~${cuenta.toFixed(2)}%) en ${ctx.url}`
          );
        }
        return [
          {
            indicatorId: "salario-real",
            value: interanual,
            notes: `Variación real interanual: el IMS nominal (${ctx.fmt(nominal)}%) descontada la inflación (${ctx.fmt(ipc)}%). Mensual: ${ctx.fmt(mensual)}%; acumulada en el año: ${ctx.fmt(acumulada)}%. Informe técnico del INE publicado el ${ctx.publicado}, cuadro 2.`,
          },
        ];
      },
    },
  },
];

/**
 * Período REAL del informe, leído del <title> de la página.
 *
 * No se puede confiar en el slug: /…-ipc-enero-2024 responde 200 y sirve el
 * informe de DICIEMBRE 2023 (antes de 2025 el INE nombraba la publicación por
 * el mes en que salía, no por el mes al que refiere). Tomar el período de la
 * URL habría cargado los números de un mes con la etiqueta de otro.
 */
function periodoDelTitulo(html, url) {
  const raw = /<title>([\s\S]*?)<\/title>/i.exec(html);
  if (!raw) throw new Error(`Página sin <title>: ${url}`);
  const titulo = normalize(raw[1]).split("|")[0];
  const m = new RegExp(`\\b(${MESES.join("|")}|septiembre)\\s+(\\d{4})\\b`, "i").exec(titulo);
  if (!m) throw new Error(`No se pudo leer el mes del título "${titulo}": ${url}`);
  const mes = ALIAS_MES[m[1].toLowerCase()] ?? m[1].toLowerCase();
  const idx = MESES.indexOf(mes);
  return {
    period: `${m[2]}-${String(idx + 1).padStart(2, "0")}`,
    periodLabel: `${mes[0].toUpperCase()}${mes.slice(1)} ${m[2]}`,
  };
}

/** Página del informe de un mes, probando cada dirección conocida; null si no está. */
async function buscarInforme(serie, year, month, revalidar) {
  for (const slug of serie.slugs) {
    const url = `${BASE}/${slug}-${MESES[month - 1]}-${year}`;
    const html = await getHtml(url, revalidar);
    if (html !== null) return { url, html };
  }
  return null;
}

// La corrida mensual de GitHub no tiene a nadie mirando: un error pasajero de
// gub.uy no puede tirarla. Errores de red, 429 y 5xx se reintentan dos veces;
// un 404 no, porque significa que el informe todavía no salió.
const ESPERAS_MS = [3000, 10000];

async function pedir(url) {
  for (let intento = 0; ; intento++) {
    const ultimo = intento === ESPERAS_MS.length;
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "es-UY,es" } });
      if (ultimo || (res.status !== 429 && res.status < 500)) return res;
      console.warn(`HTTP ${res.status} en ${url}: reintento`);
    } catch (err) {
      if (ultimo) throw err;
      console.warn(`${err.message} en ${url}: reintento`);
    }
    await new Promise((r) => setTimeout(r, ESPERAS_MS[intento]));
  }
}

async function getHtml(url, revalidar) {
  await mkdir(CACHE, { recursive: true });
  const file = path.join(CACHE, url.split("/").pop() + ".html");
  if (!FRESH && !revalidar && existsSync(file)) return readFile(file, "utf8");

  const res = await pedir(url);
  if (res.status === 404) return null; // todavía no publicado
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
  const html = await res.text();
  await writeFile(file, html);
  return html;
}

/** Texto normalizado del informe completo. Se guarda solo el texto: el HTML
 * trae los gráficos embebidos y pesa casi 5 MB por mes. */
async function getTextoCompleto(url, revalidar) {
  const file = path.join(CACHE, "completo-" + decodeURIComponent(url.split("/").pop()).replace(/[^\w.-]+/g, "-") + ".txt");
  if (!FRESH && !revalidar && existsSync(file)) return readFile(file, "utf8");

  let res;
  try {
    res = await pedir(url);
  } catch (e) {
    const code = e.cause?.code ?? "";
    if (/CERT|SIGNATURE|ISSUER/.test(code)) {
      throw new Error(
        `TLS (${code}) en ${url}: el INE cambió de certificado. Revisar scripts/ingest/certs/ine-intermedios.pem`
      );
    }
    throw e;
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
  const texto = normalize(await res.text());
  await writeFile(file, texto);
  return texto;
}

function mesesEntre(desde, hasta) {
  const out = [];
  const [y0, m0] = desde.split("-").map(Number);
  const [y1, m1] = hasta.split("-").map(Number);
  for (let y = y0, m = m0; y < y1 || (y === y1 && m <= m1); m === 12 ? ((y += 1), (m = 1)) : (m += 1)) {
    out.push([y, m]);
  }
  return out;
}

const hoy = new Date();
const HASTA = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
const meses = mesesEntre(DESDE, HASTA);
const revalidarDesde = meses.length - REVALIDAR_MESES;

// Clave `${indicatorId}|${period}` → observación. Dos URLs pueden resolver al
// mismo informe (ver periodoDelTitulo), así que se deduplica por período real.
const porClave = new Map();
// Aperturas por sexo y edad, aparte: nunca se mezclan con los totales.
const desgloses = new Map();
// Informes que ya tendrían que estar y no aparecieron. Un 404 puede ser "todavía
// no salió" o "cambió la dirección": sin este control, el segundo caso pasaba
// en silencio (el IMS de octubre de 2026 faltó así en la corrida de diciembre).
const atrasados = [];
const fmt = (n) => String(n).replace(".", ",");

for (const serie of SERIES) {
  const periodos = new Set();
  const faltantes = [];
  for (const [idx, [year, month]] of meses.entries()) {
    const informe = await buscarInforme(serie, year, month, idx >= revalidarDesde);
    if (informe === null) {
      faltantes.push(`${year}-${String(month).padStart(2, "0")}`);
      continue;
    }
    const { url, html } = informe;
    const texto = normalize(html);
    const { period, periodLabel } = periodoDelTitulo(html, url);
    // El informe puede referirse a un mes anterior al del slug: si cae fuera
    // del rango pedido, se ignora en vez de ensuciar la serie.
    if (period < DESDE || period > HASTA) continue;

    const m = serie.re.exec(texto);
    if (!m) {
      throw new Error(
        `No se pudo parsear ${serie.key} ${period}: el INE cambió la redacción. Revisar ${url}`
      );
    }
    const valores = m
      .slice(1, 4)
      .map((raw, i) => (raw === undefined ? undefined : num(raw, `campo ${i + 1}`, url)));

    const fecha = /informes tecnicos (\d{2}\/\d{2}\/\d{4})/i.exec(texto);
    const publicado = fecha ? fecha[1] : "fecha no informada";
    const ctx = {
      period, periodLabel, url, publicado, fmt,
      observado: (indicatorId) => porClave.get(`${indicatorId}|${period}`)?.value,
    };
    const nuevas = serie.build(valores, ctx);

    if (serie.completo) {
      const link = serie.completo.link.exec(html);
      if (!link) throw new Error(`${serie.key} ${period}: la página no enlaza el informe completo. Revisar ${url}`);
      const urlCompleto = new URL(link[1]).href;
      const completo = await getTextoCompleto(urlCompleto, idx >= revalidarDesde);
      // Mismo informe: su frase resumen tiene que repetir la variación interanual de la página.
      const resumen = serie.re.exec(completo);
      if (!resumen || num(resumen[3], "interanual", urlCompleto) !== valores[2]) {
        throw new Error(`${serie.key} ${period}: el informe completo no coincide con la página. Revisar ${urlCompleto}`);
      }
      const mc = serie.completo.re.exec(completo);
      if (!mc) {
        throw new Error(
          `No se pudo parsear el informe completo de ${serie.key} ${period}: el INE cambió el cuadro. Revisar ${urlCompleto}`
        );
      }
      const valoresCompleto = mc.slice(1).map((raw, i) => num(raw, `cuadro, campo ${i + 1}`, urlCompleto));
      const ctxCompleto = { ...ctx, url: urlCompleto };
      for (const o of serie.completo.build(valoresCompleto, valores, ctxCompleto)) {
        nuevas.push({ ...o, sourceUrl: urlCompleto });
      }
    }

    if (serie.desglose && period >= serie.desglose.desde) {
      const link = serie.desglose.link.exec(html);
      if (!link) throw new Error(`${serie.key} ${period}: la página no enlaza el boletín técnico. Revisar ${url}`);
      const urlBoletin = new URL(link[1]).href;
      const boletin = await getTextoCompleto(urlBoletin, idx >= revalidarDesde);
      const N = "([\\d.,]+)";
      for (const cuadro of serie.desglose.cuadros) {
        const i = boletin.indexOf(cuadro.cabecera);
        if (i < 0) throw new Error(`${serie.key} ${period}: el boletín no tiene el cuadro por ${cuadro.dimension}. Revisar ${urlBoletin}`);
        const bloque = boletin.slice(i, boletin.indexOf("Fuente:", i));
        const fila = (nombre) => {
          const m = new RegExp(`${nombre} ${N} ${N} ${N}`).exec(bloque);
          if (!m) throw new Error(`${serie.key} ${period}: falta la fila «${nombre}» del cuadro por ${cuadro.dimension}. Revisar ${urlBoletin}`);
          return m.slice(1).map((raw) => num(raw, nombre, urlBoletin));
        };
        // La fila del total tiene que ser la de la página: mismo informe.
        if (fila("Total pais").some((v, j) => v !== valores[j]))
          throw new Error(`${serie.key} ${period}: el total del cuadro por ${cuadro.dimension} no coincide con la página. Revisar ${urlBoletin}`);
        for (const g of cuadro.grupos) {
          const [actividad, empleo, desempleo] = fila(g.fila);
          const esperado = ((actividad - empleo) / actividad) * 100;
          if (Math.abs(esperado - desempleo) > 0.6)
            throw new Error(`${serie.key} ${period}, ${g.label}: desempleo ${desempleo}% no cierra con actividad ${actividad}% y empleo ${empleo}%. Revisar ${urlBoletin}`);
          const nota = `Boletín técnico del INE, cuadro por ${cuadro.dimension}.`;
          for (const [indicatorId, value] of [["tasa-actividad", actividad], ["tasa-empleo", empleo], ["tasa-desempleo", desempleo]]) {
            if (value < 0 || value > 100) throw new Error(`${indicatorId} ${g.label} = ${value} fuera de rango en ${urlBoletin}`);
            desgloses.set(`${indicatorId}|${period}|${cuadro.dimension}|${g.group}`, {
              indicatorId, period, periodLabel, value, sourceUrl: urlBoletin, retrievedAt: TODAY, notes: nota,
              breakdown: { dimension: cuadro.dimension, group: g.group, label: g.label },
            });
          }
        }
      }
    }

    for (const o of nuevas) {
      checkRango(o.indicatorId, o.value, url);
      const clave = `${o.indicatorId}|${period}`;
      const previa = porClave.get(clave);
      if (previa && previa.value !== o.value) {
        throw new Error(
          `${clave}: dos informes con valores distintos (${previa.value} en ${previa.sourceUrl}, ${o.value} en ${o.sourceUrl ?? url})`
        );
      }
      porClave.set(clave, {
        ...o,
        territoryId: "UY",
        period,
        periodLabel,
        status: "OFFICIAL",
        demo: false,
        sourceUrl: o.sourceUrl ?? url,
        retrievedAt: TODAY,
      });
    }
    periodos.add(period);
  }
  if (periodos.size === 0) {
    throw new Error(`La serie ${serie.key} no devolvió ningún informe: ¿cambió la URL del INE?`);
  }
  // Desde el primer mes que trajo, no puede faltar ninguno con el plazo vencido.
  const primero = [...periodos].sort()[0];
  for (const [year, month] of meses) {
    const period = `${year}-${String(month).padStart(2, "0")}`;
    const dias = (hoy - Date.UTC(year, month, 0)) / 86_400_000; // desde el último día del mes
    if (period > primero && !periodos.has(period) && dias > serie.plazoDias) {
      atrasados.push(`${serie.key.toUpperCase()}-${period}`);
    }
  }
  const ultimosFaltantes = faltantes.slice(-2).join(", ");
  console.log(
    `${serie.key}: ${periodos.size} informes` +
      (faltantes.length ? ` (sin publicar: ${faltantes.length}${ultimosFaltantes ? `, últimos ${ultimosFaltantes}` : ""})` : "")
  );
}

if (atrasados.length > 0) {
  console.warn(
    `AVISO: ya tendrían que estar publicados y no aparecen: ${atrasados.join(", ")}. Revisar si el INE cambió la dirección (campo \`slugs\`).`
  );
}
// En la corrida mensual, el aviso llega al pull request y la deja en rojo.
if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, `atrasados=${atrasados.join(" ")}\n`);
}

const observaciones = [...porClave.values()];

// Nunca achicar el archivo sin querer: si hay menos datos que antes, algo falló.
if (existsSync(OUT) && !flag("--force")) {
  const previo = (await readFile(OUT, "utf8")).match(/indicatorId:/g)?.length ?? 0;
  if (observaciones.length + desgloses.size < previo) {
    throw new Error(
      `Se generaron ${observaciones.length + desgloses.size} observaciones y antes había ${previo}. Abortado; usar --force si el recorte es intencional.`
    );
  }
}

observaciones.sort(
  (a, b) => a.indicatorId.localeCompare(b.indicatorId) || a.period.localeCompare(b.period)
);

const lineas = observaciones.map(
  (o) =>
    `  { indicatorId: ${JSON.stringify(o.indicatorId)}, territoryId: "UY", period: ${JSON.stringify(o.period)}, periodLabel: ${JSON.stringify(o.periodLabel)}, value: ${o.value}, status: "OFFICIAL", demo: false, sourceUrl: ${JSON.stringify(o.sourceUrl)}, retrievedAt: ${JSON.stringify(o.retrievedAt)}, notes: ${JSON.stringify(o.notes)} },`
);

const lineasDesglose = [...desgloses.values()]
  .sort(
    (a, b) =>
      a.indicatorId.localeCompare(b.indicatorId) ||
      a.breakdown.dimension.localeCompare(b.breakdown.dimension) ||
      a.period.localeCompare(b.period)
  )
  .map(
    (o) =>
      `  { indicatorId: ${JSON.stringify(o.indicatorId)}, territoryId: "UY", period: ${JSON.stringify(o.period)}, periodLabel: ${JSON.stringify(o.periodLabel)}, value: ${o.value}, status: "OFFICIAL", demo: false, sourceUrl: ${JSON.stringify(o.sourceUrl)}, retrievedAt: ${JSON.stringify(o.retrievedAt)}, notes: ${JSON.stringify(o.notes)}, breakdown: { dimension: ${JSON.stringify(o.breakdown.dimension)}, group: ${JSON.stringify(o.breakdown.group)}, label: ${JSON.stringify(o.breakdown.label)} } },`
  );

const porIndicador = [...new Set(observaciones.map((o) => o.indicatorId))]
  .map((id) => {
    const serie = observaciones.filter((o) => o.indicatorId === id);
    return `//   ${id}: ${serie.length} meses (${serie[0].period} → ${serie[serie.length - 1].period})`;
  })
  .join("\n");

const file = `import type { Observation } from "@/lib/types";

// GENERADO por scripts/ingest/fetch-ine.mjs — no editar a mano.
// Última ejecución: ${TODAY}. Fuente: informes técnicos del INE (IPC, ECH e IMS),
// una publicación por mes en gub.uy. El script valida el rango de cada valor y
// que el desempleo cierre con las tasas de actividad y empleo antes de escribir.
// El salario real sale del informe completo del IMS (cuadro 2) y se controla
// contra la cuenta con el IMS nominal y el IPC del mismo mes.
${porIndicador}

export const ineMensualObservations: Observation[] = [
${lineas.join("\n")}
];

// Aperturas por sexo y por edad del boletín técnico de la ECH (desde ${[...desgloses.values()].map((o) => o.period).sort()[0] ?? "—"}).
export const ineMensualDesgloses: Observation[] = [
${lineasDesglose.join("\n")}
];
`;

await writeFile(OUT, file);
console.log(`\n${observaciones.length} observaciones y ${desgloses.size} aperturas → ${OUT}`);
