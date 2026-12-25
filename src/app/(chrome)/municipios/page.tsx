import type { Metadata } from "next";
import Link from "next/link";
import BarRows from "@/components/charts/BarRows";
import ChartHeading from "@/components/charts/ChartHeading";
import MunicipalitiesTable from "@/components/elections/MunicipalitiesTable";
import CatalogCredit from "@/components/ui/CatalogCredit";
import { CONJUNTO_ELECCIONES_2025 } from "@/data/catalogo";
import { getGovernment, getParty } from "@/data/elections";
import { municipalitiesOf, municipalTerritories } from "@/data/territories";
import { places } from "@/lib/data/charts";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "Municipios de Uruguay",
  description:
    "Los 136 municipios de Uruguay: qué lema ganó la alcaldía en cada uno en las elecciones de mayo de 2025, departamento por departamento, con datos oficiales de la Corte Electoral.",
};

const total = municipalTerritories.length;

/** Cuántas alcaldías ganó cada lema, del que ganó más al que ganó menos. */
function balance() {
  const count = new Map<string, number>();
  for (const m of municipalTerritories) {
    const w = getGovernment(m.id);
    if (w) count.set(w.partyId, (count.get(w.partyId) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ party: getParty(id)!, count: n }));
}

export default function MunicipiosPaisPage() {
  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <h1 id="titulo">Los {total} municipios de Uruguay</h1>
        <p className="intro">
          El municipio es el tercer nivel de gobierno, con alcalde o alcaldesa y concejo electos cada cinco años. Acá
          está qué lema ganó cada alcaldía el 11 de mayo de 2025, calculado desde el desglose oficial por circuito de
          la Corte Electoral. No todo el territorio del país está municipalizado.
        </p>
      </section>

      <section className="ancho sec junto" aria-labelledby="balance" data-share-card>
        <ChartHeading id="balance" title="Cuántas alcaldías ganó cada lema" />
        <BarRows
          className="lista [--cola:110px]"
          label="Alcaldías que ganó cada lema"
          rows={balance().map(({ party, count }) => ({
            name: party.name,
            value: count,
            text: `${count} (${formatNumber((count / total) * 100, 1)}%)`,
            color: party.color,
          }))}
        />
        <p className="fuente">
          Porcentaje sobre las {total} alcaldías. Corte Electoral, elecciones municipales de mayo de 2025
        </p>
      </section>

      <section className="ancho sec" aria-labelledby="por-departamento">
        <h2 id="por-departamento">Departamento por departamento</h2>
        <nav aria-label="Ir a un departamento" className="fichas">
          {places.map((d) => (
            <a key={d.id} href={`#${d.slug}`}>
              {d.name}
            </a>
          ))}
        </nav>
        {places.map((d) => (
          <DepartmentBlock key={d.id} department={d} />
        ))}
        <div className="prosa mt-10">
          <p>
            Población: Censo 2023 (INE; interior elaborado por el Observatorio Territorio Uruguay de OPP; Montevideo
            por cartografía censal). Los municipios creados en la expansión de 2025 todavía no tienen población censal
            agregada publicada.
          </p>
          <p>
            Resultados: Corte Electoral, <CatalogCredit sourceUrl={CONJUNTO_ELECCIONES_2025} />. Nombres de alcaldes y
            alcaldesas según las actas de proclamación de las Juntas Electorales Departamentales.
          </p>
          <p>
            Para el mapa de la capital, mirá <Link href="/montevideo/municipios">Montevideo por municipios</Link>.
          </p>
        </div>
      </section>
    </>
  );
}

function DepartmentBlock({ department: d }: { department: { id: string; slug: string; name: string } }) {
  const count = municipalitiesOf(d.id).length;
  if (count === 0) return null;
  return (
    <section id={d.slug} aria-labelledby={`h-${d.slug}`} className="mt-12">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 id={`h-${d.slug}`} className="h-ch">
          {d.name}, {count === 1 ? "un municipio" : `${count} municipios`}
        </h3>
        <p className="fuente">
          <Link href={`/departamentos/${d.slug}`}>Ver {d.name}</Link>
        </p>
      </div>
      <MunicipalitiesTable department={d} />
    </section>
  );
}
