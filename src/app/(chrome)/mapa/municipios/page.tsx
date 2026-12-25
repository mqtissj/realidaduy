import type { Metadata } from "next";
import MapExplorer from "@/components/map/MapExplorer";
import MapLevels from "@/components/map/MapLevels";
import MapSources from "@/components/map/MapSources";
import CatalogCredit from "@/components/ui/CatalogCredit";
import { CONJUNTO_ELECCIONES_2025 } from "@/data/catalogo";
import { LIMITES_MUNICIPIOS_URL } from "@/data/limites";
import { municipalTerritories } from "@/data/territories";
import { territoryCards, territoryMetrics } from "@/lib/data/charts";
import { mapFrame } from "@/lib/geo";

export const metadata: Metadata = {
  title: "Mapa de los 136 municipios",
  description:
    "Mapa interactivo de los 136 municipios de Uruguay: población, indicadores censales y partido de gobierno de cada municipio, con límites oficiales de DINOT/MVOT.",
};

export default function MapaMunicipiosPage() {
  const metrics = territoryMetrics(municipalTerritories);
  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <h1 id="titulo">Explorá Uruguay</h1>
        <p className="intro">
          Los 136 municipios del país. Elegí qué mostrar con los botones y tocá un municipio para ver su resumen.
        </p>
        <MapLevels current="/mapa/municipios" />
        <MapExplorer
          territories={territoryCards(municipalTerritories)}
          metrics={metrics}
          frame={mapFrame("municipios")}
          backdrop={mapFrame("departamentos")}
          mapTitle="Mapa de los 136 municipios de Uruguay"
          showCodes={false}
        />
      </section>
      <MapSources
        metrics={metrics}
        noun="municipios"
        government={
          <>
            resultados de las elecciones municipales 2025 del{" "}
            <CatalogCredit sourceUrl={CONJUNTO_ELECCIONES_2025} />. Nombres de alcaldes y alcaldesas según las actas de
            proclamación de las Juntas Electorales Departamentales.
          </>
        }
        limits={
          <>
            <a href={LIMITES_MUNICIPIOS_URL} target="_blank" rel="noopener noreferrer">
              capa oficial “Municipios” de DINOT (Ministerio de Vivienda y Ordenamiento Territorial)
            </a>{" "}
            (descarga directa en GeoJSON), publicada por el Ministerio de Ambiente y construida desde las Series
            Electorales 2025 (IDEuy y Corte Electoral, Circular Nº 12208). Geometría simplificada para la web.
          </>
        }
      >
        <p className="lectura">
          Las zonas en blanco dentro de cada departamento no integran ningún municipio: es la situación real de parte
          del territorio rural, no un dato faltante.
        </p>
      </MapSources>
    </>
  );
}
