import Link from "next/link";
import BarRows from "@/components/charts/BarRows";
import ChartHeading from "@/components/charts/ChartHeading";
import type { Compared } from "@/components/compare/CompareTool";
import DataTable from "@/components/ui/DataTable";
import type { TerritoryMetric } from "@/lib/data/charts";
import { formatDelta, formatFree, toSlug } from "@/lib/format";
import { amount, evenAmount, isCount } from "@/lib/frases";
import { barScale } from "@/lib/grafico";

/** Un indicador solo: las barras con su número y las diferencias escritas. */
export default function SingleMetric({
  chosen,
  metrics,
  slug,
  onPick,
  names,
}: {
  chosen: Compared[];
  metrics: TerritoryMetric[];
  slug: string;
  onPick: (slug: string) => void;
  names: string;
}) {
  const options = metrics.filter((m) => chosen.some((t) => m.values[t.id] !== undefined));
  const m = options.find((x) => x.slug === slug) ?? options[0];
  if (!m) return null;

  const withData = chosen.filter((t) => m.values[t.id] !== undefined);
  const missing = chosen.filter((t) => m.values[t.id] === undefined);
  const country = isCount(m.unit) ? null : m.country;
  const shown = [...withData.map((t) => m.values[t.id]), ...(country === null ? [] : [country])];
  // Con la escala de años va la de todos: con dos valores solos, un mes parecería un abismo.
  const { from, max, ends } = barScale(m.unit, m.unit === "años" ? Object.values(m.values) : shown);
  const bySex = withData.filter((t) => m.bySex?.[t.id]?.length === 2);
  const base = withData[0];

  return (
    <>
      <div className="mandos">
        <label className="elegir">
          <span>Indicador</span>
          <select value={m.slug} onChange={(e) => onPick(e.target.value)}>
            {options.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div data-share-card className="max-w-[820px]">
        <ChartHeading
          title={m.name}
          exportTitle={`${m.name}: ${names}`}
          exportName={`comparacion-${m.slug}-${toSlug(names)}`}
        />
        <BarRows
          column
          rows={withData.map((t) => ({
            key: t.id,
            name: t.name,
            value: m.values[t.id],
            text: amount(m, m.values[t.id], true),
            tone: t.tone,
          }))}
          from={from}
          max={max}
          ends={ends}
          reference={country === null ? undefined : { value: country, label: `Uruguay ${amount(m, country)}` }}
        />
        {missing.length ? (
          <p className="lectura">
            {new Intl.ListFormat("es-UY").format(missing.map((t) => t.name))}: no hay dato para este indicador.
          </p>
        ) : null}
        <p className="fuente">
          {m.source.name}, {m.source.when}
          <span data-no-export>
            . Qué mide y cómo se calcula, en <Link href={`/indicadores/${m.slug}`}>la página del indicador</Link>
          </span>
        </p>
        {withData.length >= 2 ? (
          <div data-no-export className="mt-6">
            <DataTable
              showCaption
              caption={`Diferencias contra ${base.name}.`}
              head={["Territorio", m.shortName, "Diferencia", "En porcentaje"]}
              rows={withData.map((t) => {
                const v = m.values[t.id];
                const v0 = m.values[base.id];
                return {
                  key: t.id,
                  cells: [
                    t.name,
                    evenAmount(m, v),
                    t === base ? "" : formatDelta(v - v0, m.unit, m.decimals),
                    t === base || !v0 ? "" : signedPercent((v / v0 - 1) * 100),
                  ],
                };
              })}
            />
          </div>
        ) : null}
        {bySex.length ? (
          <div data-no-export className="mt-6">
            <DataTable
              showCaption
              caption="Hombres y mujeres, del mismo período."
              head={["Territorio", ...m.bySex![bySex[0].id].map((g) => g.label), "Diferencia"]}
              rows={bySex.map((t) => {
                const [a, b] = m.bySex![t.id];
                return {
                  key: t.id,
                  cells: [
                    t.name,
                    evenAmount(m, a.value),
                    evenAmount(m, b.value),
                    formatDelta(b.value - a.value, m.unit, m.decimals),
                  ],
                };
              })}
            />
          </div>
        ) : null}
      </div>
    </>
  );
}

const signedPercent = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${formatFree(Math.abs(x), 1)}%`;
