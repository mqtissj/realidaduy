import { getElectionResults, getParty } from "@/data/elections";
import type { ElectionResult, Party } from "@/lib/types";

/** Partidos que juntaron al menos medio punto: los demás no se llegan a ver en una barra. */
const VISIBLE = 0.5;

/** Los votos de una elección en un territorio, para una barra partida, del lema más votado al menos. */
export function voteParts(electionId: string, territoryId: string): { party: Party; votes: number; share: number }[] {
  const rows = getElectionResults(electionId, territoryId)
    .map((r) => ({ party: getParty(r.partyId)!, votes: r.votes ?? 0 }))
    .sort((a, b) => b.votes - a.votes);
  const total = rows.reduce((s, r) => s + r.votes, 0);
  return rows.map((r) => ({ ...r, share: (r.votes / total) * 100 }));
}

/**
 * La primera vuelta de 2024 en un departamento. Se publica sobre los votos emitidos,
 * así que la barra lleva también los que quedaron en blanco o anulados.
 */
export function firstRoundParts(territoryId: string): { name: string; color?: string; share: number }[] {
  const rows = getElectionResults("nacional-2024", territoryId)
    .map((r) => ({ party: getParty(r.partyId)!, share: r.pct ?? 0 }))
    .sort((a, b) => b.share - a.share)
    .map(({ party, share }) => ({ name: party.name, color: party.color, share }));
  return [...rows, { name: "En blanco y anulados", share: 100 - rows.reduce((s, r) => s + r.share, 0) }];
}

export const visibleParts = <T extends { share: number }>(parts: T[]): T[] => parts.filter((p) => p.share >= VISIBLE);

/** Quién ganó en cada territorio. */
export function winnersOf<T extends { id: string }>(
  electionId: string,
  territories: T[]
): { territory: T; result: ElectionResult; party: Party }[] {
  const results = getElectionResults(electionId);
  return territories.flatMap((territory) => {
    const result = results.find((r) => r.territoryId === territory.id && r.winner);
    return result ? [{ territory, result, party: getParty(result.partyId)! }] : [];
  });
}

/** En cuántos ganó cada partido, del que ganó más al que ganó menos. */
export function winsByParty(winners: { party: Party }[]): { party: Party; count: number }[] {
  const count = new Map<Party, number>();
  for (const { party } of winners) count.set(party, (count.get(party) ?? 0) + 1);
  return [...count].map(([party, n]) => ({ party, count: n })).sort((a, b) => b.count - a.count);
}
