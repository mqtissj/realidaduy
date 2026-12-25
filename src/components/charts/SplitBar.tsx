// UNA BARRA PARTIDA: cuánto se lleva cada parte de un total. El porcentaje va
// adentro cuando entra; los nombres y los colores, en la leyenda de al lado.

import { formatFree } from "@/lib/format";
import { needsLightInk } from "@/lib/grafico";

export interface SplitPart {
  name: string;
  value: number;
  color?: string;
  /** Un tono del sitio ("t5") en vez de un color de partido. */
  tone?: string;
  lightInk?: boolean;
}

const pct = (x: number) => `${Math.round(x * 100) / 100}%`;

export default function SplitBar({
  parts,
  label,
  named = false,
  decimals = 0,
  minShare = 9,
}: {
  parts: SplitPart[];
  /** Qué reparte la barra. El detalle de cada parte se agrega solo. */
  label?: string;
  /** Escribe el nombre de cada parte arriba. Es para dos: con más se pisarían. */
  named?: boolean;
  decimals?: number;
  /** Desde qué porcentaje entra el número adentro. */
  minShare?: number;
}) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const top = named ? 22 : 0;
  const detail = parts
    .map((p) => `${p.name}, ${formatFree(Math.round((p.value / total) * 1000) / 10)}%`)
    .join("; ");
  const starts = parts.map((_, k) => parts.slice(0, k).reduce((s, p) => s + (p.value / total) * 100, 0));
  return (
    <svg className="partes" height={top + 34} role="img" aria-label={label ? `${label}: ${detail}` : detail}>
      {parts.map((p, k) => {
        const share = (p.value / total) * 100;
        const x = pct(starts[k]);
        const last = k === parts.length - 1;
        const light = p.lightInk ?? (p.color ? needsLightInk(p.color) : false);
        return (
          <g key={p.name}>
            <rect
              {...(p.color ? { fill: p.color } : { className: p.tone })}
              x={x}
              y={top}
              width={pct(share)}
              height="34"
            />
            {share >= minShare ? (
              <text
                className={`pa-v${light ? " clara" : ""}${share < minShare * 1.8 ? " angosta" : ""}`}
                x={x}
                dx="9"
                y={top + 22.5}
              >
                {formatFree(share, decimals)}%
              </text>
            ) : null}
            {named ? (
              <text className="g-eje" x={last ? "100%" : x} y="14" textAnchor={last ? "end" : "start"}>
                {p.name}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
