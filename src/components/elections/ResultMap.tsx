import { winsByParty, type winnersOf } from "@/components/elections/results";
import ChoroplethMap from "@/components/map/ChoroplethMap";
import { CategoricalLegend } from "@/components/map/MapLegend";
import { mapFrame } from "@/lib/geo";
import type { MapLayer } from "@/lib/shapes";
import type { ElectionResult } from "@/lib/types";

/** Quién ganó en cada territorio, pintado con el color del partido. */
export default function ResultMap({
  winners,
  layer = "departamentos",
  title,
  legend,
  detail,
}: {
  winners: ReturnType<typeof winnersOf<{ id: string; name: string }>>;
  layer?: MapLayer;
  title: string;
  legend: string;
  /** Lo que dice el cartel después del partido. */
  detail: (r: ElectionResult) => string;
}) {
  return (
    <div>
      <ChoroplethMap
        frame={mapFrame(layer)}
        entries={Object.fromEntries(
          winners.map(({ territory, result, party }) => [
            territory.id,
            { fill: party.color, label: territory.name, sublabel: `${party.name}${detail(result)}` },
          ])
        )}
        title={title}
      />
      <CategoricalLegend
        title={legend}
        items={winsByParty(winners).map(({ party }) => ({ color: party.color, label: party.name }))}
      />
    </div>
  );
}
