import type { Metadata } from "next";
import Link from "next/link";
import { dictionary } from "@/data/dictionary";
import { getSource, sources } from "@/data/sources";
import ReadingGuide from "@/components/charts/ReadingGuide";
import { StatusBadge } from "@/components/ui/Badge";
import DataTable from "@/components/ui/DataTable";
import { CATALOGO_NACIONAL, LICENCIA_DAG, catalogDatasetUrl, catalogDatasets } from "@/data/catalogo";
import type { DataStatus } from "@/lib/types";
import { LIMITES_DEPARTAMENTOS_URL, LIMITES_MUNICIPIOS_URL } from "@/data/limites";
import { noDash } from "@/lib/frases";

export const metadata: Metadata = {
  title: "Fuentes y metodología",
  description:
    "Cómo leer los gráficos de realidad.uy y de dónde salen los datos: organismos oficiales, diccionario de indicadores, tipos de dato y proceso de validación.",
};

const LEVEL_LABEL: Record<string, string> = {
  pais: "País",
  departamento: "Departamento",
  municipio: "Municipio",
};

const SECCIONES = [
  { id: "leer", label: "Cómo leer" },
  { id: "organismos", label: "Organismos" },
  { id: "catalogo", label: "Datos abiertos" },
  { id: "tipos", label: "Tipos de dato" },
  { id: "diccionario", label: "Diccionario" },
  { id: "validacion", label: "Validación" },
  { id: "comparabilidad", label: "Comparabilidad" },
  { id: "revision", label: "Revisión externa" },
  { id: "geo", label: "Límites" },
];

const TIPOS: { status: DataStatus; text: string }[] = [
  {
    status: "OFFICIAL",
    text: "Publicado por el organismo oficial competente, sin transformación.",
  },
  {
    status: "CALCULATED",
    text: "Derivado de datos oficiales con una fórmula documentada (por ejemplo, tasa de homicidios = víctimas ÷ población censal × 100.000).",
  },
  {
    status: "SECONDARY",
    text: "Fuente internacional que reproduce o estima datos del país (Banco Mundial). Solo para evolución histórica, nunca para titulares si existe dato oficial.",
  },
  {
    status: "UNAVAILABLE",
    text: "No existe dato público para ese territorio o período: la plataforma lo dice en lugar de estimar.",
  },
];

const REGLAS_COMPARACION = [
  "Solo se comparan períodos de la misma granularidad: mes con mes, trimestre con trimestre, semestre con semestre y año con año. Una estimación semestral nunca se compara con el año completo.",
  "Un semestre se compara, por defecto, con el mismo semestre del año anterior, porque el indicador puede tener un componente estacional. Si el lector elige dos semestres distintos del año, el comparador lo avisa.",
  "Cuando un organismo cambia la metodología, el dato que estrena la medición nueva queda marcado y el sitio no calcula la diferencia contra los anteriores.",
  "Cada indicador afectado por un cambio de metodología lo dice a la vista, en su página, bajo “Ojo al comparar”: qué cambió y desde cuándo.",
];

const PASOS_VALIDACION = [
  "Se verifica la fuente: organismo competente y URL del dato concreto.",
  "Se verifican el período y la unidad contra la publicación original.",
  "Se verifica el territorio (códigos ISO 3166-2 para departamentos).",
  "Los valores faltantes se declaran: nunca se rellenan con ceros ni estimaciones propias.",
  "Se detectan valores atípicos y se contrastan con la fuente.",
  "Se registran los cambios metodológicos (rediseño de la ECH 2021, nueva medición de pobreza 2025, cambio de base del PIB): las series no comparables nunca se empalman en silencio.",
  "Recién entonces el dato se publica como validado.",
];

export default function FuentesPage() {
  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="leer">
        <h1 id="leer">Cómo leer los gráficos</h1>
        <p className="intro">Son tres, siempre los mismos, y tienen escritos los números que importan.</p>
        <nav className="seg nivel" aria-label="Secciones de esta página">
          {SECCIONES.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.label}
            </a>
          ))}
        </nav>
        <ReadingGuide />
      </section>

      <section className="ancho sec" aria-labelledby="organismos">
        <h2 id="organismos">{sources.length} fuentes, todas públicas</h2>
        <p className="intro">
          Ningún dato de esta plataforma es propio: todo sale de organismos que lo publican. Acá está el detalle de cada
          uno, de cada indicador y de cómo se revisa un dato antes de publicarlo.
        </p>
        <ul className="fuentes">
          {sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {noDash(s.name)}
              </a>
              <p>
                {s.type === "international" ? "Fuente secundaria. " : ""}
                {noDash(s.provides).replace("→", " a ")}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="ancho sec" aria-labelledby="catalogo">
        <h2 id="catalogo">Lo que sale del Catálogo Nacional de Datos Abiertos</h2>
        <p className="intro">
          Estos conjuntos están publicados en el{" "}
          <a href={CATALOGO_NACIONAL.url} target="_blank" rel="noopener noreferrer">
            {CATALOGO_NACIONAL.name}
          </a>{" "}
          y se usan bajo la{" "}
          <a href={LICENCIA_DAG.url} target="_blank" rel="noopener noreferrer">
            {LICENCIA_DAG.name}
          </a>
          . Cada dato del sitio que sale de uno de ellos cita el conjunto con su nombre y un enlace a su página en el
          catálogo.
        </p>
        <ul className="fuentes">
          {catalogDatasets.map((d) => (
            <li key={d.id}>
              <a href={catalogDatasetUrl(d)} target="_blank" rel="noopener noreferrer">
                {noDash(d.title)}
              </a>
              <p>
                {noDash(d.organization)}. {noDash(d.usedFor)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="ancho sec" aria-labelledby="tipos">
        <h2 id="tipos">Tipos de dato</h2>
        <p className="intro">
          Cada dato declara de qué clase es. La etiqueta aparece al lado de la cifra en la página del indicador.
        </p>
        <dl className="tipos">
          {TIPOS.map((t) => (
            <div key={t.status}>
              <dt>
                <StatusBadge status={t.status} />
              </dt>
              <dd>{t.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="ancho sec" aria-labelledby="diccionario">
        <h2 id="diccionario">Diccionario de indicadores</h2>
        <p className="intro mb-5">
          Los {dictionary.filter((i) => i.status === "active").length} indicadores activos
          {dictionary.some((i) => i.status !== "active") ? " y los que están en preparación" : ""}. Cada uno tiene su
          página, con la definición y la metodología.
        </p>
        <DataTable
          tall
          caption="Diccionario de indicadores de la plataforma"
          head={["Indicador", "Unidad", "Fuente", "Frecuencia", "Nivel", "Estado"]}
          textColumns={[1, 2, 3, 4, 5]}
          rows={dictionary.map((i) => ({
            key: i.id,
            cells: [
              i.status === "active" ? (
                <Link key="n" href={`/indicadores/${i.slug}`}>
                  {i.name}
                </Link>
              ) : (
                i.name
              ),
              i.unit,
              getSource(i.sourceId)?.shortName,
              i.periodicity,
              i.geographicLevel.map((l) => LEVEL_LABEL[l]).join(", "),
              i.status === "active" ? "Activo" : "En preparación",
            ],
          }))}
        />
      </section>

      <section className="ancho sec" aria-labelledby="validacion">
        <h2 id="validacion">¿Cómo se valida un dato antes de publicarse?</h2>
        <ol className="pasos">
          {PASOS_VALIDACION.map((paso) => (
            <li key={paso}>{paso}</li>
          ))}
        </ol>
      </section>

      <section className="ancho sec" aria-labelledby="comparabilidad">
        <h2 id="comparabilidad">¿Cómo se comparan datos de distintos períodos?</h2>
        <div className="prosa mt-4">
          <ul>
            {REGLAS_COMPARACION.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
        <h3 className="mt-9">Cambios de metodología registrados</h3>
        <dl className="tipos">
          {dictionary
            .filter((i) => i.status === "active" && i.comparability)
            .map((i) => (
              <div key={i.id}>
                <dt>
                  <Link href={`/indicadores/${i.slug}`}>{i.name}</Link>
                </dt>
                <dd>{noDash(i.comparability!)}</dd>
              </div>
            ))}
        </dl>
      </section>

      <section className="ancho sec" aria-labelledby="revision">
        <div className="prosa">
          <h2 id="revision">Revisión metodológica externa</h2>
          <p>
            En octubre de 2026 la Unidad de Métodos y Acceso a Datos (UMAD) de la Facultad de Ciencias Sociales de la
            Universidad de la República revisó, a pedido de la plataforma, tres decisiones metodológicas y las consideró
            razonables:
          </p>
          <ol>
            <li>
              Mostrar notas metodológicas visibles que avisen de los cambios de metodología y de lo que implican para
              comparar entre años.
            </li>
            <li>
              Comparar los indicadores semestrales solo con otros semestres, porque pueden tener un componente
              estacional.
            </li>
            <li>
              Tomar 2022 como año de referencia de la esperanza de vida por departamento (el promedio 2021-2023 que
              publica el INE).
            </li>
          </ol>
          <p>
            La revisión no hace a la UMAD responsable de los datos: cada cifra sigue siendo responsabilidad del
            organismo que la produce y su presentación, de esta plataforma.
          </p>
        </div>
      </section>

      <section className="ancho sec" aria-labelledby="geo">
        <div className="prosa">
          <h2 id="geo">Límites territoriales</h2>
          <h3>19 departamentos</h3>
          <p>
            <a href={LIMITES_DEPARTAMENTOS_URL} target="_blank" rel="noopener noreferrer">
              GeoJSON oficial de IDE Uruguay / Servicio Geográfico Militar
            </a>
            , que se publicó en el Catálogo Nacional bajo la {LICENCIA_DAG.name}. El conjunto ya no aparece en el
            listado del catálogo, pero el archivo sigue publicado. Geometría simplificada para la web: no usar para
            fines catastrales.
          </p>
          <h3>8 municipios de Montevideo</h3>
          <p>
            Derivados de la cartografía censal del INE (Censo 2023) agrupando los Centros Comunales Zonales según la
            correspondencia oficial de la Intendencia. El shapefile oficial de la IM estaba dañado en su servidor al
            momento de la ingesta (25/08/2026, documentado en el repositorio).
          </p>
          <h3>136 municipios del país</h3>
          <p>
            <a href={LIMITES_MUNICIPIOS_URL} target="_blank" rel="noopener noreferrer">
              Capa oficial “Municipios” de la Dirección Nacional de Ordenamiento Territorial (MVOT)
            </a>
            , servida por el geoserver del Ministerio de Ambiente (WFS) y actualizada al 18/09/2025. Construida a partir
            de las Series Electorales 2025 en cooperación entre IDEuy y la Corte Electoral (Circular Nº 12208). Los
            municipios no cubren todo el territorio: las zonas rurales sin municipio se muestran en blanco en el mapa.
            Geometría simplificada para la web: no usar para fines catastrales.
          </p>
        </div>
      </section>
    </>
  );
}
