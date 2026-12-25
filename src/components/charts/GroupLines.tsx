"use client";

import { useState, type CSSProperties, type PointerEvent } from "react";
import { Canvas, drawLines, type GroupLine } from "@/components/charts/Plots";
import { useBoxSize } from "@/components/charts/use-box-size";
import { evenAmount, looseAmount, shortPeriod, type Metric } from "@/lib/frases";
import { clamp, r1 } from "@/lib/grafico";

const HEIGHT = 260;

/**
 * Cómo viene cada grupo, contra el total. La leyenda nombra cada línea y lleva su
 * número: el del último período o, al pasar por el gráfico, el de ese momento. Es
 * decorativo para un lector de pantalla: los mismos datos están en la tabla de abajo.
 */
export default function GroupLines({
  metric,
  periods,
  lines,
}: {
  metric: Metric;
  periods: string[];
  lines: (GroupLine & { label: string })[];
}) {
  const { box, w, h } = useBoxSize(560, HEIGHT);
  const last = periods.length - 1;
  const [at, setAt] = useState<number | null>(null);
  const k = at ?? last;
  const { body, X, Y } = drawLines({ w, h, periods, lines, write: (v) => looseAmount(metric, v) });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setAt(clamp(Math.round(((x - X(0)) / (X(last) - X(0))) * last), 0, last));
  };
  return (
    <div aria-hidden="true">
      <p className="grupo-l">
        <b>{shortPeriod(periods[k])}</b>
        {lines.map((l) => (
          <span key={l.key}>
            <svg width="22" height="8">
              <path
                d="M1 4H21"
                className="g-linea"
                style={{ stroke: l.color }}
                strokeDasharray={l.dashed ? "4 4" : undefined}
              />
            </svg>
            {l.label} <b>{evenAmount(metric, l.values[k])}</b>
          </span>
        ))}
      </p>
      <div
        ref={box}
        className="dib tiempo"
        style={{ "--alto": `${HEIGHT}px` } as CSSProperties}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={(e) => e.pointerType !== "touch" && setAt(null)}
      >
        <Canvas name="lineas" w={w} h={h}>
          {body}
          <g className="guia">{at === null ? null : <path d={`M${r1(X(k))} 6V${h - 24}`} />}</g>
          {lines.map((l) => (
            <circle key={l.key} cx={r1(X(k))} cy={r1(Y(l.values[k]))} r="4.5" fill={l.color} />
          ))}
        </Canvas>
      </div>
    </div>
  );
}
