import BarRows from "@/components/charts/BarRows";
import { balotaje2024Totales } from "@/data/elecciones-generadas";
import { getElectionResults, getParty } from "@/data/elections";
import { formatNumber } from "@/lib/format";

const { habilitados, emitidos, validos } = balotaje2024Totales;

const results = getElectionResults("balotaje-2024", "UY")
  .map((r) => ({ name: r.electedName ?? "", party: getParty(r.partyId)!, votes: r.votes ?? 0 }))
  .sort((a, b) => b.votes - a.votes);

/** "93.296": por cuántos votos se definió. */
export const runoffGap = formatNumber(results[0].votes - results[1].votes);

export const runoffTurnout = `De ${formatNumber(habilitados)} habilitados votaron ${formatNumber(emitidos)}.`;

/** El balotaje en votos, con los que no votaron y los blancos y anulados a la misma escala. */
export default function RunoffVotes() {
  return (
    <BarRows
      className="votos"
      label="Votos del balotaje de noviembre de 2024"
      rows={[
        ...results.map((r) => ({
          name: r.name,
          detail: r.party.name,
          value: r.votes,
          text: formatNumber(r.votes),
          color: r.party.color,
        })),
        { name: "No votaron", value: habilitados - emitidos, text: formatNumber(habilitados - emitidos), tone: "resto" },
        {
          name: "En blanco y anulados",
          value: emitidos - validos,
          text: formatNumber(emitidos - validos),
          tone: "resto",
        },
      ]}
    />
  );
}
