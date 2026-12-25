import type { Metadata } from "next";
import Link from "next/link";
import BarRows from "@/components/charts/BarRows";
import ChartHeading from "@/components/charts/ChartHeading";
import SplitBar from "@/components/charts/SplitBar";
import EmbedButton from "@/components/embed/EmbedButton";
import PastElection from "@/components/elections/PastElection";
import ResultMap from "@/components/elections/ResultMap";
import RunoffVotes, { runoffGap, runoffTurnout } from "@/components/elections/RunoffVotes";
import WinnersTable from "@/components/elections/WinnersTable";
import { visibleParts, voteParts, winnersOf, winsByParty } from "@/components/elections/results";
import { PartyBadge } from "@/components/ui/Badge";
import CatalogCredit from "@/components/ui/CatalogCredit";
import DataTable from "@/components/ui/DataTable";
import Fold from "@/components/ui/Fold";
import { CONJUNTO_BALOTAJE_2024, CONJUNTO_ELECCIONES_2024, CONJUNTO_ELECCIONES_2025 } from "@/data/catalogo";
import { balotaje2024Totales } from "@/data/elecciones-generadas";
import { historicElections } from "@/data/elecciones-historicas";
import { getElection, getElectionResults, getParty, parties, turnout } from "@/data/elections";
import { montevideoMunicipalities } from "@/data/territories";
import { places } from "@/lib/data/charts";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: "¿Cómo votó Uruguay?",
  description:
    "Resultados electorales de Uruguay: elección nacional 2024 por departamento, balotaje, departamentales y municipales 2025, e historia electoral desde 1984.",
};

const turnoutOf = (id: string) => `Votó el ${formatNumber(turnout.find((t) => t.electionId === id)!.pct, 1)}% de los habilitados.`;

export default function EleccionesPage() {
  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <h1 id="titulo">¿Cómo votó Uruguay?</h1>
        <p className="intro">
          Resultados oficiales, sin interpretación. Los colores son los de cada partido y no dicen nada más.
        </p>
      </section>
      <FirstRound />
      <Runoff />
      <Departmental />
      <Intendencias />
      <Municipal />
      <section className="ancho sec" aria-labelledby="historico">
        <h2 id="historico">Las elecciones desde 1984</h2>
        <p className="intro">
          Todas las nacionales desde el retorno a la democracia. Los porcentajes son sobre votos emitidos, como en 2024:
          no suman 100 porque faltan los votos en blanco y anulados. Tocá un año para ver el detalle.
        </p>
        <div className="mt-6">
          {historicElections.map((e) => (
            <PastElection key={e.year} election={e} />
          ))}
        </div>
      </section>
    </>
  );
}

function FirstRound() {
  const country = getElectionResults("nacional-2024", "UY")
    .map((r) => ({ party: getParty(r.partyId)!, pct: r.pct ?? 0, votes: r.votes }))
    .sort((a, b) => b.pct - a.pct);
  const rest = 100 - country.reduce((s, r) => s + r.pct, 0);
  const winners = winnersOf("nacional-2024", places);
  const title = "Octubre de 2024: la primera vuelta";
  return (
    <section className="ancho sec junto" aria-labelledby="nacional-2024" data-share-card>
      <ChartHeading id="nacional-2024" title={title} exportName="eleccion-nacional-2024" />
      <div className="voto">
        <div>
          <BarRows
            className="lista"
            label="Votos de todo el país"
            rows={[
              ...country.map(({ party, pct }) => ({
                name: party.name,
                value: pct,
                text: `${formatNumber(pct, 1)}%`,
                color: party.color,
              })),
              { name: "Otros, en blanco y anulados", value: rest, text: `${formatNumber(rest, 1)}%`, tone: "resto" },
            ]}
          />
          <p className="fuente">
            Todo el país, sobre el total de votos emitidos. {turnoutOf("nacional-2024")}{" "}
            <a href={getElection("nacional-2024")!.sourceUrl} target="_blank" rel="noopener noreferrer">
              Corte Electoral
            </a>
            ; por departamento, <CatalogCredit sourceUrl={CONJUNTO_ELECCIONES_2024} />.
          </p>
          <Fold summary="Ver los votos de cada partido">
            <DataTable
              showCaption
              caption="Primera vuelta de 2024, todo el país. Porcentaje sobre votos emitidos."
              head={["Partido", "Votos", "%"]}
              rows={[
                ...country.map(({ party, pct, votes }) => ({
                  key: party.id,
                  cells: [party.name, votes === null ? "sin dato" : formatNumber(votes), formatNumber(pct, 2)],
                })),
                { key: "resto", cells: ["Otros, en blanco y anulados", "", formatNumber(rest, 2)] },
              ]}
            />
          </Fold>
          <Fold summary="Ver los datos del mapa en una tabla">
            <WinnersTable
              winners={winners}
              caption="Primera vuelta de 2024, sobre los votos emitidos en cada departamento."
              noun="Departamento"
              partyHead="Más votado"
              profileBase="/departamentos"
            />
          </Fold>
        </div>
        <ResultMap
          winners={winners}
          title="Partido más votado en la primera vuelta de 2024, por departamento"
          legend="Partido más votado"
          detail={(r) => `: ${formatNumber(r.pct ?? 0, 1)}% de los votos emitidos`}
        />
      </div>
    </section>
  );
}

function Runoff() {
  const { emitidos, validos } = balotaje2024Totales;
  const [first, second] = getElectionResults("balotaje-2024", "UY").sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
  const both = (total: number) =>
    [first, second].map((r) => `${formatNumber(((r.votes ?? 0) / total) * 100, 2)}%`).join(" y ");
  return (
    <section className="ancho sec" aria-labelledby="balotaje" data-share-card>
      <ChartHeading
        id="balotaje"
        title={`Noviembre: el balotaje se definió por ${runoffGap} votos`}
        exportTitle={`El balotaje de 2024 se definió por ${runoffGap} votos`}
        exportName="balotaje-2024"
      />
      <RunoffVotes />
      <p className="lectura">{runoffTurnout}</p>
      <p className="fuente">
        Sobre los votos a las dos fórmulas es {both(validos)}; sobre todos los emitidos, {both(emitidos)}. Corte
        Electoral, escrutinio definitivo, <CatalogCredit sourceUrl={CONJUNTO_BALOTAJE_2024} />.
      </p>
    </section>
  );
}

function Departmental() {
  const winners = winnersOf("departamental-2025", places);
  return (
    <section className="ancho sec" aria-labelledby="departamentales-2025" data-share-card>
      <ChartHeading
        id="departamentales-2025"
        title="Mayo de 2025: quién ganó cada intendencia"
        exportName="departamentales-2025"
        actions={
          <EmbedButton
            small
            title="Partido de gobierno departamental"
            options={[{ label: "Mapa", path: "/embed/mapa/gobierno", height: 660 }]}
          />
        }
      />
      <div className="voto">
        <div>
          <BarRows
            className="lista"
            label="Intendencias que ganó cada lema"
            rows={winsByParty(winners).map(({ party, count }) => ({
              name: party.name,
              value: count,
              text: String(count),
              color: party.color,
            }))}
          />
          <p className="fuente">
            Intendencias que ganó cada lema el 11 de mayo de 2025. {turnoutOf("departamental-2025")} Corte Electoral,{" "}
            <CatalogCredit sourceUrl={CONJUNTO_ELECCIONES_2025} />.
          </p>
          <Fold summary="Ver los 19 intendentes en una tabla">
            <WinnersTable
              winners={winners}
              caption="Intendentes electos en 2025. Porcentaje del lema sobre los votos válidos."
              noun="Departamento"
              electedHead="Intendente"
              partyHead="Lema"
              profileBase="/departamentos"
            />
          </Fold>
        </div>
        <ResultMap
          winners={winners}
          title="Lema ganador de la elección departamental de 2025 en cada departamento"
          legend="Lema ganador"
          detail={(r) => `, ${r.electedName} (${formatNumber(r.pct ?? 0, 1)}% de los válidos)`}
        />
      </div>
    </section>
  );
}

function Intendencias() {
  const rows = winnersOf("departamental-2025", places).map((w) => ({
    ...w,
    parts: voteParts("departamental-2025", w.territory.id),
  }));
  const shown = new Set(rows.flatMap((r) => visibleParts(r.parts).map((p) => p.party.id)));
  const title = "Las 19 intendencias, voto por voto";
  return (
    <section className="ancho sec" aria-labelledby="intendencias" data-share-card>
      <ChartHeading id="intendencias" title={title} />
      <ul className="lemas suelta">
        {parties
          .filter((p) => shown.has(p.id))
          .map((p) => (
            <li key={p.id}>
              <PartyBadge color={p.color} name={p.name} />
            </li>
          ))}
      </ul>
      <ul className="intend">
        {rows.map(({ territory, result, party, parts }) => (
          <li key={territory.id}>
            <Link href={`/departamentos/${territory.slug}`}>
              <b>{territory.name}</b>
              <span>
                {result.electedName}, {party.shortName}
              </span>
            </Link>
            <SplitBar
              decimals={1}
              label={territory.name}
              parts={parts.map((p) => ({ name: p.party.name, value: p.votes, color: p.party.color }))}
            />
          </li>
        ))}
      </ul>
      <p className="fuente">Porcentaje de los votos a lemas. Corte Electoral, mayo de 2025</p>
    </section>
  );
}

function Municipal() {
  const winners = winnersOf("municipal-2025", montevideoMunicipalities);
  return (
    <section className="ancho sec" aria-labelledby="municipales-2025" data-share-card>
      <ChartHeading
        id="municipales-2025"
        title="Mayo de 2025: los 8 municipios de Montevideo"
        exportName="municipales-montevideo-2025"
      />
      <div className="voto">
        <div>
          <BarRows
            className="lista"
            label="Alcaldías de Montevideo que ganó cada lema"
            rows={winsByParty(winners).map(({ party, count }) => ({
              name: party.name,
              value: count,
              text: String(count),
              color: party.color,
            }))}
          />
          <p className="lectura">
            En el Municipio F la definición llegó con los votos observados: 19.590 del Frente Amplio contra 19.009 de la
            Coalición Republicana, 581 de diferencia.
          </p>
          <p className="fuente">
            Alcaldías que ganó cada lema el 11 de mayo de 2025. Corte Electoral,{" "}
            <CatalogCredit sourceUrl={CONJUNTO_ELECCIONES_2025} />.
          </p>
          <p data-no-export>
            <Link className="btn hueco" href="/municipios">
              Ver los 136 municipios del país
            </Link>
          </p>
          <Fold summary="Ver los 8 en una tabla">
            <WinnersTable
              winners={winners}
              caption="Alcaldes y alcaldesas electos en 2025. Porcentaje del lema sobre los votos válidos."
              noun="Municipio"
              electedHead="Alcalde o alcaldesa"
              partyHead="Lema"
            />
          </Fold>
        </div>
        <ResultMap
          winners={winners}
          layer="municipios-montevideo"
          title="Lema ganador de la elección municipal de 2025 en cada municipio de Montevideo"
          legend="Lema ganador"
          detail={(r) => `, ${r.electedName} (${formatNumber(r.pct ?? 0, 1)}% de los válidos)`}
        />
      </div>
    </section>
  );
}
