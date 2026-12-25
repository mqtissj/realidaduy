import type { Metadata } from "next";
import Link from "next/link";
import { downloads } from "@/lib/downloads";
import { formatNumber } from "@/lib/format";
import { noDash } from "@/lib/frases";
import { SITE_HOST, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Descargar datos",
  description:
    "Todos los datos de realidad.uy en CSV abierto, con fuente, período y estado de cada observación. Uso libre citando la fuente original.",
};

const completos = downloads.filter((d) => d.group === "completo");
const porIndicador = downloads.filter((d) => d.group === "indicador");

type Row = (typeof downloads)[number];

function Downloads({ files }: { files: Row[] }) {
  return (
    <ul className="descargas">
      {files.map((d) => (
        <li key={d.file}>
          <div>
            <h3>{d.title}</h3>
            <p>{noDash(d.description)}</p>
            <p className="fuente">
              <code>{d.file}</code>, {formatNumber(d.rows)} filas
              {d.href ? (
                <>
                  . <Link href={d.href}>Ver en el sitio</Link>
                </>
              ) : null}
            </p>
          </div>
          <a className="btn hueco" href={`/datos/${d.file}`} download>
            Descargar<span className="sr-only"> {d.title} en</span> CSV
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function DatosPage() {
  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <h1 id="titulo">Descargar datos</h1>
        <p className="intro">
          Todo lo que se ve en la plataforma se puede bajar en CSV. Cada fila viaja con su procedencia completa:
          territorio, período, unidad, estado del dato, organismo y dirección de la publicación original.
        </p>
        <h2 id="completos" className="mt-9">
          Conjuntos completos
        </h2>
        <Downloads files={completos} />
      </section>

      <section className="ancho sec" aria-labelledby="por-indicador">
        <h2 id="por-indicador">Por indicador</h2>
        <p className="intro">La serie completa de un indicador en todos los territorios donde se publica.</p>
        <Downloads files={porIndicador} />
      </section>

      <section className="ancho sec" aria-labelledby="insertar">
        <div className="prosa">
          <h2 id="insertar">Insertar un gráfico en tu sitio</h2>
          <p>
            Cualquier mapa o ranking se puede publicar dentro de una nota con un iframe. El botón{" "}
            <strong>Insertar</strong> de cada indicador te da el código armado; también podés escribirlo a mano:
          </p>
          {/* Focalizable: en el celular el código se desliza y tiene que poder
              desplazarse con el teclado (WCAG 2.1.1). */}
          <pre tabIndex={0} aria-label="Código de ejemplo para insertar un mapa">
            <code>{`<iframe src="${SITE_URL}/embed/mapa/desempleo"
  title="Tasa de desempleo por departamento, mapa de realidad.uy"
  width="100%" height="660" loading="lazy"
  style="border:1px solid #e0e5e9;max-width:100%"></iframe>`}</code>
          </pre>
          <p>
            Rutas disponibles: <code>/embed/mapa/&lt;indicador&gt;</code>, <code>/embed/ranking/&lt;indicador&gt;</code>{" "}
            y <code>/embed/mapa/gobierno</code>, donde <code>&lt;indicador&gt;</code> es el de la dirección de su página
            (por ejemplo, <code>desempleo</code>). La pieza lleva la fuente y el período adentro y se actualiza sola
            cuando se actualiza el dato.
          </p>
        </div>
      </section>

      <section className="ancho sec" aria-labelledby="uso">
        <div className="prosa">
          <h2 id="uso">Formato y uso</h2>
          <p>
            Los archivos son CSV en <strong>UTF-8 con BOM</strong>, separados por <strong>coma</strong> y con{" "}
            <strong>punto decimal</strong>: se abren directo en Excel, en Google Sheets y en pandas o R sin
            conversiones.
          </p>
          <p>
            Cada dato sigue bajo la licencia del organismo que lo produjo (la columna <code>fuente</code> de cada fila):{" "}
            {SITE_HOST} no puede cambiarla. La mayoría viene del Catálogo Nacional de Datos Abiertos, cuya licencia
            permite reusar y republicar, incluso con fines comerciales, citando la fuente; las series del Banco Mundial
            son CC BY 4.0. Para otras fuentes, revisá los términos del organismo antes de un uso comercial.
          </p>
          <p>
            Lo que agrega {SITE_HOST} (tasas, agregaciones y estos CSV) está bajo{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/deed.es" target="_blank" rel="noopener noreferrer">
              CC BY 4.0
            </a>
            : podés reusarlo citando a {SITE_HOST} y a la fuente original. El detalle está en{" "}
            <a
              href="https://github.com/mqtissj/realidaduy/blob/main/LICENSE-DATOS.md"
              target="_blank"
              rel="noopener noreferrer"
            >
              LICENSE-DATOS.md
            </a>
            .
          </p>
          <p>
            Las direcciones son permanentes: <code>/datos/&lt;archivo&gt;.csv</code> va a seguir sirviendo el mismo
            conjunto, actualizado. Si necesitás un corte que no está acá, está todo en{" "}
            <a href="/datos/realidad-uy-observaciones.csv" download>
              el archivo completo
            </a>
            .
          </p>
          <p>
            La metodología de cada indicador está en <Link href="/fuentes">Fuentes y metodología</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
