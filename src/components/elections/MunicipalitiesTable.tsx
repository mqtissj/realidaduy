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
      caption={`Municipios de ${d.name}: población, alcalde o alcaldesa, lema ganador y porcentaje en 2025`}
      head={["Municipio", "Población (2023)", "Alcalde o alcaldesa", "Lema ganador", "% de los válidos"]}
      textColumns={[2, 3]}
      rows={municipalitiesOf(d.id).map((m) => {
        const winner = getGovernment(m.id);
        const party = winner && getParty(winner.partyId);
        const population = getLatest("poblacion", m.id)?.obs.value;
        return {
          key: m.id,
          cells: [
            m.name,
            population ? formatNumber(population) : "sin dato",
            winner?.electedName ?? "sin dato",
            party ? <PartyBadge key="p" color={party.color} name={party.shortName} /> : "sin dato",
            winner?.pct != null ? `${formatNumber(winner.pct, 1)}%` : "sin dato",
          ],
        };
      })}
    />
  );
}
