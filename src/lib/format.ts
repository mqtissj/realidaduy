// Formateo es-UY: coma decimal, punto de miles.

const byDecimals = new Map<number, Intl.NumberFormat>();
/** Armar un NumberFormat es caro y las tablas usan cientos de números: uno por cantidad de decimales. */
function nf(decimals: number): Intl.NumberFormat {
  let f = byDecimals.get(decimals);
  if (!f) {
    f = new Intl.NumberFormat("es-UY", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    byDecimals.set(decimals, f);
  }
  return f;
}

export function formatNumber(value: number, decimals = 0): string {
  return nf(decimals).format(value);
}

const free = new Intl.NumberFormat("es-UY", { maximumFractionDigits: 2 });
/**
 * El número como se lee en una frase: con los decimales que tenga, hasta dos, o
 * con los que se pidan. El negativo lleva el signo menos y no un guion.
 */
export function formatFree(value: number, decimals?: number): string {
  return (decimals === undefined ? free : nf(decimals)).format(value).replace("-", "−");
}

export function formatValue(value: number, unit: string, decimals: number): string {
  const n = formatNumber(value, decimals);
  if (unit === "%") return `${n}%`;
  if (unit === "pesos") return `$ ${n}`;
  if (unit === "USD") return `US$ ${n}`;
  if (unit === "personas" || unit === "habitantes") return n;
  if (unit === "pp") return `${n} pp`;
  return `${n} ${unit}`;
}

/** "+0,4 pp" / "−0,4 pp" / "sin cambios" — la dirección siempre lleva signo textual. */
export function formatDelta(delta: number, unit: string, decimals = 1): string {
  if (delta === 0) return "sin cambios";
  const sign = delta > 0 ? "+" : "−";
  const n = formatNumber(Math.abs(delta), decimals);
  const suffix = unit === "%" ? " pp" : unit === "personas" ? "" : ` ${unit}`;
  return `${sign}${n}${suffix}`;
}

const compact = new Intl.NumberFormat("es-UY", { notation: "compact", maximumFractionDigits: 1 });
/** "12,5 k". El navegador escribe "K" hasta 9.999 y "k" de ahí en más: se deja siempre "k". */
export function formatCompact(value: number): string {
  return compact.format(value).replace("K", "k");
}

/** Formato compacto para las leyendas del mapa, según la unidad del indicador. */
export function legendFormat(unit: string, decimals: number): (v: number) => string {
  if (unit === "%") return (v) => `${formatNumber(v, Math.min(decimals, 1))}%`;
  if (unit === "pesos") return (v) => `$ ${formatCompact(v)}`;
  if (unit === "USD") return (v) => `US$ ${formatCompact(v)}`;
  return (v) => formatCompact(v);
}

/** "¿Cómo evolucionó el desempleo?" → "como-evoluciono-el-desempleo" */
export function toSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
