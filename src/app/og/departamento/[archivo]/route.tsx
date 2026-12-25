import { departments, getDepartmentBySlug } from "@/data/territories";
import { departmentPopulation } from "@/lib/data/charts";
import { formatNumber } from "@/lib/format";
import { markedMap, renderOgImage } from "@/lib/og";

// Ver la nota en /og/indicador/[archivo]/route.tsx: ruta propia para que la
// página pueda declarar la imagen en su metadata, en el orden correcto.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return departments.map((d) => ({ archivo: `${d.slug}.png` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ archivo: string }> }) {
  const { archivo } = await params;
  const dept = getDepartmentBySlug(archivo.replace(/\.png$/, ""));
  if (!dept) return new Response("No encontrado", { status: 404 });

  return renderOgImage({
    title: dept.name,
    value: formatNumber(departmentPopulation[dept.id]),
    phrase: "personas. Trabajo, pobreza, educación, seguridad y elecciones, contra el resto del país.",
    source: "INE, Censo 2023",
    drawing: await markedMap(dept.id),
  });
}
