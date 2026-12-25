import BarRows from "@/components/charts/BarRows";
import ChartHeading from "@/components/charts/ChartHeading";
import GroupLines from "@/components/charts/GroupLines";
import DataTable from "@/components/ui/DataTable";
import Fold from "@/components/ui/Fold";
import {
  DIMENSION_LABEL,
  getBreakdown,
  getDepartmentBreakdown,
  getHistorySeries,
  getSeries,
} from "@/lib/data";
import { groupData, type GroupData } from "@/lib/data/charts";
import { getObservationSource } from "@/data/sources";
import { formatFree } from "@/lib/format";
import { amount, evenAmount, labelText, shortPeriod } from "@/lib/frases";
import { barScale, startsAtZero } from "@/lib/grafico";
import type { BreakdownDimension, Indicator } from "@/lib/types";

// Colores de las líneas por grupo: los mismos para cualquier apertura, sin asociar
// colores a un sexo. El total va punteado para leerse sin el color.
const GROUP_COLORS = ["var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-6)", "var(--chart-5)"];

const TITLE: Record<BreakdownDimension, string> = {
  sexo: "Hombres y mujeres",
  edad: "Según la edad",
  ascendencia: "Según la ascendencia étnico-racial",
};

const titleOf = (i: Indicator, d: BreakdownDimension) =>
  i.id === "pobreza-hogares" && d === "sexo" ? "Según quién encabeza el hogar" : TITLE[d];

/**
 * El dato abierto por grupo: sexo, edad o ascendencia. Las barras muestran el
 * último corte, con el total del país como raya; la evolución y la tabla por
 * departamento van plegadas abajo. Si no hay aperturas, no muestra nada.
 */
export default function GroupSection({ indicator }: { indicator: Indicator }) {
  const data = groupData(indicator);
  if (data.length === 0) return null;
  // Todas las aperturas con la misma escala: se pueden comparar entre sí.
  const all = data.flatMap((g) => [
    ...g.groups.map((x) => x.value + (x.margin ?? 0)),
    ...(g.total === null ? [] : [g.total]),
  ]);
  const scale = barScale(indicator.unit, all);
  return (
    <section className="ancho sec grupos" aria-label="Por grupo">
      {data.map((g) => (
        <div key={g.dimension}>
          <div data-share-card>
            <ChartHeading
              id={`por-${g.dimension}`}
              title={titleOf(indicator, g.dimension)}
              exportTitle={`${indicator.name} por ${DIMENSION_LABEL[g.dimension]}`}
            />
            <BarRows
              column
              {...scale}
              label={titleOf(indicator, g.dimension)}
              reference={
                g.total === null
                  ? undefined
                  : { value: g.total, label: `Total ${amount(indicator, g.total, true)}` }
              }
              rows={g.groups.map((x) => ({
                name: x.label,
                value: x.value,
                margin: x.margin,
                text: evenAmount(indicator, x.value),
              }))}
            />
            <p className="fuente">
              <a href={g.source.href} target="_blank" rel="noopener noreferrer">
                {g.source.name}
              </a>
              , {g.source.when}
            </p>
          </div>
          <Evolution indicator={indicator} dimension={g.dimension} />
          <ByDepartment indicator={indicator} dimension={g.dimension} />
        </div>
      ))}
      {data.some((g) => g.groups.some((x) => x.margin)) ? (
        <p className="lectura">
          El corchete negro marca el margen de error. Si dos se pisan mucho, la diferencia puede ser casualidad.
        </p>
      ) : null}
    </section>
  );
}

/** Con menos de cuatro períodos una línea no dice nada. */
const MIN_PERIODS = 4;

/**
 * La serie de cada grupo: la anual si tiene cuatro años o más; si no, la mensual,
 * siempre que sean pocos grupos (con siete tramos de edad, las líneas no se leen).
 */
function Evolution({ indicator, dimension }: { indicator: Indicator; dimension: GroupData["dimension"] }) {
  const groups = getBreakdown(indicator.id, "UY", dimension);
  const shared = (length: number) =>
    groups[0].obs
      .map((o) => o.period)
      .filter((p) => p.length === length && groups.every((g) => g.obs.some((o) => o.period === p)));
  const annual = shared(4);
  const monthly = annual.length < MIN_PERIODS && groups.length <= 3;
  const periods = monthly ? shared(7) : annual;
  if (periods.length < MIN_PERIODS) return null;

  const total = (
    monthly ? getSeries(indicator.id, "UY", { periodLength: 7 }) : getHistorySeries(indicator.id, "UY")
  ).filter((o) => periods.includes(o.period));
  const valuesOf = (obs: { period: string; value: number | null }[]) =>
    periods.map((p) => obs.find((o) => o.period === p)!.value!);
  const lines = [
    ...(total.length === periods.length
      ? [{ key: "total", label: "Total", color: "var(--chart-1)", dashed: true, values: valuesOf(total) }]
      : []),
    ...groups.map((g, k) => ({
      key: g.group,
      label: g.label,
      color: GROUP_COLORS[k % GROUP_COLORS.length],
      values: valuesOf(g.obs),
    })),
  ];
  const by = DIMENSION_LABEL[dimension];
  const last = groups[0].obs.find((o) => o.period === periods[periods.length - 1])!;
  return (
    <Fold summary={`Cómo viene cada grupo desde ${shortPeriod(periods[0])}`}>
      <div className="mt-3">
        <GroupLines
          metric={{ slug: indicator.slug, unit: indicator.unit, decimals: indicator.decimals }}
          periods={periods}
          lines={lines}
        />
      </div>
      <p className="fuente mt-2">
        {getObservationSource(indicator.sourceId, last)?.shortName}, serie {monthly ? "mensual" : "anual"}.
        {startsAtZero(lines.flatMap((l) => l.values)) ? "" : " El eje no arranca en cero."}
      </p>
      <DataTable
        tall
        caption={`${indicator.name} por ${by}, Uruguay`}
        head={["Período", ...lines.map((l) => l.label)]}
        rows={periods
          .map((p, k) => ({
            key: p,
            cells: [shortPeriod(p), ...lines.map((l) => evenAmount(indicator, l.values[k]))],
          }))
          .reverse()}
      />
    </Fold>
  );
}

function ByDepartment({ indicator, dimension }: { indicator: Indicator; dimension: BreakdownDimension }) {
  const { groups, rows } = getDepartmentBreakdown(indicator.id, dimension);
  if (rows.length === 0) return null;
  // Con dos grupos (hombres y mujeres), también la diferencia entre los dos.
  const two = groups.length === 2;
  const signed = (d: number) => `${d > 0 ? "+" : ""}${formatFree(d, indicator.decimals)}`;
  const by = DIMENSION_LABEL[dimension];
  return (
    <Fold summary={`Por ${by} en cada departamento`}>
      <DataTable
        showCaption
        caption={`${indicator.name} por ${by}, ${labelText(rows[0].periodLabel)}. ${
          getObservationSource(indicator.sourceId, rows[0].obs)?.shortName ?? ""
        }.`}
        head={[
          "Departamento",
          ...groups.map((g) => g.label),
          ...(two ? [`Diferencia (${groups[1].label.toLowerCase()} − ${groups[0].label.toLowerCase()})`] : []),
        ]}
        rows={rows.map((r) => ({
          key: r.territory.id,
          cells: [
            r.territory.name,
            ...r.values.map((v) => evenAmount(indicator, v!)),
            ...(two ? [signed(r.values[1]! - r.values[0]!)] : []),
          ],
        }))}
      />
    </Fold>
  );
}
