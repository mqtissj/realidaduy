// Lo que dibujan los gráficos de un indicador, en datos simples: las series del
// país, el último dato de cada departamento y las aperturas por grupo. Es para el
// servidor; a los componentes del navegador les llega como prop.

import { getObservationSource } from "@/data/sources";
import { dataHref, getCatalogDataset } from "@/data/catalogo";
import { activeIndicators, getIndicator } from "@/data/dictionary";
import { getGovernment, getParty } from "@/data/elections";
import {
  breakdownDimensions,
  getBreakdown,
  getBreakdownAt,
  getComparableSeries,
  getHistorySeries,
  getLatest,
  getObservations,
  type PeriodKind,
} from "@/lib/data";
import { departments } from "@/data/territories";
import type { Place, PlaceMetric } from "@/components/map/PlaceBlock";
import { labelText, marginOf, yearsBefore } from "@/lib/frases";
import type { SeriesPoint } from "@/lib/grafico";
import type { BreakdownDimension, Category, Indicator, Observation, Territory } from "@/lib/types";

export interface SourceRef {
  name: string;
  href: string;
  /** "setiembre 2026", "Censo 2023": listo para ir después de la fuente. */
  when: string;
}

const sourceName = (i: Indicator, o: Observation) => getObservationSource(i.sourceId, o)?.shortName ?? "";

/** La fuente de un dato, o de varios del mismo período. */
const refOf = (i: Indicator, ...obs: Observation[]): SourceRef => {
  const [first] = obs;
  // ANDE publica una página por departamento: para todos juntos va la portada del monitor.
  const samePage = obs.every((o) => o.sourceUrl === first.sourceUrl);
  return {
    name: sourceName(i, first),
    href: samePage ? dataHref(first.sourceUrl) : (getObservationSource(i.sourceId, first)?.url ?? first.sourceUrl),
    when: labelText(first.periodLabel),
  };
};

const pointOf = (o: Observation): SeriesPoint => ({
  period: o.period,
  value: o.value!,
  margin: marginOf(o),
  breakBefore: o.breakBefore || undefined,
});

export interface CountryValue {
  obs: Observation;
  value: number;
  source: SourceRef;
  /** El dato anterior de la misma granularidad, si se puede comparar. */
  prev?: SeriesPoint;
}

export interface CountrySeries {
  kind: PeriodKind;
  points: SeriesPoint[];
  /** Quién publica la serie, con sus años si son dos ("PRISMA 2006-2016 y BCU 2017-2025"). */
  source: string;
  /** true: es la serie comparable de un organismo internacional, no la oficial. */
  secondary: boolean;
}

export interface CountryData {
  latest?: CountryValue;
  /** La serie más larga que no es anual. */
  fine?: CountrySeries;
  annual?: CountrySeries;
  /** El mismo período de hace un año, de la misma fuente y sin cambios de método en el medio. */
  yearAgo?: SeriesPoint;
}

/** Con menos de tres datos no hay serie: van sueltos. */
const MIN_POINTS = 3;

function segments(i: Indicator, obs: Observation[]): string {
  const parts: { name: string; from: string; to: string }[] = [];
  for (const o of obs) {
    const name = sourceName(i, o);
    const last = parts.at(-1);
    if (last?.name === name) last.to = o.period;
    else parts.push({ name, from: o.period, to: o.period });
  }
  return parts.length === 1 ? parts[0].name : parts.map((s) => `${s.name} ${s.from}-${s.to}`).join(" y ");
}

export function countryData(i: Indicator): CountryData {
  const result = getLatest(i.id, "UY");
  const latest = result && {
    obs: result.obs,
    value: result.obs.value!,
    source: refOf(i, result.obs),
    prev: result.prev && pointOf(result.prev),
  };

  const longest = getComparableSeries(i.id, "UY", (o) => sourceName(i, o))
    .filter((s) => s.kind !== "anual" && s.periods.length >= MIN_POINTS)
    .sort((a, b) => b.periods.length - a.periods.length)[0];
  const fine: CountrySeries | undefined = longest && {
    kind: longest.kind,
    points: longest.periods.map((p) => ({
      period: p.period,
      value: p.value,
      margin: marginOf(p),
      breakBefore: p.breakBefore || undefined,
    })),
    source: [...new Set(longest.periods.map((p) => p.source))].join(" y "),
    secondary: false,
  };

  const history = getHistorySeries(i.id, "UY");
  const annual: CountrySeries | undefined =
    history.length >= MIN_POINTS
      ? {
          kind: "anual",
          points: history.map(pointOf),
          source: segments(i, history),
          secondary: history[0].status === "SECONDARY",
        }
      : undefined;

  return { latest, fine, annual, yearAgo: latest && yearAgo(latest, fine, annual) };
}

function yearAgo(latest: CountryValue, fine?: CountrySeries, annual?: CountrySeries): SeriesPoint | undefined {
  const now = latest.obs.period;
  const before = yearsBefore(now);
  // Con dos datos no hay serie, pero el anterior ya es el de hace un año (informalidad, seguridad).
  if (latest.prev?.period === before) return latest.prev;
  const inSeries = (s: CountrySeries) =>
    s.points.some((p) => p.breakBefore && p.period > before && p.period <= now)
      ? undefined
      : s.points.find((p) => p.period === before);
  return (fine && inSeries(fine)) ?? (annual && annual.source === latest.source.name ? inSeries(annual) : undefined);
}

export interface DepartmentData {
  source: SourceRef;
  /** Valor por departamento ("UY-SA"). El que no tiene el dato no está. */
  values: Record<string, number>;
  /** El dato del país del mismo período, o null si no se publicó. */
  country: number | null;
}

/**
 * El último dato de cada territorio de un nivel, todos del mismo período: si uno
 * viene atrasado queda sin dato, no se dibuja 2023 al lado de 2024.
 */
function latestRows(i: Indicator, territories: { id: string }[]): { id: string; obs: Observation }[] {
  const rows = territories.flatMap(({ id }) => {
    const obs = getLatest(i.id, id)?.obs;
    return obs && obs.value !== null ? [{ id, obs }] : [];
  });
  const period = rows.reduce((max, r) => (r.obs.period > max ? r.obs.period : max), "");
  return rows.filter((r) => r.obs.period === period);
}

const valuesOf = (rows: { id: string; obs: Observation }[]) =>
  Object.fromEntries(rows.map((r) => [r.id, r.obs.value!]));

function countryAt(i: Indicator, period: string): number | null {
  const same = getObservations(i.id, "UY").filter((o) => o.period === period && o.value !== null);
  return (same.find((o) => o.status !== "SECONDARY") ?? same[0])?.value ?? null;
}

export function departmentData(i: Indicator): DepartmentData | undefined {
  const rows = latestRows(i, departments);
  if (rows.length < 2) return undefined;
  return {
    source: refOf(i, ...rows.map((r) => r.obs)),
    values: valuesOf(rows),
    country: countryAt(i, rows[0].obs.period),
  };
}

/** Con más puntos que estos, columnas serían un peine: va una línea. */
const MAX_COLUMNS = 5;

export type Sketch =
  | { kind: "line" | "columns"; points: SeriesPoint[] }
  | { kind: "map"; values: Record<string, number> };

/**
 * El dibujo chico de un indicador, para la lista y para la vista previa del link:
 * cómo viene, si hay serie; si no, dónde más y dónde menos.
 */
export function sketchOf(i: Indicator): Sketch | undefined {
  const { latest, fine, annual } = countryData(i);
  // La serie fina, si alcanza para ver una forma; si no, la anual.
  const points = (fine && (!annual || fine.points.length >= 12) ? fine : annual)?.points;
  if (points) return { kind: points.length > MAX_COLUMNS ? "line" : "columns", points };
  const departments = departmentData(i);
  if (departments) return { kind: "map", values: departments.values };
  return latest?.prev
    ? { kind: "columns", points: [latest.prev, { period: latest.obs.period, value: latest.value }] }
    : undefined;
}

export interface GroupData {
  dimension: BreakdownDimension;
  source: SourceRef;
  groups: { label: string; value: number; margin?: number }[];
  /** El valor de todo el país en el mismo período. */
  total: number | null;
}

/** El corte más nuevo que tienen todos los grupos de cada apertura (sexo, edad, ascendencia). */
export function groupData(i: Indicator): GroupData[] {
  const out: GroupData[] = [];
  for (const dimension of breakdownDimensions(i.id)) {
    const groups = getBreakdown(i.id, "UY", dimension);
    if (groups.length === 0) continue;
    const period = groups[0].obs
      .map((o) => o.period)
      .filter((p) => groups.every((g) => g.obs.some((o) => o.period === p)))
      .at(-1);
    if (!period) continue;
    const at = groups.map((g) => g.obs.find((o) => o.period === period)!);
    out.push({
      dimension,
      source: refOf(i, at[0]),
      groups: at.map((o, k) => ({ label: groups[k].label, value: o.value!, margin: marginOf(o) })),
      total: getObservations(i.id, "UY").find((o) => o.period === period)?.value ?? null,
    });
  }
  return out;
}

/** Un indicador listo para el bloque "dónde más y dónde menos", o undefined si no se publica por departamento. */
export function placeMetric(i: Indicator): PlaceMetric | undefined {
  const data = departmentData(i);
  return (
    data && {
      slug: i.slug,
      unit: i.unit,
      decimals: i.decimals,
      name: i.name,
      shortName: i.shortName ?? i.name,
      ...data,
    }
  );
}

export interface MetricSource extends SourceRef {
  /** Conjunto del Catálogo Nacional, si el dato sale de ahí. */
  dataset?: string;
  /** Cuántos territorios cubre. */
  territories: number;
}

/** Un indicador en un grupo de territorios: departamentos, municipios o los dos juntos. */
export interface TerritoryMetric extends PlaceMetric {
  category: Category;
  /** El período como está en los datos ("2025", "2026-05"), para ordenar y filtrar. */
  period: string;
  /** De dónde sale. Puede ser más de una: la población de los municipios es de OPP en el interior y del INE en Montevideo. */
  sources: MetricSource[];
  /** Qué fuente (su lugar en `sources`) tiene cada territorio. El que no está, la primera. */
  origin: Record<string, number>;
  /** Hombres y mujeres del mismo período, donde se publica. */
  bySex?: Record<string, { label: string; value: number }[]>;
}

/** Todos los indicadores con dato en alguno de esos territorios, en el orden del diccionario. */
export function territoryMetrics(territories: Pick<Territory, "id" | "level">[]): TerritoryMetric[] {
  const levels = [...new Set(territories.map((t) => t.level))];
  return activeIndicators.flatMap((i) => {
    const rows = levels
      .filter((level) => i.geographicLevel.includes(level))
      .flatMap((level) => latestRows(i, territories.filter((t) => t.level === level)));
    if (rows.length === 0) return [];

    const groups = new Map<string, typeof rows>();
    for (const r of rows) {
      const key = [sourceName(i, r.obs), r.obs.periodLabel, getCatalogDataset(r.obs.sourceUrl)?.title].join("|");
      groups.set(key, [...(groups.get(key) ?? []), r]);
    }
    const parts = [...groups.values()];
    const sources = parts.map((g) => ({
      ...refOf(i, ...g.map((r) => r.obs)),
      dataset: getCatalogDataset(g[0].obs.sourceUrl)?.title,
      territories: g.length,
    }));
    const bySex = rows.flatMap(({ id, obs }) => {
      const groups = getBreakdownAt(i.id, id, "sexo", obs.period);
      return groups.length ? [[id, groups.map((g) => ({ label: g.label, value: g.obs.value! }))] as const] : [];
    });
    return [
      {
        slug: i.slug,
        unit: i.unit,
        decimals: i.decimals,
        name: i.name,
        shortName: i.shortName ?? i.name,
        category: i.category,
        period: rows[0].obs.period,
        source: sources[0],
        sources,
        origin: Object.fromEntries(parts.flatMap((g, k) => (k ? g.map((r) => [r.id, k]) : []))),
        values: valuesOf(rows),
        country: countryAt(i, rows[0].obs.period),
        ...(bySex.length ? { bySex: Object.fromEntries(bySex) } : {}),
      },
    ];
  });
}

export interface TerritoryCard extends Place {
  level: Territory["level"];
  capital?: string;
  /** Quién gobierna: intendente en un departamento, alcalde en un municipio. */
  government?: { partyId: string; party: string; partyShort: string; color: string; elected?: string };
}

export function territoryCards(territories: Territory[]): TerritoryCard[] {
  return territories.map(({ id, slug, name, level, capital }) => {
    const winner = getGovernment(id);
    const party = winner && getParty(winner.partyId);
    return {
      id,
      slug,
      name,
      level,
      capital,
      government: party && {
        partyId: party.id,
        party: party.name,
        partyShort: party.shortName,
        color: party.color,
        elected: winner.electedName,
      },
    };
  });
}

/** Los 19, en orden alfabético y con lo justo para nombrarlos y enlazarlos. */
export const places: Place[] = departments
  .map(({ id, slug, name }) => ({ id, slug, name }))
  .sort((a, b) => a.name.localeCompare(b.name, "es"));

/** Cuánta gente vive en cada departamento. */
export const departmentPopulation = departmentData(getIndicator("poblacion")!)!.values;
