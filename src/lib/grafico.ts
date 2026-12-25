// Las cuentas de los gráficos: ejes, rótulos que no se pisan y escalas. Sin React
// y sin DOM, para poder probarlas (tests/grafico.test.ts).

import { yearOf } from "./frases.ts";

export interface SeriesPoint {
  period: string;
  value: number;
  /** Margen de error que publica la fuente, si lo publica. */
  margin?: number;
  /** Cambió el método: este dato no se compara con los de antes. */
  breakBefore?: boolean;
}

export type XY = [x: number, y: number];

/** Coordenadas con un decimal: más no se ve y el HTML pesa el doble. */
export const r1 = (n: number) => Math.round(n * 10) / 10 || 0;

export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

/** Un salto redondo para los ejes: 1, 2 o 5 por una potencia de diez. */
export function niceStep(x: number): number {
  const e = 10 ** Math.floor(Math.log10(x));
  const m = x / e;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e;
}

/**
 * Ancho aproximado de un texto en Source Sans 3. El servidor no puede medir, y
 * alcanza para que dos rótulos no se pisen.
 */
export function textWidth(text: string, px: number): number {
  let w = 0;
  for (const c of text) {
    if (/[.,:;'i l|\u00a0]/.test(c)) w += 0.27;
    else if (/[mw%M]/.test(c)) w += 0.82;
    else if (/[A-ZÁÉÍÓÚÑ]/.test(c)) w += 0.6;
    else w += 0.5;
  }
  return w * px;
}

export const linePath = (points: XY[]) => points.map(([x, y], k) => `${k ? "L" : "M"}${r1(x)} ${r1(y)}`).join("");

/**
 * Por dónde pasa la línea entre dos x: lo más alto (Math.min) o lo más bajo
 * (Math.max). Sirve para apoyar un rótulo sin pisarla.
 */
export function lineExtreme(points: XY[], x0: number, x1: number, pick: typeof Math.min): number {
  let found: number | undefined;
  for (let k = 1; k < points.length; k++) {
    const [ax, ay] = points[k - 1];
    const [bx, by] = points[k];
    if (bx < x0 || ax > x1) continue;
    for (const x of [Math.max(ax, x0), Math.min(bx, x1)]) {
      const y = ay + ((by - ay) * (x - ax)) / (bx - ax || 1);
      found = found === undefined ? y : pick(found, y);
    }
  }
  return found ?? points[0][1];
}

/**
 * Una serie que baja a la mitad o más se ve desde cero. Las que se mueven poco van
 * recortadas, y la página lo dice.
 */
export function startsAtZero(values: number[]): boolean {
  const max = Math.max(...values);
  const min = Math.min(...values);
  return min >= 0 && max > 0 && (max - min) / max >= 0.5;
}

/** Los cortes de un eje que va de min a max, en números redondos. */
export function axisTicks(min: number, max: number): number[] {
  const step = niceStep((max - min || 1) / 4);
  let from = Math.floor(min / step + 1e-6) * step;
  let to = Math.ceil(max / step - 1e-6) * step;
  // Una serie que no se movió: aire arriba y abajo, y la línea por el medio.
  if (to - from < step / 2) {
    from -= step;
    to += step;
  }
  const ticks: number[] = [];
  for (let t = from; t <= to + step / 2; t += step) ticks.push(Number(t.toPrecision(8)));
  return ticks;
}

/**
 * Los años de abajo. De derecha a izquierda, así el último siempre entra; los que
 * se pisarían con el siguiente no van.
 */
export function yearLabels(
  periods: string[],
  xOf: (k: number) => number,
  width: number,
  left = 0
): { text: string; x: number }[] {
  const last = periods.length - 1;
  const annual = periods[0].length === 4;
  const room = xOf(last) - xOf(0);
  const every = [1, 2, 5, 10, 20].find((n) => room / (last / n) >= 44) ?? 20;
  const out: { text: string; x: number }[] = [];
  let limit = Infinity;
  for (let k = last; k >= 0; k--) {
    const year = yearOf(periods[k]);
    if (annual ? k !== last && Number(year) % every !== 0 : k > 0 && year === yearOf(periods[k - 1])) continue;
    const half = textWidth(year, 13) / 2;
    const x = clamp(xOf(k), left + half, width - half);
    if (x + half + 8 > limit) continue;
    limit = x - half;
    out.push({ text: year, x });
  }
  return out;
}

/** Pocas fechas: columnas. Muchas: línea. El PIB sube y baja de cero, así que siempre va en columnas. */
export const drawsAsColumns = (slug: string, points: number) => slug === "pib" || points <= 8;

/**
 * De qué valor a qué valor va una escala de barras. Siempre desde cero, menos la
 * esperanza de vida: entre 74 y 78 años, diecinueve barras iguales no dicen nada.
 * Ahí el dato es un punto sobre una escala, y la escala se escribe.
 */
export function barScale(unit: string, values: number[]): { from: number; max: number; ends?: [string, string] } {
  const max = Math.max(...values);
  if (unit !== "años") return { from: 0, max };
  const from = Math.floor(Math.min(...values)) - 1;
  const to = Math.ceil(max);
  return { from, max: to, ends: [`${from} años`, `${to} años`] };
}

/** Tinta que se lee sobre un color: la negra o la blanca, la que tenga más contraste. */
export function needsLightInk(hex: string): boolean {
  const [r, g, b] = [1, 3, 5]
    .map((k) => parseInt(hex.slice(k, k + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05) > (luminance + 0.05) / 0.05;
}
