import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BarRows from "@/components/charts/BarRows";
import ChartHeading from "@/components/charts/ChartHeading";
import GroupSection from "@/components/charts/GroupSection";
import PovertyLine from "@/components/charts/PovertyLine";
import SeriesBlock, { type Series } from "@/components/charts/SeriesBlock";
import EmbedButton from "@/components/embed/EmbedButton";
import PlaceBlock, { type PlaceMetric } from "@/components/map/PlaceBlock";
import TerritoryTable from "@/components/map/TerritoryTable";
import { StatusBadge } from "@/components/ui/Badge";
import CatalogCredit from "@/components/ui/CatalogCredit";
import Fold from "@/components/ui/Fold";
import StateView from "@/components/ui/StateView";
import { CATEGORIES } from "@/data/categories";
import { dataHref, getCatalogDataset } from "@/data/catalogo";
import { activeIndicators, getIndicator } from "@/data/dictionary";
import { getObservationSource, getSource } from "@/data/sources";
import { lineaPobreza, type PeriodKind } from "@/lib/data";
import { countryData, departmentPopulation, placeMetric, places } from "@/lib/data/charts";
import { downloadForIndicator, type Download } from "@/lib/downloads";
import {
  amount,
  change,
  endsSentence,
  headline,
  longPeriod as longDate,
  noDash,
  sentence,
  shortPeriod,
  type Metric,
} from "@/lib/frases";
import { mapFrame } from "@/lib/geo";
import { SITE_NAME } from "@/lib/site";
import type { Indicator, Observation } from "@/lib/types";

export function generateStaticParams() {
  return activeIndicators.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const indicator = getIndicator(slug);
  if (!indicator) return {};
  return {
    title: indicator.name,
    description: `${indicator.question} ${indicator.plainDefinition}`,
    // getIndicator también acepta el id (/indicadores/inflacion-interanual):
    // la canónica es siempre la del slug, para que no cuente como duplicada.
    alternates: { canonical: `/indicadores/${indicator.slug}` },
    openGraph: {
      title: `${indicator.question} · ${SITE_NAME}`,
      description: `${indicator.question} ${indicator.plainDefinition}`,
      url: `/indicadores/${indicator.slug}`,
      images: [
        {
          url: `/og/indicador/${indicator.slug}.png`,
          width: 1200,
          height: 630,
          alt: `${indicator.name} en ${SITE_NAME}, con su último dato, período y fuente`,
          type: "image/png",
        },
      ],
    },
  };
}

export default async function IndicadorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const indicator = getIndicator(slug);
  if (!indicator || indicator.status !== "active") notFound();

  const metric: Metric = { slug: indicator.slug, unit: indicator.unit, decimals: indicator.decimals };
  const { latest, fine, annual, yearAgo } = countryData(indicator);
  const place = placeMetric(indicator);
  const category = CATEGORIES.find((c) => c.id === indicator.category);
  const csv = downloadForIndicator(indicator.slug);

  // Cada granularidad en su propia vista: la mensual del INE y la anual del Banco
  // Mundial no se empalman nunca.
  const series: Series[] = [];
  if (fine) series.push({ label: STEP[fine.kind], points: fine.points, source: fine.source });
  if (annual)
    series.push({
      label: STEP.anual,
      points: annual.points,
      source: annual.source,
      warning:
        annual.secondary && latest
          ? `Es la serie larga, para ver la evolución. No se empalma con el dato de arriba, que es de ${latest.source.name}.`
          : undefined,
    });

  const meaning = (
    <div>
      <h2 className="h-ch">Qué significa</h2>
      <p>{noDash(indicator.plainDefinition)}</p>
    </div>
  );
  const caution = indicator.comparability ? (
    <div>
      <h2 className="h-ch">Ojo al comparar</h2>
      <p>{noDash(indicator.comparability)}</p>
      <p className="fuente">
        <Link href="/fuentes#comparabilidad">Cómo se manejan los cambios de metodología</Link>
      </p>
    </div>
  ) : null;
  // Con un solo dato previo no hay serie, pero se pueden poner los dos lado a lado.
  const pairOnly = series.length === 0 && latest?.prev !== undefined;

  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <nav className="miga" aria-label="Estás en">
          <Link href="/indicadores">Indicadores</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/indicadores#${indicator.category}`}>{category?.name}</Link>
        </nav>
        <div className="ind-g">
          <div className="ind-t">
            <h1 id="titulo">{headline(indicator)}</h1>
            {latest ? (
              <>
                <p className="cifra enorme">{amount(metric, latest.value)}</p>
                <p className="dicho grande">{sentence(metric, latest.value) ?? noDash(indicator.plainDefinition)}</p>
                {yearAgo ? (
                  <p>
                    Un año antes era {amount(metric, yearAgo.value)}: {change(metric, yearAgo.value, latest.value)}.
                  </p>
                ) : null}
                <p className="fuente">
                  <a href={latest.source.href} target="_blank" rel="noopener noreferrer">
                    {latest.source.name}
                  </a>
                  , {latest.source.when} <StatusBadge status={latest.obs.status} />
                </p>
              </>
            ) : place ? (
              <>
                <p className="dicho grande">{endsSentence(metric, place.values, ranked(place))}</p>
                <p className="fuente">
                  <a href={place.source.href} target="_blank" rel="noopener noreferrer">
                    {place.source.name}
                  </a>
                  , {place.source.when}. Este dato existe por departamento, no para todo el país.
                </p>
              </>
            ) : (
              <StateView kind="pending" />
            )}
          </div>
          {series.length > 0 ? (
            <SeriesBlock
              metric={metric}
              name={indicator.name}
              question={headline(indicator)}
              series={series}
              exportName={`${indicator.slug}-evolucion`}
            />
          ) : pairOnly ? (
            <div className="ind-d">
              <BarRows
                className="pareja"
                label={`${indicator.name}: los dos últimos datos`}
                rows={[latest!.prev!, { period: latest!.obs.period, value: latest!.value }].map((p, k) => ({
                  name: shortPeriod(p.period),
                  value: p.value,
                  text: amount(metric, p.value),
                  tone: k ? "hoy" : undefined,
                }))}
              />
            </div>
          ) : (
            <div className="ind-d textos">
              {meaning}
              {caution}
            </div>
          )}
        </div>
      </section>

      {series.length > 0 || pairOnly ? (
        <section className="ancho sec dos" aria-label="Cómo leerlo">
          {meaning}
          {caution}
        </section>
      ) : null}

      <GroupSection indicator={indicator} />

      {indicator.id === "pobreza-personas" || indicator.id === "pobreza-hogares" ? (
        <PovertyLine
          rows={lineaPobreza.filas}
          when={lineaPobreza.periodLabel}
          sourceUrl={lineaPobreza.sourceUrl}
        />
      ) : null}

      {place ? (
        <section className="ancho sec" aria-labelledby="por-departamento" data-share-card>
          <ChartHeading
            id="por-departamento"
            title="Por departamento"
            exportTitle={`${indicator.name} por departamento`}
          />
          <PlaceBlock frame={mapFrame("departamentos")} places={places} metrics={[place]} linkSource={false} />
          <Fold summary="Ver los datos en una tabla">
            <TerritoryTable
              metric={place}
              places={places}
              population={departmentPopulation}
              profileBase="/departamentos"
            />
          </Fold>
        </section>
      ) : null}

      <Method indicator={indicator} obs={latest?.obs} csv={csv} embeddable={place !== undefined} />
    </>
  );
}

const STEP: Record<PeriodKind, string> = {
  mensual: "Por mes",
  trimestral: "Por trimestre",
  semestral: "Por semestre",
  anual: "Por año",
};

const ranked = (m: PlaceMetric) =>
  places.filter((p) => m.values[p.id] !== undefined).sort((a, b) => m.values[b.id] - m.values[a.id]);

/** Cómo se mide y de dónde sale: la procedencia completa del dato que se muestra arriba. */
function Method({
  indicator,
  obs,
  csv,
  embeddable,
}: {
  indicator: Indicator;
  obs?: Observation;
  csv?: Download;
  embeddable: boolean;
}) {
  const source = obs ? getObservationSource(indicator.sourceId, obs) : getSource(indicator.sourceId);
  const original = obs?.sourceUrl ?? indicator.sourceUrl;
  const inCatalog = getCatalogDataset(original) !== undefined;
  return (
    <section className="ancho sec dos" aria-label="Método y fuente">
      <div>
        <h2 className="h-ch">Cómo se mide</h2>
        <p>{noDash(indicator.methodology)}</p>
        {obs?.notes ? <p className="fuente">{noDash(obs.notes).replace(/ · /g, ". ")}</p> : null}
      </div>
      <div>
        <h2 className="h-ch">De dónde sale</h2>
        <p>{source ? noDash(source.name) : indicator.sourceId}.</p>
        {inCatalog ? (
          <p className="fuente">
            Sale del <CatalogCredit sourceUrl={original} />.
          </p>
        ) : null}
        <p className="fuente">Lo trajimos el {longDate(obs?.retrievedAt ?? indicator.lastUpdated)}.</p>
        <div className="botones">
          <a className="btn" href={dataHref(original)} target="_blank" rel="noopener noreferrer">
            Ir a la fuente
          </a>
          {csv && csv.rows > 0 ? (
            <a className="btn hueco" href={`/datos/${csv.file}`} download>
              Descargar CSV
            </a>
          ) : null}
          {embeddable ? (
            <EmbedButton
              title={indicator.name}
              options={[
                { label: "Mapa", path: `/embed/mapa/${indicator.slug}`, height: 660 },
                { label: "Ranking", path: `/embed/ranking/${indicator.slug}`, height: 860 },
              ]}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
