import type { Metadata } from "next";
import Link from "next/link";
import MapExplorer from "@/components/map/MapExplorer";
import { PartyBadge } from "@/components/ui/Badge";
import DataTable from "@/components/ui/DataTable";
import Fold from "@/components/ui/Fold";
import { montevideoMunicipalities } from "@/data/territories";
import { territoryCards, territoryMetrics } from "@/lib/data/charts";
import { formatNumber } from "@/lib/format";
import { mapFrame } from "@/lib/geo";

export const metadata: Metadata = {
  title: "Montevideo por municipios",
  description:
    "Los 8 municipios de Montevideo (A, B, C, CH, D, E, F y G): alcaldes electos en 2025, partido de gobierno y población del Censo 2023.",
};

export default function MunicipiosPage() {
  const municipalities = territoryCards(montevideoMunicipalities);
  const metrics = territoryMetrics(montevideoMunicipalities);
  const population = metrics.find((m) => m.slug === "poblacion")?.values ?? {};
  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <nav className="miga" aria-label="Estás en">
          <Link href="/departamentos/montevideo">Montevideo</Link>
        </nav>
        <h1 id="titulo">Montevideo por municipios</h1>
        <p className="intro">
          La capital se divide en 8 municipios: A, B, C, CH, D, E, F y G. Tocá uno en el mapa para ver su gobierno y su
          población.
        </p>
        <MapExplorer
          territories={municipalities}
          metrics={metrics}
          frame={mapFrame("municipios-montevideo")}
          mapTitle="Mapa de los 8 municipios de Montevideo"
          defaultMode="gobierno"
        />
      </section>

      <section className="ancho sec" aria-labelledby="lista-municipios">
        <h2 id="lista-municipios" className="mb-6">
          Los 8 municipios
        </h2>
        <DataTable
          caption="Los 8 municipios de Montevideo: población, alcalde o alcaldesa y partido"
          head={["Municipio", "Población (2023)", "Alcalde o alcaldesa", "Partido"]}
          textColumns={[2, 3]}
          rows={municipalities.map((m) => ({
            key: m.id,
            cells: [
              m.name,
              population[m.id] === undefined ? "sin dato" : formatNumber(population[m.id]),
              m.government?.elected ?? "sin dato",
              m.government ? (
                <PartyBadge key="p" color={m.government.color} name={m.government.partyShort} />
              ) : (
                "sin dato"
              ),
            ],
          }))}
        />
        <p className="botones">
          <Link className="btn" href="/comparar?nivel=municipio">
            Comparar municipios
          </Link>
        </p>
        <Fold summary="De dónde salen estos datos">
          <div className="prosa mt-2">
            <p>
              <strong>Límites y población:</strong> derivados de la cartografía censal oficial del INE (Censo 2023,
              capa de Centros Comunales Zonales de Montevideo), agrupando los 18 CCZ según la correspondencia oficial
              de la Intendencia (Municipio A = CCZ 14, 17 y 18; B = 1 y 2; C = 3, 15 y 16; CH = 4 y 5; D = 10 y 11; E =
              6, 7 y 8; F = 9; G = 12 y 13). La población municipal es la suma de los CCZ y cubre a las personas en
              viviendas particulares (difiere 0,23% del total departamental).
            </p>
            <p>
              <strong>Alcaldes y partidos:</strong> elecciones municipales del 11 de mayo de 2025; pendiente de
              validación final contra los archivos de la Corte Electoral.
            </p>
            <p>
              El shapefile oficial de límites municipales de la Intendencia de Montevideo estaba dañado en el servidor
              al momento de la ingesta (25/08/2026); se documentó el problema y se usará cuando esté reparado.
            </p>
          </div>
        </Fold>
      </section>
    </>
  );
}
