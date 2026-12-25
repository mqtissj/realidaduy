import Link from "next/link";
import type { winnersOf } from "@/components/elections/results";
import { PartyBadge } from "@/components/ui/Badge";
import DataTable from "@/components/ui/DataTable";
import { formatNumber } from "@/lib/format";

/** Quién ganó en cada territorio y con qué porcentaje. */
export default function WinnersTable({
  winners,
  caption,
  noun,
  partyHead,
  electedHead,
  profileBase,
}: {
  winners: ReturnType<typeof winnersOf<{ id: string; name: string; slug: string }>>;
  caption: string;
  noun: string;
  partyHead: string;
  /** Si va, agrega la columna con el nombre de quien ganó. */
  electedHead?: string;
  profileBase?: string;
}) {
  return (
    <DataTable
      showCaption
      caption={caption}
      head={[noun, ...(electedHead ? [electedHead] : []), partyHead, "%"]}
      textColumns={electedHead ? [1, 2] : [1]}
      rows={winners.map(({ territory: t, result, party }) => ({
        key: t.id,
        cells: [
          profileBase ? (
            <Link key="n" href={`${profileBase}/${t.slug}`}>
              {t.name}
            </Link>
          ) : (
            t.name
          ),
          ...(electedHead ? [result.electedName ?? "sin dato"] : []),
          <PartyBadge key="p" color={party.color} name={party.name} />,
          result.pct === null ? "sin dato" : formatNumber(result.pct, 1),
        ],
      }))}
    />
  );
}
