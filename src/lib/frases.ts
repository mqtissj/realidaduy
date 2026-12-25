// Cómo se dice cada dato: en una frase, con su unidad, su fecha y contra qué se
// compara. Todo puro y sin datos adentro: lo usan el servidor y el navegador.
//
// Dos reglas: la frase describe y no opina (sube y baja, nunca mejora o empeora),
// y el número exacto está siempre al lado de cualquier redondeo.

import type { Indicator, Observation } from "@/lib/types";
import { formatFree } from "./format.ts";

/** Lo que hace falta saber de un indicador para escribir su número. */
export type Metric = Pick<Indicator, "slug" | "unit" | "decimals">;

/* ── Números ─────────────────────────────────────────────────────── */

/** Que el signo de pesos no quede solo al final de un renglón. */
const glue = (s: string) => s.replace(/(\$|US\$) (?=[\d−])/g, "$1\u00a0");

/** 14,8 se dice "casi 15"; 7,1 se dice "7"; 34,4, "algo más de 34". */
export function inWords(v: number): string {
  const whole = Math.floor(v);
  // Redondeado: 7,4 - 7 da 0,4000000000000004 y 34,4 - 34 da 0,39999.
  const rest = round2(v - whole);
  if (rest < 0.2) return formatFree(whole);
  if (rest < 0.45) return `algo más de ${formatFree(whole)}`;
  if (rest < 0.6) return whole ? `${formatFree(whole)} y medio` : "medio";
  return rest < 0.95 ? `casi ${formatFree(whole + 1)}` : formatFree(whole + 1);
}

function write(m: Metric, v: number, short: boolean): string {
  if (m.unit === "%") return `${formatFree(v)}%`;
  if (m.unit === "USD") return `US$ ${formatFree(v, 0)}`;
  if (m.unit === "pesos") return `$ ${formatFree(v, v < 1000 ? 2 : 0)}`;
  if (m.unit === "años") return short ? formatFree(v) : `${formatFree(v)} años`;
  return formatFree(v);
}

/** El número como se escribe en el sitio, con su unidad pegada. */
export const amount = (m: Metric, v: number, short = false) => glue(write(m, v, short));

const SPOKEN = new Set(["empresas", "puestos", "inscripciones", "cada mil", "cada 100 mil"]);
/** El número suelto, sin un título al lado que diga de qué es: "82 empresas", "11,3 cada 100 mil". */
export const withUnit = (m: Metric, v: number) => `${amount(m, v)}${SPOKEN.has(m.unit) ? ` ${m.unit}` : ""}`;

/** Para una columna de números: todos con los mismos decimales, así las comas quedan una abajo de la otra. */
export const evenAmount = (m: Metric, v: number) =>
  m.unit === "pesos" || m.unit === "USD"
    ? amount(m, v, true)
    : `${formatFree(v, m.decimals)}${m.unit === "%" ? "%" : ""}`;

/** Para adentro de un gráfico: sin decimales cuando el número es grande. */
export const looseAmount = (m: Metric, v: number) =>
  Math.abs(v) >= 1000
    ? `${m.unit === "pesos" ? "$\u00a0" : ""}${formatFree(v, 0)}`
    : amount(m, round2(v), true);

export const round2 = (v: number) => Math.round(v * 100) / 100;

/* ── Períodos ────────────────────────────────────────────────────── */

const SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];
const LONG = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "setiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const ORDINAL = ["primer", "segundo", "tercer", "cuarto"];
const ORDINAL_SHORT = ["1er", "2do", "3er", "4to"];

/** "2026-11" → "nov 2026" · "2026-Q3" → "3er trim. 2026" · "2026-12-23" → "23 dic 2026" */
export function shortPeriod(p: string): string {
  const [year, rest, day] = p.split("-");
  if (!rest) return p;
  if (day) return `${Number(day)} ${SHORT[Number(rest) - 1]} ${year}`;
  if (rest[0] === "Q") return `${ORDINAL_SHORT[Number(rest[1]) - 1]} trim. ${year}`;
  if (rest[0] === "S") return `${ORDINAL_SHORT[Number(rest[1]) - 1]} sem. ${year}`;
  return `${SHORT[Number(rest) - 1]} ${year}`;
}

/** El mismo período, para meter en una frase: "noviembre de 2026", "el tercer trimestre de 2026". */
export function longPeriod(p: string): string {
  const [year, rest, day] = p.split("-");
  if (!rest) return p;
  if (rest[0] === "Q") return `el ${ORDINAL[Number(rest[1]) - 1]} trimestre de ${year}`;
  if (rest[0] === "S") return `el ${ORDINAL[Number(rest[1]) - 1]} semestre de ${year}`;
  const month = `${LONG[Number(rest) - 1]} de ${year}`;
  return day ? `${Number(day)} de ${month}` : month;
}

/** "de noviembre de 1998 a…", sin que queden "de el" ni "a el". */
export const periodRange = (from: string, to: string) =>
  `de ${longPeriod(from)} a ${longPeriod(to)}`.replace(/^de el /, "del ").replace(" a el ", " al ");

/** "2026-Q3" → "T3 26", para abajo de una columna. */
export const quarterPeriod = (p: string) => p.replace(/^\d\d(\d\d)-Q(\d)$/, "T$2 $1");

export const yearOf = (p: string) => p.slice(0, 4);
/** La época del año: "-11", "-S1", "-Q3", o nada si el dato es anual. */
export const seasonOf = (p: string) => p.slice(4);
/** El mismo período, n años antes: "2026-S1" → "2024-S1". */
export const yearsBefore = (p: string, n = 1) => `${Number(yearOf(p)) - n}${seasonOf(p)}`;

const MONTHS =
  /^(Desde|Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Setiembre|Septiembre|Octubre|Noviembre|Diciembre)/;

/** Los textos del diccionario usan rayas largas; en pantalla van comas. */
export const noDash = (s: string) => s.replace(/\s+[—–]\s+/g, ", ").replace(/[—–]/g, "-");

/** La etiqueta de un período después de la fuente: "INE, setiembre 2026", pero "INE, Censo 2023". */
export const labelText = (label: string) =>
  noDash(label)
    .replace(/^Año /, "")
    .replace(/ · /g, ", ")
    .replace(MONTHS, (m) => m.toLowerCase());

/** Solo de cuándo es, sin aclaraciones: "2025 (promedio anual)" → "2025", "Desde julio 2026" → "julio 2026". */
export const shortLabel = (label: string) =>
  labelText(label)
    .replace(/( \(|,).*/, "")
    .replace(/^desde /, "");

/* ── Frases ──────────────────────────────────────────────────────── */

const plural = (v: number, one: string, many: string) => (v < 1.2 ? one : many);

/**
 * El dato dicho en una oración. place: el departamento, si no es el del país.
 * Un indicador nuevo sin frase propia devuelve undefined y la página muestra su
 * definición; tests/frases.test.ts avisa que falta escribirla.
 */
export function sentence(m: Metric, v: number, place?: string): string | undefined {
  const s = say(m.slug, v, place);
  return s && glue(s);
}

function say(slug: string, v: number, place?: string): string | undefined {
  const n = formatFree;
  const p = inWords(v);
  const at = place ? ` en ${place}` : "";
  switch (slug) {
    case "poblacion":
      return `Las personas que contó el Censo 2023${at}.`;
    case "desempleo":
      return `De cada 100 personas que trabajan o buscan trabajo, ${p} no lo ${plural(v, "encuentra", "encuentran")}.`;
    case "empleo":
      return `De cada 100 personas de 14 años o más, ${p} tienen trabajo.`;
    case "actividad":
      return `De cada 100 personas de 14 años o más, ${p} trabajan o buscan trabajo.`;
    case "inflacion":
      return `Lo que hace un año costaba $ 100, ahora cuesta $ ${n(100 + v)}.`;
    case "pib":
      return Math.abs(v) < 0.05
        ? "El país produjo lo mismo que en el mismo trimestre del año anterior."
        : `El país produjo ${n(Math.abs(v))}% ${v < 0 ? "menos" : "más"} que en el mismo trimestre del año anterior.`;
    case "pib-per-capita":
      return `Todo lo que produjo el país en el año, repartido entre sus habitantes: US$ ${n(v, 0)} por persona.`;
    case "salario-minimo":
      return "Lo mínimo que se puede pagar por un mes de trabajo a tiempo completo.";
    case "salarios":
      return `Un sueldo que hace un año era de $ 100 pasó, en promedio, a $ ${n(100 + v)}.`;
    case "salario-real":
      return Math.abs(v) < 0.005
        ? "Con el sueldo promedio se compra lo mismo que hace un año."
        : `Con el sueldo promedio se compra ${n(Math.abs(v))}% ${v > 0 ? "más" : "menos"} que hace un año.`;
    case "mipymes":
      return `${n(v)} empresas chicas y medianas en actividad${at}.`;
    case "empleo-mipymes":
      return `${n(v)} puestos de trabajo en empresas chicas y medianas${at}.`;
    case "dolar":
      return "Lo que vale un dólar para el Banco Central. Si comprás en un cambio, pagás un poco más.";
    case "real":
      return `Un real cuesta $ ${n(v)} según el Banco Central.`;
    case "euro":
      return `Un euro cuesta $ ${n(v)} según el Banco Central.`;
    case "peso-argentino":
      return `Mil pesos argentinos cuestan $ ${n(v)} según el Banco Central.`;
    case "pobreza":
      return `De cada 100 personas, ${p} ${plural(v, "vive", "viven")} en la pobreza.`;
    case "pobreza-hogares":
      return `De cada 100 hogares, ${p} ${plural(v, "es pobre", "son pobres")}.`;
    case "esperanza-de-vida":
      return `Lo que viviría en promedio una persona que nace hoy${at}: ${n(v)} años.`;
    case "mortalidad-infantil":
      return `De cada 1.000 bebés que nacen, ${n(v)} mueren antes de cumplir un año.`;
    case "nbi-vivienda":
      return `De cada 100 hogares, ${p} tienen alguna carencia básica en la vivienda.`;
    case "nbi-confort":
      return `De cada 100 hogares, a ${p} les falta calefacción, heladera o agua caliente.`;
    case "educacion-terciaria":
      return `De cada 100 personas de 25 años o más, ${p} llegaron a un título terciario.`;
    case "analfabetismo":
      return `De cada 1.000 personas de 15 años o más, ${n(v * 10, 0)} no saben leer ni escribir.`;
    case "asistencia-media":
      return `De cada 100 adolescentes de 12 a 17 años, ${p} van al liceo o a la UTU.`;
    case "matricula-universidad-publica":
      return `${n(v)} inscripciones en carreras de grado de la UdelaR y la UTEC${at}.`;
    case "udelar-retencion":
      return `De cada 100 estudiantes de la UdelaR que vivían${at || " en el departamento"}, ${p} cursan ahí mismo.`;
    case "udelar-captacion":
      return `De cada 100 estudiantes que cursan en la UdelaR${at}, ${p} vinieron de afuera.`;
    case "udelar-solo-montevideo":
      return `De cada 100 estudiantes de la UdelaR que vivían${at || " en el departamento"}, ${p} cursan solo en Montevideo.`;
    case "homicidios":
      return `Cada 100.000 habitantes hubo ${n(v)} víctimas de homicidio.`;
    case "rapinas":
      return `Cada 100.000 habitantes se denunciaron ${n(v)} rapiñas.`;
    case "hurtos":
      return `Cada 100.000 habitantes se denunciaron ${n(v)} hurtos.`;
    case "ingreso":
      return `Lo que ingresa por mes un hogar promedio${at}: $ ${n(v, 0)}.`;
    case "informalidad":
      return `De cada 100 personas que trabajan, ${p} lo hacen en la informalidad.`;
  }
  return undefined;
}

/** De un valor a otro, en palabras. Entre porcentajes se dice en puntos porcentuales; en lo demás, en porcentaje. */
export function change(m: Metric, from: number, to: number): string {
  const d = round2(to - from);
  if (Math.abs(d) < 0.005) return "no cambió";
  const verb = d < 0 ? "bajó" : "subió";
  const size = Math.abs(d);
  if (m.unit === "%") return `${verb} ${formatFree(size)} ${size === 1 ? "punto porcentual" : "puntos porcentuales"}`;
  if (m.unit === "años") return `${verb} ${formatFree(size)} ${size === 1 ? "año" : "años"}`;
  if (from === 0) return `${verb} ${formatFree(size)}`;
  return `${verb} ${formatFree(Math.round(Math.abs((d / from) * 1000)) / 10)}%`;
}

/** Las dos puntas de una lista ya ordenada: "En una punta, Rivera (28,1%). En la otra, Flores (6,3%)." */
export function endsSentence(
  m: Metric,
  values: Record<string, number>,
  ranked: { id: string; name: string }[]
): string {
  const at = (p: { id: string }) => amount(m, values[p.id]);
  const first = ranked[0];
  const last = ranked[ranked.length - 1];
  const tied = ranked.filter((p) => values[p.id] === values[last.id]);
  const low =
    tied.length > 3
      ? `${tied.length} departamentos con ${at(last)}`
      : `${new Intl.ListFormat("es-UY").format(tied.map((p) => p.name))} (${at(last)})`;
  return `En una punta, ${first.name} (${at(first)}). En la otra, ${low}.`;
}

/** El título de la página. El de Población pregunta por departamento, pero el número grande es el del país. */
export const headline = (i: Pick<Indicator, "slug" | "question">) =>
  i.slug === "poblacion" ? "¿Cuánta gente vive en Uruguay?" : i.question;

/** Lo que cambia con la época del año: comparar un verano con un invierno confunde. */
const SEASONAL = new Set(["desempleo", "empleo", "actividad", "pobreza", "pobreza-hogares"]);
export const isSeasonal = (slug: string) => SEASONAL.has(slug);

/** Una cantidad del país es la suma de los departamentos: no sirve de referencia para comparar uno con otro. */
const COUNTS = new Set(["personas", "empresas", "puestos", "inscripciones"]);
export const isCount = (unit: string) => COUNTS.has(unit);

/** El margen de error que publica la fuente, leído de la nota del dato ("± 0,9 puntos porcentuales"). */
export function marginOf(o: Pick<Observation, "notes">): number | undefined {
  const m = /±\s*(\d+(?:,\d+)?)\s*punto/.exec(o.notes ?? "");
  return m ? Number(m[1].replace(",", ".")) : undefined;
}
