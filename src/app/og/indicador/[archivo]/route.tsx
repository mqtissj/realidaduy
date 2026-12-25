import { activeIndicators, getIndicator } from "@/data/dictionary";
import { countryData, departmentData, places, sketchOf } from "@/lib/data/charts";
import { amount, endsSentence, headline, noDash, sentence } from "@/lib/frases";
import { renderOgImage, sketch } from "@/lib/og";

// Imágenes de vista previa por indicador, en una URL propia y estable
// (/og/indicador/<slug>.png) en vez de la convención opengraph-image de Next:
// esa emite og:image:alt y og:image:type ANTES de og:image, fuera del orden que
// manda el spec, y LinkedIn descarta la imagen. Con ruta propia, la página
// declara la imagen en su metadata y el orden queda bien.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return activeIndicators.map((i) => ({ archivo: `${i.slug}.png` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ archivo: string }> }) {
  const { archivo } = await params;
  const indicator = getIndicator(archivo.replace(/\.png$/, ""));
  if (!indicator) return new Response("No encontrado", { status: 404 });

  const { latest } = countryData(indicator);
  const departments = latest ? undefined : departmentData(indicator);
  const source = latest?.source ?? departments?.source;
  const drawn = sketchOf(indicator);
  const ranked = departments
    ? places
        .filter((p) => departments.values[p.id] !== undefined)
        .sort((a, b) => departments.values[b.id] - departments.values[a.id])
    : [];
  return renderOgImage({
    title: headline(indicator),
    value: latest && amount(indicator, latest.value),
    phrase: latest
      ? sentence(indicator, latest.value)
      : departments
        ? endsSentence(indicator, departments.values, ranked)
        : noDash(indicator.plainDefinition),
    source: source && `${source.name}, ${source.when}`,
    drawing: drawn && (await sketch(drawn)),
  });
}
