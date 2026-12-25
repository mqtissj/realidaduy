"use client";

import ChoroplethMap, { type MapEntry } from "@/components/map/ChoroplethMap";
import { CategoricalLegend, SequentialLegend } from "@/components/map/MapLegend";
import { legendFormat } from "@/lib/format";
import type { MapFrame } from "@/lib/shapes";

export type EmbedLegend =
  | { kind: "sequential"; breaks: number[]; unit: string; decimals: number; title: string }
  | { kind: "categorical"; items: { color: string; label: string }[]; title: string };

/**
 * Mapa de una pieza insertable: sin selector de modo ni panel lateral (el medio
 * eligió qué mostrar), pero con cartel y navegación por teclado intactos.
 */
export default function EmbedMap({
  entries,
  mapTitle,
  frame,
  legend,
}: {
  entries: Record<string, MapEntry>;
  mapTitle: string;
  frame: MapFrame;
  legend: EmbedLegend;
}) {
  return (
    <>
      {/* El mapa es casi cuadrado y crece con el ancho: se le pone techo para
          que la pieza entera entre en los 660 px del iframe, también en los que
          ya están pegados en otros sitios. */}
      <div className="mx-auto w-full max-w-[min(23rem,80vw)]">
        <ChoroplethMap frame={frame} entries={entries} title={mapTitle} showCodes={false} />
      </div>
      {legend.kind === "sequential" ? (
        <SequentialLegend
          breaks={legend.breaks}
          format={legendFormat(legend.unit, legend.decimals)}
          title={legend.title}
        />
      ) : (
        <CategoricalLegend items={legend.items} title={legend.title} />
      )}
    </>
  );
}
