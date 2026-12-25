"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Canvas, drawColumns, drawLine, drawSmallLine } from "@/components/charts/Plots";
import { amount, looseAmount, quarterPeriod, round2, shortPeriod, type Metric } from "@/lib/frases";
import { formatFree } from "@/lib/format";
import { clamp, r1, textWidth, type SeriesPoint } from "@/lib/grafico";

// useLayoutEffect avisa por consola si corre en el servidor: ahí no hay nada que medir.
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

const dateFor = (period: string) => (period.includes("-Q") ? quarterPeriod(period) : shortPeriod(period));

/**
 * Una serie en el tiempo. El servidor la dibuja a un ancho base (se ve sin
 * JavaScript, a escala); en el navegador se vuelve a trazar al ancho real, así las
 * letras miden siempre lo mismo y los rótulos se acomodan.
 *
 * Con `readable` se recorre: el mouse, el dedo o las flechas muestran el valor de
 * cada período.
 */
export default function TimeChart({
  metric,
  points,
  shape,
  title,
  height,
  narrowHeight = height,
  baseWidth,
  marked,
  readable = false,
  className = "",
}: {
  metric: Metric;
  points: SeriesPoint[];
  shape: "linea" | "columnas" | "chica";
  title: string;
  height: number;
  /** Alto en el celular (menos de 720 px de ancho). */
  narrowHeight?: number;
  /** Ancho con el que lo dibuja el servidor: el que suele tener en una compu. */
  baseWidth: number;
  /** Los dos períodos que se están comparando. */
  marked?: number[];
  readable?: boolean;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: baseWidth, h: height });
  const [at, setAt] = useState<number | null>(null);
  const [spoken, setSpoken] = useState("");

  useBeforePaint(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const w = Math.max(120, Math.round(el.clientWidth));
      const h = Math.round(el.clientHeight);
      setSize((s) => (Math.abs(s.w - w) < 2 && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Con el dedo la lectura queda puesta hasta tocar en otro lado.
  useEffect(() => {
    if (at === null) return;
    const release = (e: globalThis.PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setAt(null);
    };
    document.addEventListener("pointerdown", release);
    return () => document.removeEventListener("pointerdown", release);
  }, [at]);

  const { w, h } = size;
  const plot = { w, h, points, write: (v: number) => looseAmount(metric, v) };
  const { body, spots } =
    shape === "linea"
      ? drawLine({ ...plot, marked })
      : shape === "columnas"
        ? drawColumns({ ...plot, marked, date: dateFor })
        : drawSmallLine({ ...plot, date: shortPeriod });

  const style = { "--alto": `${height}px`, "--alto-c": `${narrowHeight}px` } as CSSProperties;
  if (!readable) {
    return (
      <div ref={box} className={`dib ${className}`} style={style}>
        <Canvas name={shape} w={w} h={h} title={title}>
          {body}
        </Canvas>
      </div>
    );
  }

  const describe = (k: number) => {
    const p = points[k];
    const margin = p.margin ? ` ±${formatFree(p.margin)}` : "";
    return `${shortPeriod(p.period)}: ${amount(metric, round2(p.value))}${margin}`;
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const k = (e.target as Element).getAttribute?.("data-k");
    if (k) setAt(Number(k));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const last = points.length - 1;
    const next = {
      ArrowLeft: (at ?? points.length) - 1,
      ArrowRight: (at ?? last) + 1,
      Home: 0,
      End: last,
    }[e.key];
    if (e.key === "Escape") setAt(null);
    if (next === undefined) return;
    e.preventDefault();
    const k = clamp(next, 0, last);
    setAt(k);
    setSpoken(describe(k));
  };

  const spot = at === null ? null : spots[at];
  const text = at === null ? "" : describe(at);
  const half = (textWidth(text, 15) * 1.04) / 2;

  return (
    <>
      <div
        ref={box}
        className={`dib tiempo ${className}`}
        style={style}
        tabIndex={0}
        role="group"
        aria-label="Serie en el tiempo. Con las flechas izquierda y derecha recorrés los períodos."
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={(e) => e.pointerType !== "touch" && setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={onKeyDown}
      >
        <Canvas name={shape} w={w} h={h} title={title} reading={spot !== null}>
          {body}
          {spot ? (
            <g className="guia">
              <path d={`M${r1(spot.x)} 24V${h - 24}`} />
              <circle cx={r1(spot.x)} cy={r1(spot.y)} r="6" />
              <text x={r1(clamp(spot.x, half, w - half))} y="15">
                {text}
              </text>
            </g>
          ) : null}
          {spots.map((s, k) => (
            <rect key={k} className="col" data-k={k} x={r1(s.from)} y="0" width={r1(s.width)} height={h} />
          ))}
        </Canvas>
      </div>
      <p className="sr-only" aria-live="polite">
        {spoken}
      </p>
    </>
  );
}
