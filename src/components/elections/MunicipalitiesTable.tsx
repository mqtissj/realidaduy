import { PartyBadge } from "@/components/ui/Badge";
import DataTable from "@/components/ui/DataTable";
import { getGovernment, getParty } from "@/data/elections";
import { municipalitiesOf } from "@/data/territories";
import { getLatest } from "@/lib/data";
import { formatNumber } from "@/lib/format";

/** Los municipios de un departamento: cuánta gente, quién gobierna y con qué porcentaje ganó. */
export default function MunicipalitiesTable({ department: d }: { department: { id: string; name: string } }) {
  return (
    <DataTable
      caption={`Municipios de ${d.name}: lema ganador y porcentaje en 2025, alcalde o alcaldesa y población`}
      head={["Municipio", "Lema ganador", "% de los válidos", "Alcalde o alcaldesa", "Población (2023)"]}
      textColumns={[1, 3]}
      rows={municipalitiesOf(d.id).map((m) => {
        const winner = getGovernment(m.id);
        const party = winner && getParty(winner.partyId);
        const population = getLatest("poblacion", m.id)?.obs.value;
        return {
          key: m.id,
          cells: [
            m.name,
            party ? <PartyBadge key="p" color={party.color} name={party.shortName} /> : "sin dato",
            winner?.pct != null ? `${formatNumber(winner.pct, 1)}%` : "sin dato",
            // En un renglón: en el celular la tabla se desliza y la fila queda baja.
            <span key="a" className="whitespace-nowrap">
              {winner?.electedName ?? "sin dato"}
            </span>,
            population ? formatNumber(population) : "sin dato",
          ],
        };
      })}
    />
  );
}
