import { visibleParts } from "@/components/elections/results";
import SplitBar from "@/components/charts/SplitBar";
import { Swatch } from "@/components/map/MapLegend";
import { formatFree } from "@/lib/format";

/** Sin color de partido: los votos en blanco y los anulados. */
const BLANK = "#d5dbe0";

/** Los votos de una elección en una barra partida, con el nombre y el porcentaje de cada partido abajo. */
export default function VoteBar({
  label,
  parts,
}: {
  label: string;
  parts: { name: string; color?: string; share: number }[];
}) {
  return (
    <>
      <SplitBar
        label={label}
        decimals={1}
        minShare={12}
        parts={parts.map((p) => ({ name: p.name, value: p.share, color: p.color ?? BLANK }))}
      />
      <ul className="lemas">
        {visibleParts(parts).map((p) => (
          <li key={p.name}>
            <Swatch color={p.color ?? BLANK} />
            {p.name} <b>{formatFree(p.share, 1)}%</b>
          </li>
        ))}
      </ul>
    </>
  );
}
