import Link from "next/link";
import DataTable from "@/components/ui/DataTable";
import type { Place, PlaceMetric } from "@/components/map/PlaceBlock";
import { formatFree, formatNumber } from "@/lib/format";
import { evenAmount } from "@/lib/frases";

/**
 * Los territorios de un mapa en una tabla, de mayor a menor: el valor, cuánto se
 * separa del país (entre porcentajes) y la población al lado. El color no puede ser
 * la única forma de leer un mapa (WCAG 1.4.1).
 */
export default function TerritoryTable({
  metric: m,
  places,
  population,
  profileBase,
  noun = "Departamento",
}: {
  metric: PlaceMetric;
  places: Place[];
  /** Personas por territorio, para tener en cuenta el tamaño al comparar. */
  population?: Record<string, number>;
  /** De acá cuelga la página de cada territorio, si tiene. */
  profileBase?: string;
  noun?: string;
}) {
  const rows = [...places].sort((a, b) => (m.values[b.id] ?? -Infinity) - (m.values[a.id] ?? -Infinity));
  const country = m.unit === "%" ? m.country : null;
  const withPopulation = population && m.slug !== "poblacion";
  const gap = (v: number) => {
    const d = Math.round((v - country!) * 10) / 10;
    return `${d > 0 ? "+" : ""}${formatFree(d, 1)}`;
  };
  return (
    <DataTable
      showCaption
      tall={rows.length > 25}
      caption={`${m.name}, ${m.source.when}. ${m.source.name}.`}
      head={[
        noun,
        m.shortName,
        ...(country === null ? [] : ["Contra el país"]),
        ...(withPopulation ? ["Población"] : []),
      ]}
      rows={rows.map((p) => {
        const v = m.values[p.id];
        const people = population?.[p.id];
        return {
          key: p.id,
          cells: [
            profileBase ? (
              <Link key="n" href={`${profileBase}/${p.slug}`}>
                {p.name}
              </Link>
            ) : (
              p.name
            ),
            v === undefined ? "sin dato" : evenAmount(m, v),
            ...(country === null ? [] : [v === undefined ? "" : gap(v)]),
            ...(withPopulation ? [people === undefined ? "sin dato" : formatNumber(people)] : []),
          ],
        };
      })}
    />
  );
}
