// Descarga archivos grandes a disco y, si la conexión se corta, sigue desde
// donde quedó.
//
// catalogodatos.gub.uy cierra las conexiones que tardan. El 05/12/2026 cortó a
// los tres minutos y medio la de delitos (27 de 383 MB) y la de elecciones
// (20,5 de 21,2 MB), y la actualización mensual no salió. Reintentar desde cero
// no alcanza: en un día lento se vuelve a cortar en el mismo lugar. El servidor
// acepta pedidos por rango, así que cada intento pide solo lo que falta.

import { mkdir, open, readFile, rename, rm } from "node:fs/promises";
import path from "node:path";

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const mb = (bytes) => (bytes / 1e6).toFixed(1).replace(".", ",");

/** Un error que no se arregla reintentando (un 404, por ejemplo). */
class Definitivo extends Error {}

/**
 * Descarga `url` en `destino`. El archivo aparece recién cuando está completo:
 * mientras tanto se escribe en `<destino>.parcial`.
 *
 * Mientras cada intento traiga algo nuevo, sigue: espera el primer valor de
 * `esperasMs` y pide el resto. Si un intento no trae nada, la espera crece, y
 * cuando la lista se termina abandona. También abandona al pasar `limiteMs` en
 * total. `sinDatosMs`: cuánto aguanta una conexión abierta que no manda nada.
 */
export async function descargar(url, destino, opciones = {}) {
  const {
    headers = {},
    esperasMs = [2_000, 5_000, 15_000, 30_000],
    limiteMs = 15 * 60_000,
    sinDatosMs = 60_000,
  } = opciones;
  const parcial = `${destino}.parcial`;
  const limite = Date.now() + limiteMs;
  await mkdir(path.dirname(destino), { recursive: true });

  let bajado = 0;
  let total = null; // tamaño del archivo según el servidor
  let version = null; // ETag: evita pegar pedazos de dos versiones distintas
  let sinAvance = 0;

  /** Un pedido: agrega lo que falta al archivo parcial. Corta si no llega nada. */
  async function intento() {
    const control = new AbortController();
    const vigia = setTimeout(() => control.abort(new Error("el servidor dejó de mandar datos")), sinDatosMs);
    try {
      const res = await fetch(url, {
        signal: control.signal,
        headers: {
          ...headers,
          // Comprimido, los bytes en disco no coincidirían con los del rango.
          "Accept-Encoding": "identity",
          ...(bajado > 0 && { Range: `bytes=${bajado}-` }),
          ...(bajado > 0 && version && { "If-Range": version }),
        },
      });
      if (res.status !== 200 && res.status !== 206) {
        await res.body?.cancel();
        const pasajero = res.status === 429 || res.status >= 500;
        throw new (pasajero ? Error : Definitivo)(`HTTP ${res.status} en ${url}`);
      }
      // Un 200 trae el archivo entero: es el primer pedido, el servidor no hace
      // rangos o el archivo cambió en el medio. En los tres casos, de cero.
      if (res.status === 200) {
        bajado = 0;
        total = Number(res.headers.get("content-length")) || null;
      } else {
        const rango = /^bytes (\d+)-\d+\/(\d+)$/.exec(res.headers.get("content-range") ?? "");
        if (!rango || Number(rango[1]) !== bajado) {
          throw new Definitivo(`Rango inesperado "${res.headers.get("content-range")}" en ${url}`);
        }
        total = Number(rango[2]);
      }
      // Los ETag débiles (W/…) no sirven para If-Range.
      const etag = res.headers.get("etag");
      version = etag && !etag.startsWith("W/") ? etag : null;

      const archivo = await open(parcial, bajado > 0 ? "a" : "w");
      try {
        for await (const trozo of res.body) {
          await archivo.appendFile(trozo);
          bajado += trozo.length;
          vigia.refresh();
          if (Date.now() > limite) throw new Definitivo(`Más de ${Math.round(limiteMs / 60_000)} minutos`);
        }
      } finally {
        await archivo.close();
      }
      if (total !== null && bajado !== total) throw new Error("la conexión se cortó");
    } finally {
      clearTimeout(vigia);
    }
  }

  try {
    for (;;) {
      const antes = bajado;
      try {
        await intento();
        break;
      } catch (err) {
        const motivo = err.cause?.message ?? err.message;
        sinAvance = bajado > antes ? 0 : sinAvance + 1;
        const espera = esperasMs[sinAvance];
        if (err instanceof Definitivo || espera === undefined || Date.now() + espera > limite) {
          const progreso = bajado > 0 ? ` (${mb(bajado)}${total ? ` de ${mb(total)}` : ""} MB bajados)` : "";
          throw new Error(`No se pudo descargar ${url}: ${motivo}${progreso}`, { cause: err });
        }
        console.warn(
          bajado > 0
            ? `  se cortó en ${mb(bajado)}${total ? ` de ${mb(total)}` : ""} MB (${motivo}): sigo desde ahí`
            : `  ${motivo}: reintento`
        );
        await pausa(espera);
      }
    }
    await rename(parcial, destino);
  } finally {
    await rm(parcial, { force: true });
  }
}

/** Como `descargar`, y devuelve el texto (UTF-8, sin BOM, igual que `res.text()`). */
export async function descargarTexto(url, destino, opciones) {
  await descargar(url, destino, opciones);
  return leerTexto(destino);
}

export async function leerTexto(archivo) {
  return (await readFile(archivo, "utf8")).replace(/^\uFEFF/, "");
}
