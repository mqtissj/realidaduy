import Link from "next/link";
import BarRows from "@/components/charts/BarRows";
import SplitBar from "@/components/charts/SplitBar";
import TimeChart from "@/components/charts/TimeChart";
import { getIndicator } from "@/data/dictionary";
import { getLatest } from "@/lib/data";
import { countryData, type CountryData, type CountryValue } from "@/lib/data/charts";
import { formatFree } from "@/lib/format";
import {
  amount,
  longPeriod,
  noDash,
  periodRange,
  seasonOf,
  sentence,
  shortPeriod,
  yearsBefore,
  type Metric,
} from "@/lib/frases";
import type { SeriesPoint } from "@/lib/grafico";

/** Cómo se llama en la portada, si el nombre del diccionario es muy técnico. */
const NAME: Record<string, string> = {
  salarios: "Sueldos",
  inflacion: "Inflación",
  "salario-minimo": "Salario mínimo",
};

/**
 * Una hoja de "Uruguay hoy": el número, qué quiere decir, contra qué se compara y
 * cómo viene. Toda la hoja es un link a la página del indicador.
 */
export default function MetricSheet({
  indicatorId,
  columns,
  height = 124,
  narrowHeight = height,
}: {
  indicatorId: string;
  /** Cuántas de las 48 columnas ocupa en una compu: de ahí sale el ancho con que se dibuja en el servidor. */
  columns: number;
  height?: number;
  narrowHeight?: number;
}) {
  const indicator = getIndicator(indicatorId);
  if (!indicator) return null;
  const data = countryData(indicator);
  const { latest } = data;
  if (!latest) return null;
  const metric: Metric = { slug: indicator.slug, unit: indicator.unit, decimals: indicator.decimals };
  const isDollar = metric.slug === "dolar";
  return (
    <li className={`m-${metric.slug}`}>
      <Link href={`/indicadores/${metric.slug}`}>
        <h3>{NAME[metric.slug] ?? indicator.shortName ?? indicator.name}</h3>
        <p className="cifra">{amount(metric, latest.value)}</p>
        <p className="dicho">
          {isDollar
            ? "Lo que vale un dólar para el Banco Central."
            : (sentence(metric, latest.value) ?? noDash(indicator.plainDefinition))}
        </p>
        <p className="antes">{before(metric, latest, data)}</p>
        <div className="m-d">
          <Drawing
            metric={metric}
            name={indicator.name}
            data={data}
            latest={latest}
            width={Math.round((1136 / 48) * columns - 56)}
            height={height}
            narrowHeight={narrowHeight}
          />
        </div>
        <p className="fuente">
          {latest.source.name}, {isDollar ? shortPeriod(latest.obs.period) : latest.source.when}
          {isDollar && data.fine ? ". Línea: promedio mensual" : ""}
        </p>
      </Link>
    </li>
  );
}

const montevideoPopulation = () => getLatest("poblacion", "UY-MO")?.obs.value ?? 0;

/** Contra qué se compara el dato. Siempre algo que ya pasó, dicho con su fecha. */
function before(m: Metric, latest: CountryValue, { yearAgo, fine }: CountryData): string {
  if (m.slug === "poblacion")
    return `Montevideo junta el ${formatFree((montevideoPopulation() / latest.value) * 100, 0)}%.`;
  if (m.slug === "dolar") {
    // El dato es de un día: se compara con el promedio del mismo mes del año pasado.
    const month = yearsBefore(latest.obs.period.slice(0, 7));
    const p = fine?.points.find((x) => x.period === month);
    return p ? `En ${longPeriod(month)} promedió ${amount(m, p.value)}.` : "";
  }
  // El PIB ya es una comparación con el año anterior: sirve más ver el trimestre de antes.
  if (m.slug !== "pib" && yearAgo) return `Un año antes, ${amount(m, yearAgo.value)}.`;
  if (!latest.prev) return "";
  const when = shortPeriod(latest.prev.period);
  return `${when[0].toUpperCase()}${when.slice(1)}, ${amount(m, latest.prev.value)}.`;
}

function Drawing({
  metric: m,
  name,
  data,
  latest,
  width,
  height,
  narrowHeight,
}: {
  metric: Metric;
  name: string;
  data: CountryData;
  latest: CountryValue;
  width: number;
  height: number;
  narrowHeight: number;
}) {
  if (m.slug === "poblacion") {
    const capital = montevideoPopulation();
    return (
      <SplitBar
        named
        label="Dónde vive la gente"
        parts={[
          { name: "Montevideo", value: capital, tone: "t5", lightInk: true },
          { name: "Interior", value: latest.value - capital, tone: "t3" },
        ]}
      />
    );
  }
  if (!data.fine) {
    // Sin serie: el dato de antes y el de ahora, lado a lado.
    if (!latest.prev) return null;
    return (
      <BarRows
        className="pareja"
        rows={[latest.prev, { period: latest.obs.period, value: latest.value }].map((p, k) => ({
          name: shortPeriod(p.period),
          value: p.value,
          text: amount(m, p.value),
          tone: k ? "hoy" : undefined,
        }))}
      />
    );
  }
  const { points, shape } = choose(m, data.fine.points);
  const last = points[points.length - 1];
  return (
    <TimeChart
      metric={m}
      points={points}
      shape={shape}
      title={`${name}, ${periodRange(points[0].period, last.period)}: empieza en ${amount(m, points[0].value)} y termina en ${amount(m, last.value)}.`}
      height={height}
      narrowHeight={narrowHeight}
      baseWidth={width}
    />
  );
}

function choose(m: Metric, all: SeriesPoint[]): { points: SeriesPoint[]; shape: "chica" | "columnas" } {
  // Los márgenes de error se ven en la página del indicador: acá la columna es chica.
  const plain = all.map(({ period, value }) => ({ period, value }));
  // La pobreza de un semestre se compara con el mismo semestre de otros años.
  if (m.slug === "pobreza") {
    const season = seasonOf(plain[plain.length - 1].period);
    return { points: plain.filter((p) => seasonOf(p.period) === season), shape: "columnas" };
  }
  if (m.slug === "pib") return { points: plain.slice(-12), shape: "columnas" };
  return { points: plain, shape: "chica" };
}
