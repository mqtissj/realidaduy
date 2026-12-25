import BarRows from "@/components/charts/BarRows";
import ShareButton from "@/components/share/ShareButton";
import { PartyBadge } from "@/components/ui/Badge";
import type { HistoricElection } from "@/data/elecciones-historicas";
import { getParty } from "@/data/elections";
import { formatNumber } from "@/lib/format";

const partyColor = (id: string | null) => (getParty(id ?? "otros") ?? getParty("otros")!).color;
/** Algunos lemas históricos se escriben con raya ("EP–Frente Amplio"). */
const lema = (label: string) => label.replace(/–/g, "-");
const longDate = (iso: string) =>
  new Intl.DateTimeFormat("es-UY", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(iso)
  );

/** Una elección nacional anterior: cerrada dice quién ganó; abierta, los votos de cada partido. */
export default function PastElection({ election: e }: { election: HistoricElection }) {
  return (
    <details className="anterior" data-share-card>
      <summary>
        <b>{e.year}</b>
        <span>{e.president.name}</span>
        <PartyBadge color={partyColor(e.president.partyId)} name={lema(e.president.label)} />
      </summary>
      <div className="anterior-d">
        <div className="titulo-g">
          <div>
            <h3>Primera vuelta</h3>
            <p className="fuente">
              {longDate(e.date)}. Votó el {formatNumber(e.turnout, 1)}% de los habilitados.
            </p>
          </div>
          <ShareButton filename={`eleccion-nacional-${e.year}`} title={`Elección nacional ${e.year}`} />
        </div>
        <BarRows
          className="lista"
          label={`Primera vuelta de ${e.year}`}
          rows={e.firstRound.map((r) => ({
            name: lema(r.label),
            value: r.pct,
            text: `${formatNumber(r.pct, 1)}%`,
            color: partyColor(r.partyId),
          }))}
        />
        {e.runoff ? (
          <>
            <h3>Balotaje</h3>
            <p className="fuente">
              {longDate(e.runoff.date)}. Votó el {formatNumber(e.runoff.turnout, 1)}% de los habilitados.
            </p>
            <BarRows
              className="lista"
              label={`Balotaje de ${e.year}`}
              rows={e.runoff.candidates.map((c) => ({
                name: c.name,
                detail: lema(c.label),
                value: c.pct,
                text: `${formatNumber(c.pct, 1)}%`,
                color: partyColor(c.partyId),
              }))}
            />
            {e.runoff.note ? <p>{e.runoff.note}</p> : null}
          </>
        ) : null}
        <p className="fuente">
          {e.runoff ? "" : "No hubo balotaje. "}
          Porcentajes sobre los {formatNumber(e.emitted)} votos emitidos, de {formatNumber(e.enabled)} habilitados.{" "}
          <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer">
            {e.source === "corte" ? "Corte Electoral" : "Wikipedia"}
          </a>
          {e.source === "corte"
            ? ""
            : `, fuente secundaria: la Corte Electoral no tiene publicados los resultados de ${e.year}`}
          .
        </p>
      </div>
    </details>
  );
}
