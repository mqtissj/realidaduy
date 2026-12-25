import type { Metadata } from "next";
import Link from "next/link";
import { MiniColumns, MiniLine } from "@/components/charts/Plots";
import { MiniMap } from "@/components/map/Shapes";
import { CATEGORIES } from "@/data/categories";
import { activeIndicators, plannedIndicators } from "@/data/dictionary";
import { getTerritoryById } from "@/data/territories";
import { countryData, departmentData, sketchOf } from "@/lib/data/charts";
import { amount, headline, noDash, withUnit } from "@/lib/frases";
import type { Indicator } from "@/lib/types";

export const metadata: Metadata = {
  title: "Indicadores",
  description:
    "Todas las preguntas que responde realidad.uy sobre Uruguay, por tema: trabajo, economía, sociedad, seguridad y población. Cada una con su último dato, su fecha y su fuente.",
  alternates: { canonical: "/indicadores" },
};

const topics = CATEGORIES.map((c) => ({
  ...c,
  indicators: activeIndicators.filter((i) => i.category === c.id),
})).filter((c) => c.indicators.length);

export default function IndicadoresPage() {
  return (
    <section className="ancho sec arriba" aria-labelledby="titulo">
      <h1 id="titulo">{activeIndicators.length} preguntas sobre Uruguay</h1>
      <nav className="mandos" aria-label="Temas">
        <div className="seg nivel">
          {topics.map((c) => (
            <a key={c.id} href={`#${c.id}`}>
              {c.name}
            </a>
          ))}
        </div>
      </nav>
      {topics.map((c) => (
        <section key={c.id} className="tema" aria-labelledby={c.id}>
          <h2 id={c.id}>{c.name}</h2>
          <ul className="preguntas">
            {c.indicators.map((i) => (
              <Question key={i.id} indicator={i} />
            ))}
          </ul>
        </section>
      ))}
      {plannedIndicators.length ? (
        <section className="tema" aria-labelledby="en-preparacion">
          <h2 id="en-preparacion">En preparación</h2>
          <p className="intro">Ya están definidos. Falta cargar y revisar los datos de su fuente.</p>
          <ul className="lista-mas">
            {plannedIndicators.map((i) => (
              <li key={i.id}>
                <b>{i.name}</b>. {noDash(i.question)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}

/** Un renglón: la pregunta, el último dato con su fecha y un dibujo chico de cómo viene o de dónde. */
function Question({ indicator: i }: { indicator: Indicator }) {
  const { latest } = countryData(i);
  const byDepartment = latest ? undefined : departmentData(i);
  const top = byDepartment && Object.entries(byDepartment.values).reduce((best, x) => (x[1] > best[1] ? x : best));
  const source = latest?.source ?? byDepartment?.source;
  if (!source) return null;
  return (
    <li>
      <Link href={`/indicadores/${i.slug}`}>
        <span className="i-t">
          <strong>{headline(i)}</strong>
          <span className="i-v">
            {latest ? amount(i, latest.value) : top ? withUnit(i, top[1]) : null}
            {top ? <em> en {getTerritoryById(top[0])?.name}, el más alto</em> : null}
            {i.unit === "cada mil" ? <em> cada 1.000 que nacen</em> : null}
            {i.slug === "peso-argentino" ? <em> los mil pesos argentinos</em> : null}
          </span>
          <span className="fuente">
            {source.name}, {source.when}
          </span>
        </span>
        <span className="i-d">
          <Drawing indicator={i} />
        </span>
      </Link>
    </li>
  );
}

function Drawing({ indicator }: { indicator: Indicator }) {
  const sketch = sketchOf(indicator);
  if (!sketch) return null;
  if (sketch.kind === "map") return <MiniMap values={sketch.values} />;
  return sketch.kind === "line" ? (
    <MiniLine values={sketch.points.map((p) => p.value)} />
  ) : (
    <MiniColumns points={sketch.points} />
  );
}
