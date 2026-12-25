"use client";

import { useState } from "react";
import ShareButton from "@/components/share/ShareButton";
import DataTable from "@/components/ui/DataTable";
import Fold from "@/components/ui/Fold";
import PeriodPhrase, { firstPair } from "@/components/charts/PeriodPhrase";
import TimeChart from "@/components/charts/TimeChart";
import { formatFree } from "@/lib/format";
import { amount, periodRange, round2, shortPeriod, type Metric } from "@/lib/frases";
import { drawsAsColumns, startsAtZero, type SeriesPoint } from "@/lib/grafico";

export interface Series {
  /** Cómo se elige: "Por mes", "Por año". */
  label: string;
  points: SeriesPoint[];
  source: string;
  /** Lo que hay que saber de esta serie en particular ("No se empalma con el dato de arriba…"). */
  warning?: string;
}

/**
 * La evolución de un indicador: el gráfico, la frase que compara dos fechas y la
 * tabla. Si hay serie corta y larga se eligen con un botón: nunca se mezclan.
 */
export default function SeriesBlock({
  metric,
  name,
  question,
  series,
  exportName,
}: {
  metric: Metric;
  name: string;
  /** Va arriba de la imagen que se descarga. */
  question: string;
  series: Series[];
  exportName: string;
}) {
  const [active, setActive] = useState(0);
  const { points, source, warning } = series[active];
  const [pair, setPair] = useState(() => firstPair(points));

  const columns = drawsAsColumns(metric.slug, points.length);
  const cropped = !columns && !startsAtZero(points.map((p) => p.value));
  const first = points[0];
  const last = points[points.length - 1];
  const withMargin = points.some((p) => p.margin);
  const range = periodRange(first.period, last.period);
  const say = (p: SeriesPoint) => amount(metric, round2(p.value));

  return (
    <div className="ind-d" data-share-card>
      <p data-export-only hidden className="h-ch font-display font-bold">
        {question}
      </p>
      <div data-no-export className="mandos">
        {series.length > 1 ? (
          <div className="seg" role="group" aria-label="Período">
            {series.map((s, k) => (
              <button
                key={s.label}
                type="button"
                aria-pressed={k === active}
                onClick={() => {
                  setActive(k);
                  setPair(firstPair(s.points));
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        ) : null}
        <div className="ml-auto">
          <ShareButton filename={exportName} title={question} />
        </div>
      </div>
      <TimeChart
        key={active}
        metric={metric}
        points={points}
        shape={columns ? "columnas" : "linea"}
        title={`${name}, ${range}: empieza en ${say(first)} y termina en ${say(last)}.`}
        height={320}
        narrowHeight={240}
        baseWidth={660}
        marked={pair}
        readable
      />
      <PeriodPhrase metric={metric} points={points} pair={pair} onChange={setPair} />
      <p className="fuente">
        <span data-export-only hidden>
          {name}, {range}. Fuente:{" "}
        </span>
        {source}.{warning ? ` ${warning}` : ""}
        {withMargin
          ? ` ${columns ? "El corchete" : "La franja clara"} es el margen de error, donde está publicado.`
          : ""}
        {cropped ? " El eje no arranca en cero." : ""}
      </p>
      <Fold summary="Ver los datos en una tabla">
        <DataTable
          tall
          caption={`${name}, ${range}`}
          head={["Período", name]}
          rows={[...points].reverse().map((p) => ({
            key: p.period,
            cells: [shortPeriod(p.period), `${say(p)}${p.margin ? ` ±${formatFree(p.margin)}` : ""}`],
          }))}
        />
      </Fold>
    </div>
  );
}
