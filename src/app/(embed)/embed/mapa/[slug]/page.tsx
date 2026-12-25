import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EmbedFrame from "@/components/embed/EmbedFrame";
import EmbedMap from "@/components/embed/EmbedMap";
import type { MapEntry } from "@/components/map/ChoroplethMap";
import { activeIndicators, getIndicator } from "@/data/dictionary";
import { departments } from "@/data/territories";
import { placeMetric, places, territoryCards } from "@/lib/data/charts";
import { withUnit } from "@/lib/frases";
import { mapFrame } from "@/lib/geo";
import { quantileScale } from "@/lib/scale";

const GOBIERNO = "gobierno";
const frame = mapFrame("departamentos");

/** Indicadores con dato departamental, más el mapa de partido de gobierno. */
export function generateStaticParams() {
  const slugs = activeIndicators.filter((i) => placeMetric(i)).map((i) => i.slug);
  return [GOBIERNO, ...slugs].map((slug) => ({ slug }));
}

export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

const metricOf = (slug: string) => {
  const indicator = getIndicator(slug);
  return indicator && placeMetric(indicator);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Mapa para insertar: ${metricOf(slug)?.name ?? "Partido de gobierno"}` };
}

export default async function EmbedMapaPage({ params }: Props) {
  const { slug } = await params;
  return slug === GOBIERNO ? <GovernmentMap /> : <MetricMap slug={slug} />;
}

function GovernmentMap() {
  const entries: Record<string, MapEntry> = {};
  const parties = new Map<string, { color: string; label: string }>();
  for (const t of territoryCards(departments)) {
    const g = t.government;
    entries[t.id] = {
      label: t.name,
      fill: g?.color ?? "var(--color-line)",
      sublabel: g ? [g.party, g.elected].filter(Boolean).join(", ") : "Sin dato",
    };
    if (g) parties.set(g.partyId, { color: g.color, label: g.party });
  }
  return (
    <EmbedFrame
      title="Partido de gobierno departamental"
      subtitle="Intendencias electas en 2025 (período 2025-2030)"
      sourceLine="Corte Electoral, elecciones departamentales 2025"
      href="/elecciones"
    >
      <EmbedMap
        frame={frame}
        entries={entries}
        legend={{ kind: "categorical", items: [...parties.values()], title: "Partido de gobierno" }}
        mapTitle="Partido de gobierno de los 19 departamentos de Uruguay"
      />
    </EmbedFrame>
  );
}

function MetricMap({ slug }: { slug: string }) {
  const metric = metricOf(slug);
  if (!metric) notFound();
  const scale = quantileScale(Object.values(metric.values));
  const entries: Record<string, MapEntry> = {};
  for (const p of places) {
    const v = metric.values[p.id];
    entries[p.id] = {
      label: p.name,
      fill: v === undefined ? "var(--color-line)" : scale.fillFor(v),
      sublabel: v === undefined ? "Sin dato" : `${withUnit(metric, v)} (${metric.source.when})`,
    };
  }
  const { name, when } = metric.source;
  return (
    <EmbedFrame
      title={metric.name}
      subtitle={`Por departamento, ${when}`}
      sourceLine={`${name}, ${when}`}
      href={`/indicadores/${slug}`}
    >
      <EmbedMap
        frame={frame}
        entries={entries}
        legend={{
          kind: "sequential",
          breaks: scale.breaks,
          unit: metric.unit,
          decimals: metric.decimals,
          title: `${metric.name}, ${when}`,
        }}
        mapTitle={`${metric.name} por departamento`}
      />
    </EmbedFrame>
  );
}
