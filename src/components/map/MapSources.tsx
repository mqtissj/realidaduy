import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import CatalogCredit from "@/components/ui/CatalogCredit";
import type { TerritoryMetric } from "@/lib/data/charts";

/** Las tasas de homicidios, rapiñas y hurtos salen del mismo conjunto: van en un renglón solo. */
function rowsOf(metrics: TerritoryMetric[]): TerritoryMetric[][] {
  const rows = new Map<string, TerritoryMetric[]>();
  for (const m of metrics) {
    const key = m.sources.map((s) => [s.href, s.when, s.territories].join(" ")).join(" ");
    rows.set(key, [...(rows.get(key) ?? []), m]);
  }
  return [...rows.values()];
}

// "Tasa de homicidios, tasa de rapiñas y tasa de hurtos" (sin tocar siglas: "NBI").
const lowerFirst = (name: string) =>
  /^\p{Lu}\p{Ll}/u.test(name) ? name[0].toLowerCase() + name.slice(1) : name;

const joiner = (k: number, count: number) => (k === 0 ? "" : k === count - 1 ? " y " : ", ");

/** Fuentes del mapa con enlace directo al dato de cada indicador, más el
 * gobierno y los límites, que cada página describe. */
export default function MapSources({
  metrics,
  noun,
  government,
  limits,
  children,
}: {
  metrics: TerritoryMetric[];
  /** Para decir cuántos cubre cada origen cuando hay más de uno ("municipios"). */
  noun: string;
  government: ReactNode;
  limits: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="ancho sec" aria-labelledby="fuentes-mapa">
      <h2 id="fuentes-mapa" className="h-ch">
        Fuentes de este mapa
      </h2>
      <p>
        Cada enlace lleva al dato original. El nombre del indicador lleva a su página, con la metodología.
      </p>
      <ul className="fuentes-mapa">
        {rowsOf(metrics).map((row) => (
          <li key={row[0].slug}>
            {row.map((m, k) => (
              <Fragment key={m.slug}>
                {joiner(k, row.length)}
                <b>
                  <Link href={`/indicadores/${m.slug}`}>{k ? lowerFirst(m.name) : m.name}</Link>
                </b>
              </Fragment>
            ))}
            {": "}
            {row[0].sources.map((s, k) => (
              <span key={s.href}>
                {k ? "; " : null}
                {s.dataset ? (
                  <CatalogCredit sourceUrl={s.href} />
                ) : (
                  <a href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.name}
                  </a>
                )}
                , {s.when}
                {row[0].sources.length > 1 ? ` (${s.territories} ${noun})` : null}
              </span>
            ))}
          </li>
        ))}
        <li>Partido de gobierno: {government}</li>
        <li>Límites: {limits}</li>
      </ul>
      {children}
    </section>
  );
}
