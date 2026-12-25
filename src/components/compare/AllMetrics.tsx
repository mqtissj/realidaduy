import FactRow from "@/components/charts/FactRow";
import type { Compared } from "@/components/compare/CompareTool";
import { PartyBadge } from "@/components/ui/Badge";
import { CATEGORIES } from "@/data/categories";
import type { TerritoryMetric } from "@/lib/data/charts";

/** Todos los datos que tienen por lo menos dos de los elegidos, por tema. */
export default function AllMetrics({ chosen, metrics }: { chosen: Compared[]; metrics: TerritoryMetric[] }) {
  const having = (m: TerritoryMetric) => chosen.filter((t) => m.values[t.id] !== undefined).length;
  // La población ya está arriba.
  const rest = metrics.filter((m) => m.slug !== "poblacion");
  const alone = rest.filter((m) => having(m) < 2);
  const sources = [...new Set(rest.filter((m) => having(m) >= 2).map((m) => m.source.name))];
  const list = new Intl.ListFormat("es-UY");
  return (
    <>
      <h2>Dato por dato</h2>
      <p className="intro">La raya negra es el valor del país, cuando existe.</p>
      {CATEGORIES.map((c) => {
        const rows = rest.filter((m) => m.category === c.id && having(m) >= 2);
        return rows.length ? (
          <section key={c.id} aria-labelledby={`tema-${c.id}`} className="mt-8">
            <h3 id={`tema-${c.id}`}>{c.name}</h3>
            <ul className="datos de-a-dos">
              {rows.map((m) => (
                <FactRow key={m.slug} metric={m} territories={chosen} />
              ))}
            </ul>
          </section>
        ) : null;
      })}
      <section aria-labelledby="quien-gobierna" className="mt-8">
        <h3 id="quien-gobierna">Quién gobierna</h3>
        <dl className="cuadro">
          {chosen.map((t) => (
            <div key={t.id}>
              <dt>{t.name}</dt>
              <dd>
                {t.government ? (
                  <>
                    {t.government.elected ? `${t.government.elected}, ` : null}
                    <PartyBadge color={t.government.color} name={t.government.party} />
                  </>
                ) : (
                  "Sin dato"
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="fuente mt-8">
        Fuentes: {list.format(sources)}. Quién gobierna: Corte Electoral, mayo de 2025. Que dos números se parezcan o se
        separen no dice por qué. Cada indicador tiene su año y su método.
      </p>
      {alone.length ? (
        <p className="fuente">
          Quedan afuera, porque el dato no está para todos: {list.format(alone.map((m) => m.name))}.
        </p>
      ) : null}
    </>
  );
}
