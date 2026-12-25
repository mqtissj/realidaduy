import type { Metadata } from "next";
import MapExplorer from "@/components/map/MapExplorer";
import MapLevels from "@/components/map/MapLevels";
import MapSources from "@/components/map/MapSources";
import CatalogCredit from "@/components/ui/CatalogCredit";
import { CONJUNTO_ELECCIONES_2025, LICENCIA_DAG } from "@/data/catalogo";
import { LIMITES_DEPARTAMENTOS_URL } from "@/data/limites";
import { departments } from "@/data/territories";
import { territoryCards, territoryMetrics } from "@/lib/data/charts";
import { mapFrame } from "@/lib/geo";

export const metadata: Metadata = {
  title: "Explorá Uruguay en el mapa",
  description:
    "Mapa interactivo de los 19 departamentos de Uruguay: población, trabajo, pobreza, seguridad, educación y partido de gobierno de cada uno, con su fuente.",
};

export default function MapaPage() {
  const metrics = territoryMetrics(departments);
  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <h1 id="titulo">Explorá Uruguay</h1>
        <p className="intro">
          Elegí qué mostrar con los botones de arriba del mapa y tocá un departamento para ver su resumen completo.
        </p>
        <MapLevels current="/mapa" />
        <MapExplorer
          territories={territoryCards(departments)}
          metrics={metrics}
          frame={mapFrame("departamentos")}
          profileBase="/departamentos"
          mapTitle="Mapa de los 19 departamentos de Uruguay"
        />
      </section>
      <MapSources
        metrics={metrics}
        noun="departamentos"
        government={
          <>
            resultados de las elecciones departamentales 2025 del{" "}
            <CatalogCredit sourceUrl={CONJUNTO_ELECCIONES_2025} />.
          </>
        }
        limits={
          <>
            <a href={LIMITES_DEPARTAMENTOS_URL} target="_blank" rel="noopener noreferrer">
              archivo de límites departamentales de IDE Uruguay / Servicio Geográfico Militar
            </a>
            , que se publicó en el Catálogo Nacional bajo la{" "}
            <a href={LICENCIA_DAG.url} target="_blank" rel="noopener noreferrer">
              {LICENCIA_DAG.name}
            </a>
            . El conjunto ya no aparece en el listado del catálogo, pero el archivo sigue publicado. Geometría
            simplificada para la web.
          </>
        }
      />
    </>
  );
}
