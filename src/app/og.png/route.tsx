import { getIndicator } from "@/data/dictionary";
import { departmentData } from "@/lib/data/charts";
import { renderOgImage, tonedMap } from "@/lib/og";
import { SITE_TAGLINE } from "@/lib/site";

// La vista previa del inicio y de las páginas sin imagen propia. Se arma en el
// build y se sirve en /og.png, sin query ni redirects: los rastreadores de
// LinkedIn y WhatsApp son estrictos con esto.
export const dynamic = "force-static";

export async function GET() {
  const poverty = departmentData(getIndicator("pobreza-personas")!)!;
  return renderOgImage({
    title: SITE_TAGLINE,
    phrase: "Mapas, indicadores, elecciones y comparaciones por departamento y municipio.",
    source: `En el mapa, la pobreza: ${poverty.source.name}, ${poverty.source.when}`,
    drawing: await tonedMap(poverty.values),
  });
}
