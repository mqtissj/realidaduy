import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BarRows from "@/components/charts/BarRows";
import ChartHeading from "@/components/charts/ChartHeading";
import FactRow from "@/components/charts/FactRow";
import MunicipalitiesTable from "@/components/elections/MunicipalitiesTable";
import VoteBar from "@/components/elections/VoteBar";
import { firstRoundParts, voteParts } from "@/components/elections/results";
import LocationMap from "@/components/map/LocationMap";
import CatalogCredit from "@/components/ui/CatalogCredit";
import DataTable from "@/components/ui/DataTable";
import Fold from "@/components/ui/Fold";
import { CONJUNTO_ELECCIONES_2024, CONJUNTO_ELECCIONES_2025 } from "@/data/catalogo";
import { getGovernment, getParty } from "@/data/elections";
import { departments, getDepartmentBySlug, municipalitiesOf } from "@/data/territories";
import { formaUdelarFuente, getStudentOrigin } from "@/lib/data";
import { departmentPopulation, territoryMetrics, type TerritoryMetric } from "@/lib/data/charts";
import { furthestFromCountry } from "@/lib/distancia";
import { formatDelta, formatFree, formatNumber } from "@/lib/format";
import { amount, evenAmount, sentence, shortLabel } from "@/lib/frases";
import { mapFrame } from "@/lib/geo";
import { SITE_NAME } from "@/lib/site";
import type { Territory } from "@/lib/types";

/** Lo que se muestra en "dato por dato", en orden. La educación tiene su página. */
const FACTS = [
  "pobreza",
  "informalidad",
  "desempleo",
  "ingreso",
  "mortalidad-infantil",
  "esperanza-de-vida",
  "nbi-vivienda",
  "nbi-confort",
  "homicidios",
  "rapinas",
  "hurtos",
];

const METRICS = territoryMetrics(departments);
const metricBySlug = (slug: string) => METRICS.find((m) => m.slug === slug);
const map = mapFrame("departamentos");

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return departments.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const dept = getDepartmentBySlug(slug);
  if (!dept) return {};
  const description = `Datos públicos de ${dept.name}: población, trabajo, pobreza, seguridad, dónde se estudia y quién gobierna, contra el resto del país y con su fuente.`;
  return {
    title: dept.name,
    description,
    alternates: { canonical: `/departamentos/${dept.slug}` },
    openGraph: {
      title: `${dept.name} · ${SITE_NAME}`,
      description,
      url: `/departamentos/${dept.slug}`,
      images: [
        {
          url: `/og/departamento/${dept.slug}.png`,
          width: 1200,
          height: 630,
          alt: `Perfil de ${dept.name} en ${SITE_NAME}`,
          type: "image/png",
        },
      ],
    },
  };
}

export default async function DepartmentProfile({ params }: Props) {
  const { slug } = await params;
  const dept = getDepartmentBySlug(slug);
  if (!dept) notFound();
  return (
    <>
      <Overview dept={dept} />
      <Furthest dept={dept} />
      <Facts dept={dept} />
      <WhereTheyStudy dept={dept} />
      <Government dept={dept} />
    </>
  );
}

const ORDINALS = ["", "", "segundo", "tercer", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo"];

/** "Es el quinto departamento más poblado." */
function sizeSentence(id: string): string {
  const rank = Object.values(departmentPopulation).filter((v) => v > departmentPopulation[id]).length + 1;
  if (rank === 1) return "Es el departamento más poblado.";
  if (rank === departments.length) return `Es el menos poblado de los ${departments.length}.`;
  return ORDINALS[rank]
    ? `Es el ${ORDINALS[rank]} departamento más poblado.`
    : `Por población está en el puesto ${rank} de ${departments.length}.`;
}

function Overview({ dept }: { dept: Territory }) {
  const winner = getGovernment(dept.id);
  const count = (slug: string) => {
    const v = metricBySlug(slug)?.values[dept.id];
    return v === undefined ? "sin dato" : formatNumber(v);
  };
  return (
    <section className="ancho sec arriba" aria-labelledby="titulo">
      <nav className="miga" aria-label="Estás en">
        <Link href="/departamentos">Departamentos</Link>
      </nav>
      <div className="dep-g">
        <div>
          <h1 id="titulo" className="gigante">
            {dept.name}
          </h1>
          <p className="dicho grande">{sizeSentence(dept.id)}</p>
          <dl className="cuadro">
            <div>
              <dt>Población</dt>
              <dd>{formatNumber(departmentPopulation[dept.id])}</dd>
            </div>
            <div>
              <dt>Capital</dt>
              <dd>{dept.capital}</dd>
            </div>
            {winner ? (
              <div>
                <dt>Intendencia</dt>
                <dd>
                  {winner.electedName}, {getParty(winner.partyId)!.name}
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Mipymes activas</dt>
              <dd>{count("mipymes")}</dd>
            </div>
            <div>
              <dt>Puestos en mipymes</dt>
              <dd>{count("empleo-mipymes")}</dd>
            </div>
          </dl>
          <p className="fuente mt-4">
            Población: INE, Censo 2023. Mipymes: ANDE, {metricBySlug("mipymes")?.source.when}.
          </p>
          <p className="botones">
            <Link
              className="btn"
              href={`/comparar?a=${dept.slug}&b=${dept.id === "UY-MO" ? "canelones" : "montevideo"}`}
            >
              Comparar {dept.name}
            </Link>
          </p>
        </div>
        <LocationMap frame={map} marked={[dept]} />
      </div>
    </section>
  );
}

function Furthest({ dept }: { dept: Territory }) {
  const metrics = furthestFromCountry(METRICS, dept.id).slice(0, 2);
  if (metrics.length === 0) return null;
  const title = "En qué se aparta más del país";
  return (
    <section className="banda" aria-labelledby="se-aparta">
      <div className="ancho sec" data-share-card>
        <ChartHeading id="se-aparta" title={title} exportTitle={`${dept.name}: en qué se aparta más del país`} />
        <div className="aparta">
          {metrics.map((m) => {
            const v = m.values[dept.id];
            return (
              <article key={m.slug}>
                <h3>{m.shortName}</h3>
                <p className="cifra">{amount(m, v)}</p>
                <p>{sentence(m, v, dept.name) ?? m.name}</p>
                <BarRows
                  className="pareja"
                  rows={[
                    { name: dept.name, value: v, text: amount(m, v), tone: "hoy" },
                    { name: "Uruguay", value: m.country!, text: amount(m, m.country!) },
                  ]}
                />
                <p className="fuente">
                  <Link href={`/indicadores/${m.slug}`}>{m.name}</Link>, {m.source.name}, {m.source.when}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Facts({ dept }: { dept: Territory }) {
  const metrics = FACTS.flatMap((slug) => metricBySlug(slug) ?? []).filter((m) => m.values[dept.id] !== undefined);
  const bySex = METRICS.filter((m) => m.bySex?.[dept.id]?.length === 2);
  const sources = [...new Set(metrics.map((m) => m.source.name))];
  return (
    <section className="ancho sec" aria-labelledby="dato-por-dato" data-share-card>
      <ChartHeading id="dato-por-dato" title={`${dept.name}, dato por dato`}>
        <p className="intro">
          La raya negra es el valor del país. La barra entera sería el departamento más alto de los 19.
        </p>
      </ChartHeading>
      <ul className="datos">
        {metrics.map((m) => (
          <FactRow key={m.slug} metric={m} territories={[{ ...dept, tone: "hoy" }]} showCountry />
        ))}
      </ul>
      <p className="fuente mt-4">Fuentes: {new Intl.ListFormat("es-UY").format(sources)}.</p>
      {bySex.length ? (
        <Fold summary="Ver hombres y mujeres por separado">
          <SexTable metrics={bySex} dept={dept} />
        </Fold>
      ) : null}
    </section>
  );
}

function SexTable({ metrics, dept }: { metrics: TerritoryMetric[]; dept: Territory }) {
  const [first, second] = metrics[0].bySex![dept.id];
  return (
    <DataTable
      showCaption
      caption={`${dept.name}, del mismo período que cada dato.`}
      head={["Indicador", "Período", first.label, second.label, "Diferencia"]}
      textColumns={[1]}
      rows={metrics.map((m) => {
        const [a, b] = m.bySex![dept.id];
        return {
          key: m.slug,
          cells: [
            <Link key="n" href={`/indicadores/${m.slug}`}>
              {m.name}
            </Link>,
            shortLabel(m.source.when),
            evenAmount(m, a.value),
            evenAmount(m, b.value),
            formatDelta(b.value - a.value, m.unit, m.decimals),
          ],
        };
      })}
    />
  );
}

function WhereTheyStudy({ dept }: { dept: Territory }) {
  const origin = getStudentOrigin(dept.id);
  const montevideo = dept.id === "UY-MO";
  const education = (
    <p data-no-export>
      <Link className="btn hueco mt-5" href={`/departamentos/${dept.slug}/educacion`}>
        Educación en {dept.name}
      </Link>
    </p>
  );
  if (!origin || origin.personas === 0) {
    return (
      <section className="ancho sec" aria-labelledby="donde-se-estudia">
        <h2 id="donde-se-estudia">Dónde se estudia</h2>
        {education}
      </section>
    );
  }
  const rows = [
    { name: `Solo en ${dept.name}`, value: origin.soloEnDepartamento },
    { name: `En ${dept.name} y otro lado`, value: origin.enDepartamentoYOtro },
    ...(montevideo ? [] : [{ name: "Solo en Montevideo", value: origin.soloMontevideo }]),
    { name: "En otros lados", value: origin.otros },
  ];
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <section className="ancho sec" aria-labelledby="donde-se-estudia" data-share-card>
      <ChartHeading
        id="donde-se-estudia"
        title={
          montevideo
            ? "Dónde cursan la UdelaR los que ya vivían en Montevideo"
            : `Dónde cursa la UdelaR la gente de ${dept.name}`
        }
      />
      <BarRows
        className="votos"
        rows={rows.map((r) => ({
          ...r,
          text: `${formatNumber(r.value)}${r.value ? ` (${formatFree((r.value / origin.personas) * 100, 1)}%)` : ""}`,
          tone: r.value === max ? "hoy" : undefined,
        }))}
      />
      <p className="lectura">
        Son {formatNumber(origin.personas)} estudiantes que vivían en {dept.name} el año antes de entrar.
      </p>
      <p className="fuente">
        <a href={formaUdelarFuente.sourceUrl} target="_blank" rel="noopener noreferrer">
          UdelaR (DGPlan)
        </a>
        , {origin.period}
      </p>
      {education}
    </section>
  );
}

function Government({ dept }: { dept: Territory }) {
  const winner = getGovernment(dept.id);
  const municipalities = municipalitiesOf(dept.id);
  if (!winner) return null;
  return (
    <section className="ancho sec" aria-labelledby="gobierno" data-share-card>
      <ChartHeading id="gobierno" title="Quién gobierna" exportTitle={`Quién gobierna ${dept.name}`} />
      <div className="gobierna">
        <div>
          <p className="dicho grande">{winner.electedName}</p>
          <p>{getParty(winner.partyId)!.name}. Intendencia 2025-2030.</p>
          <VoteBar
            label={`Elección departamental de 2025 en ${dept.name}`}
            parts={voteParts("departamental-2025", dept.id).map((p) => ({
              name: p.party.name,
              color: p.party.color,
              share: p.share,
            }))}
          />
          <p className="fuente">
            Sobre los votos a lemas. Corte Electoral, mayo de 2025, <CatalogCredit sourceUrl={CONJUNTO_ELECCIONES_2025} />
          </p>
          <h3 className="mt-9">Cómo votó en la primera vuelta de 2024</h3>
          <VoteBar label={`Primera vuelta de 2024 en ${dept.name}`} parts={firstRoundParts(dept.id)} />
          <p className="fuente">
            Sobre todos los votos emitidos. Corte Electoral, octubre de 2024,{" "}
            <CatalogCredit sourceUrl={CONJUNTO_ELECCIONES_2024} />
          </p>
        </div>
        {municipalities.length ? (
          <div>
            <h3>{municipalities.length === 1 ? "Un municipio" : `${municipalities.length} municipios`}</h3>
            <ul className="munis">
              {municipalities.map((m) => {
                const mayor = getGovernment(m.id);
                return (
                  <li key={m.id}>
                    <b>{m.name}</b>
                    {mayor ? (
                      <span>
                        {[mayor.electedName, getParty(mayor.partyId)!.shortName].filter(Boolean).join(", ")}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <p className="fuente mt-3">
              No todo el territorio del departamento tiene municipio.{" "}
              <Link href="/municipios">Los 136 del país</Link>
            </p>
          </div>
        ) : null}
      </div>
      {municipalities.length ? (
        <Fold summary="Ver los municipios en una tabla">
          <MunicipalitiesTable department={dept} />
          <p className="fuente mt-3">
            Población: INE, Censo 2023,{" "}
            {dept.id === "UY-MO"
              ? "agregada por municipio desde la cartografía censal."
              : "por municipio según el Observatorio Territorio Uruguay (OPP)."}
          </p>
        </Fold>
      ) : null}
    </section>
  );
}
