import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BarRows from "@/components/charts/BarRows";
import EmbedFrame from "@/components/embed/EmbedFrame";
import { activeIndicators, getIndicator } from "@/data/dictionary";
import { placeMetric, places } from "@/lib/data/charts";
import { amount, evenAmount, isCount } from "@/lib/frases";
import { barScale } from "@/lib/grafico";
import { quantileScale } from "@/lib/scale";

export function generateStaticParams() {
  return activeIndicators.filter((i) => placeMetric(i)).map((i) => ({ slug: i.slug }));
}

export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

const metricOf = (slug: string) => {
  const indicator = getIndicator(slug);
  return indicator && placeMetric(indicator);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Ranking para insertar: ${metricOf(slug)?.name ?? slug}` };
}

export default async function EmbedRankingPage({ params }: Props) {
  const { slug } = await params;
  const metric = metricOf(slug);
  if (!metric) notFound();
  const values = Object.values(metric.values);
  const country = isCount(metric.unit) ? null : metric.country;
  const scale = quantileScale(values);
  const { name, when } = metric.source;
  return (
    <EmbedFrame
      title={metric.name}
      subtitle={`Los departamentos de mayor a menor, ${when}`}
      sourceLine={`${name}, ${when}`}
      href={`/indicadores/${slug}`}
    >
      {/* Sin enlaces: dentro de un iframe, navegar sacaría al lector de la nota. */}
      <BarRows
        className="orden"
        column
        label={`${metric.name}, de mayor a menor`}
        rows={places
          .filter((p) => metric.values[p.id] !== undefined)
          .sort((a, b) => metric.values[b.id] - metric.values[a.id])
          .map((p) => ({
            key: p.id,
            name: p.name,
            value: metric.values[p.id],
            text: evenAmount(metric, metric.values[p.id]),
            tone: `t${scale.toneFor(metric.values[p.id])}`,
          }))}
        {...barScale(metric.unit, [...values, ...(country === null ? [] : [country])])}
        reference={
          country === null ? undefined : { value: country, label: `Uruguay ${amount(metric, country, true)}` }
        }
      />
    </EmbedFrame>
  );
}
