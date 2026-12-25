import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { activeIndicators } from "@/data/dictionary";
import { departments, getDepartmentBySlug } from "@/data/territories";
import { territoryMetrics } from "@/lib/data/charts";
import { SITE_NAME } from "@/lib/site";
import FactRow from "@/components/charts/FactRow";
import EducacionTerciaria from "@/components/educacion/EducacionTerciaria";
import EstudianAfuera from "@/components/educacion/EstudianAfuera";
import IngresosSede from "@/components/educacion/IngresosSede";
import MediaSuperior from "@/components/educacion/MediaSuperior";

/** Los indicadores de educación que se publican por departamento. */
const EDUCATION = new Set(activeIndicators.filter((i) => i.subCategory === "educacion").map((i) => i.slug));
const METRICS = territoryMetrics(departments).filter((m) => EDUCATION.has(m.slug));

export function generateStaticParams() {
  return departments.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const dept = getDepartmentBySlug(slug);
  if (!dept) return {};
  const description = `Educación en ${dept.name}: carreras públicas, de dónde vienen los estudiantes de la UdelaR, qué estudian afuera, 6º de liceo y UTU, con fuentes verificables.`;
  return {
    title: `Educación en ${dept.name}`,
    description,
    alternates: { canonical: `/departamentos/${dept.slug}/educacion` },
    openGraph: {
      title: `Educación en ${dept.name} · ${SITE_NAME}`,
      description,
      url: `/departamentos/${dept.slug}/educacion`,
      // Declarar openGraph pisa la imagen general: sin esto el link salía sin foto.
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

/** Panel de educación de un departamento, aparte de los indicadores generales. */
export default async function EducacionDepartamento({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dept = getDepartmentBySlug(slug);
  if (!dept) notFound();
  const metrics = METRICS.filter((m) => m.values[dept.id] !== undefined);
  const sources = [...new Set(metrics.map((m) => m.source.name))];

  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <nav className="miga" aria-label="Estás en">
          <Link href="/departamentos">Departamentos</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/departamentos/${dept.slug}`}>{dept.name}</Link>
        </nav>
        <h1 id="titulo">Educación en {dept.name}</h1>
        <p className="intro">
          Qué se estudia en {dept.name}, de dónde vienen sus estudiantes universitarios y qué carreras van a buscar a
          otros departamentos.
        </p>
        {metrics.length ? (
          <>
            <h2 className="mt-9">En números</h2>
            <p className="intro">
              La raya negra es el valor del país, cuando existe. La barra entera sería el departamento más alto.
            </p>
            <ul className="datos">
              {metrics.map((m) => (
                <FactRow key={m.slug} metric={m} territories={[{ ...dept, tone: "hoy" }]} showCountry />
              ))}
            </ul>
            <p className="fuente mt-4">Fuentes: {new Intl.ListFormat("es-UY").format(sources)}.</p>
          </>
        ) : null}
      </section>
      <EducacionTerciaria dept={dept} />
      <IngresosSede dept={dept} />
      <EstudianAfuera dept={dept} />
      <MediaSuperior dept={dept} />
    </>
  );
}
