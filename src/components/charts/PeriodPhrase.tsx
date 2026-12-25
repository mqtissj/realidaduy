"use client";

import { amount, change, isSeasonal, round2, seasonOf, shortPeriod, type Metric } from "@/lib/frases";
import type { SeriesPoint } from "@/lib/grafico";

export type Pair = [from: number, to: number];

/**
 * Las dos fechas con las que arranca: la última y la más vieja de la misma época
 * del año, sin cruzar un cambio de método.
 */
export function firstPair(points: SeriesPoint[]): Pair {
  const last = points.length - 1;
  const start = Math.max(
    0,
    points.findLastIndex((p) => p.breakBefore)
  );
  const same = points.findIndex((p, k) => k >= start && seasonOf(p.period) === seasonOf(points[last].period));
  return [same === last ? Math.min(start, last - 1) : same, last];
}

/**
 * "Entre noviembre de 2024 y noviembre de 2026 bajó 0,4 puntos": la frase es el
 * mando. Al cambiar una fecha se mueven la frase y las marcas del gráfico.
 */
export default function PeriodPhrase({
  metric,
  points,
  pair,
  onChange,
}: {
  metric: Metric;
  points: SeriesPoint[];
  pair: Pair;
  onChange: (pair: Pair) => void;
}) {
  const [from, to] = pair;
  // Se cuenta siempre del más viejo al más nuevo, elija como elija el lector.
  const pick = (which: 0 | 1, k: number) => {
    const next = which === 0 ? [k, to] : [from, k];
    onChange((next[0] <= next[1] ? next : [next[1], next[0]]) as Pair);
  };
  const options = points
    .map((p, k) => (
      <option key={p.period} value={k}>
        {shortPeriod(p.period)}
      </option>
    ))
    .reverse();

  return (
    <p className="perillas">
      Entre{" "}
      <select aria-label="Primer período" value={from} onChange={(e) => pick(0, Number(e.target.value))}>
        {options}
      </select>{" "}
      y{" "}
      <select aria-label="Segundo período" value={to} onChange={(e) => pick(1, Number(e.target.value))}>
        {options}
      </select>{" "}
      <span aria-live="polite">
        <Outcome metric={metric} points={points} pair={pair} />
      </span>
    </p>
  );
}

function Outcome({ metric, points, pair: [a, b] }: { metric: Metric; points: SeriesPoint[]; pair: Pair }) {
  const from = points[a];
  const to = points[b];
  const say = (p: SeriesPoint) => amount(metric, round2(p.value));
  if (a === b) return <>no hay nada que comparar: elegí dos fechas distintas.</>;

  const broken = points.slice(a + 1, b + 1).find((p) => p.breakBefore);
  if (broken) {
    return (
      <>
        no se pueden restar: en {shortPeriod(broken.period)} cambió la forma de medir. Fue {say(from)} y después{" "}
        {say(to)}.
      </>
    );
  }

  const diff = Math.abs(to.value - from.value);
  const same = diff < 0.005;
  const withinError = !same && from.margin && to.margin && diff <= from.margin + to.margin;
  const otherSeason = isSeasonal(metric.slug) && seasonOf(from.period) !== seasonOf(to.period);
  return (
    <>
      {same ? (
        <>
          quedó igual: <strong>{say(to)}</strong> en las dos fechas.
        </>
      ) : (
        <>
          {change(metric, from.value, to.value)}: de {say(from)} a <strong>{say(to)}</strong>.
        </>
      )}
      {withinError ? " La diferencia entra en el margen de error." : ""}
      {otherSeason ? " Ojo: son épocas distintas del año, y eso solo ya mueve el dato." : ""}
    </>
  );
}
