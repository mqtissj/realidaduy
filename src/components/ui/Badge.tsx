import { Swatch } from "@/components/map/MapLegend";
import type { DataStatus } from "@/lib/types";

const STATUS_LABEL: Record<DataStatus, string> = {
  OFFICIAL: "Dato oficial",
  CALCULATED: "Calculado",
  ESTIMATED: "Estimado",
  SECONDARY: "Fuente secundaria",
  UNAVAILABLE: "Sin datos",
};

export function StatusBadge({ status }: { status: DataStatus }) {
  return (
    <span className="ml-1 inline-block whitespace-nowrap border border-line bg-surface px-1.5 text-[0.82rem] text-ink-soft">
      {STATUS_LABEL[status]}
    </span>
  );
}

/** Un partido: su color y su nombre, siempre juntos. */
export function PartyBadge({ color, name }: { color: string; name: string }) {
  return (
    <span className="lema">
      <Swatch color={color} />
      {name}
    </span>
  );
}
