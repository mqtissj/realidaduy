// Los dibujos de una serie en el tiempo, para un ancho dado. Todos traen escritos
// los números que importan: se leen sin ir a buscar una referencia. Azul, lo
// último; celeste, lo de antes.
//
// Reciben el ancho porque los rótulos se acomodan para no pisarse: TimeChart mide
// la pantalla y se lo pasa. No tienen estado: andan en el servidor y en el navegador.

import type { ReactNode } from "react";
import {
  axisTicks,
  clamp,
  lineExtreme,
  linePath,
  r1,
  startsAtZero,
  textWidth,
  yearLabels,
  type SeriesPoint,
  type XY,
} from "@/lib/grafico";
import { formatFree } from "@/lib/format";
import { yearOf } from "@/lib/frases";

type Write = (v: number) => string;

export interface PlotProps {
  w: number;
  h: number;
  points: SeriesPoint[];
  write?: Write;
  /** Lo que dice un lector de pantalla. Sin título, el dibujo es decorativo. */
  title?: string;
}

/** Dónde quedó cada dato, para poder recorrer el gráfico con el mouse o el teclado. */
export interface Spot {
  x: number;
  y: number;
  from: number;
  width: number;
}

interface Drawing {
  body: ReactNode;
  spots: Spot[];
}

export function Canvas({
  name,
  w,
  h,
  title,
  reading,
  children,
}: Pick<PlotProps, "w" | "h" | "title"> & { name: string; reading?: boolean; children: ReactNode }) {
  return (
    <svg
      className={`gr ${name}${reading ? " leyendo" : ""}`}
      viewBox={`0 0 ${r1(w)} ${r1(h)}`}
      width={r1(w)}
      height={r1(h)}
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
    >
      {children}
    </svg>
  );
}

function Label({
  x,
  y,
  className,
  anchor = "middle",
  children,
}: {
  x: number;
  y: number;
  className: string;
  anchor?: "start" | "middle" | "end";
  children: string;
}) {
  return (
    <text className={className} x={r1(x)} y={r1(y)} textAnchor={anchor}>
      {children}
    </text>
  );
}

const indexOfMax = (v: number[]) => v.indexOf(Math.max(...v));
const indexOfMin = (v: number[]) => v.indexOf(Math.min(...v));

/** LÍNEA con eje. marked: los dos períodos que se están comparando. */
export function drawLine({ w, h, points, write = formatFree, marked }: PlotProps & { marked?: number[] }): Drawing {
  const v = points.map((p) => p.value);
  const margin = points.map((p) => p.margin ?? 0);
  const last = v.length - 1;
  const zero = startsAtZero(v);
  const ticks = axisTicks(
    zero ? 0 : Math.min(...v.map((n, k) => n - margin[k])),
    Math.max(...v.map((n, k) => n + margin[k]))
  );
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const left = Math.ceil(Math.max(...ticks.map((t) => textWidth(write(t), 13)))) + 12;
  const top = 30;
  const bottom = h - 28;
  const X = (k: number) => left + (k / last) * (w - left - 8);
  const Y = (n: number) => bottom - ((n - lo) / (hi - lo || 1)) * (bottom - top);
  const path: XY[] = v.map((n, k) => [X(k), Y(n)]);
  // La franja del margen de error va solo donde la fuente lo publica.
  const withMargin = points.flatMap((p, k) => (p.margin ? [k] : []));

  const chosen = marked ?? [0, last];
  const lowest = indexOfMin(v);
  const placed: { x: number; y: number; half: number }[] = [];
  const dots: ReactNode[] = [];
  const labels: ReactNode[] = [];
  for (const k of new Set([last, ...chosen, indexOfMax(v), lowest, 0])) {
    const strong = k === last;
    const text = write(v[k]);
    const half = textWidth(text, strong ? 18 : 14) / 2;
    const x = clamp(X(k), left + half, w - half);
    const from = x - half - 3;
    const to = x + half + 3;
    let below = k === lowest && k !== last && !chosen.includes(k);
    let y = lineExtreme(path, from, to, below ? Math.max : Math.min) + (below ? 21 : -11);
    if (below && y > bottom - 4) {
      below = false;
      y = lineExtreme(path, from, to, Math.min) - 11;
    }
    const taken = placed.some((q) => Math.abs(q.x - x) < q.half + half + 8 && Math.abs(q.y - y) < 19);
    // Si el número no entra, el punto elegido se marca igual.
    if (taken && !chosen.includes(k)) continue;
    dots.push(
      <circle
        key={k}
        className={strong ? "g-hoy" : "g-antes"}
        cx={r1(X(k))}
        cy={r1(Y(v[k]))}
        r={strong ? 6 : 4}
      />
    );
    if (taken) continue;
    placed.push({ x, y, half });
    labels.push(
      <Label key={k} x={x} y={y} className={strong ? "g-num ultimo" : "g-num"}>
        {text}
      </Label>
    );
  }

  const step = X(1) - X(0);
  return {
    body: (
      <>
        {ticks.map((t) => (
          <g key={t}>
            <path className={t === 0 ? "g-base" : "g-reja"} d={`M${left} ${r1(Y(t))}H${r1(w)}`} />
            <Label x={left - 10} y={Y(t) + 4.5} className="g-eje" anchor="end">
              {write(t)}
            </Label>
          </g>
        ))}
        {zero ? (
          <path
            className="g-area"
            d={`${linePath(path)}L${r1(X(last))} ${r1(bottom)}L${r1(X(0))} ${r1(bottom)}z`}
          />
        ) : null}
        {withMargin.length > 1 ? (
          <path
            className="g-banda"
            d={`${linePath([
              ...withMargin.map((k): XY => [X(k), Y(v[k] + margin[k])]),
              ...[...withMargin].reverse().map((k): XY => [X(k), Y(v[k] - margin[k])]),
            ])}z`}
          />
        ) : null}
        <path className="g-linea" d={linePath(path)} />
        {dots}
        <g className="rotulos">{labels}</g>
        {yearLabels(
          points.map((p) => p.period),
          X,
          w,
          left
        ).map((a) => (
          <Label key={a.text} x={a.x} y={h - 6} className="g-eje">
            {a.text}
          </Label>
        ))}
      </>
    ),
    spots: v.map((n, k) => ({ x: X(k), y: Y(n), from: X(k) - step / 2, width: step })),
  };
}

/** Una de las líneas de drawLines. Tiene un valor por período. */
export interface GroupLine {
  key: string;
  values: number[];
  color: string;
  /** Punteada: se distingue sin depender del color. */
  dashed?: boolean;
}

/** VARIAS LÍNEAS sobre el mismo eje: el total y cada grupo. Los nombres y los números van en la leyenda. */
export function drawLines({
  w,
  h,
  periods,
  lines,
  write,
}: Pick<PlotProps, "w" | "h"> & { periods: string[]; lines: GroupLine[]; write: Write }): {
  body: ReactNode;
  X: (k: number) => number;
  Y: (v: number) => number;
} {
  const all = lines.flatMap((l) => l.values);
  const ticks = axisTicks(startsAtZero(all) ? 0 : Math.min(...all), Math.max(...all));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const left = Math.ceil(Math.max(...ticks.map((t) => textWidth(write(t), 13)))) + 12;
  const bottom = h - 28;
  const X = (k: number) => left + (k / (periods.length - 1)) * (w - left - 8);
  const Y = (n: number) => bottom - ((n - lo) / (hi - lo || 1)) * (bottom - 12);
  return {
    X,
    Y,
    body: (
      <>
        {ticks.map((t) => (
          <g key={t}>
            <path className={t === 0 ? "g-base" : "g-reja"} d={`M${left} ${r1(Y(t))}H${r1(w)}`} />
            <Label x={left - 10} y={Y(t) + 4.5} className="g-eje" anchor="end">
              {write(t)}
            </Label>
          </g>
        ))}
        {lines.map((l) => (
          <path
            key={l.key}
            className="g-linea"
            style={{ stroke: l.color }}
            strokeDasharray={l.dashed ? "6 5" : undefined}
            d={linePath(l.values.map((v, k) => [X(k), Y(v)]))}
          />
        ))}
        {yearLabels(periods, X, w, left).map((a) => (
          <Label key={a.text} x={a.x} y={h - 6} className="g-eje">
            {a.text}
          </Label>
        ))}
      </>
    ),
  };
}

/** COLUMNAS: una por período, siempre desde cero. La última es la que manda. */
export function drawColumns({
  w,
  h,
  points,
  write = formatFree,
  date = (p) => p,
  marked,
}: PlotProps & { date?: (period: string) => string; marked?: number[] }): Drawing {
  const v = points.map((p) => p.value);
  const margin = points.map((p) => p.margin ?? 0);
  const last = v.length - 1;
  const step = w / v.length;
  const thick = Math.min(step * 0.72, 92);
  const hi = Math.max(0, ...v.map((n, k) => n + margin[k]));
  const lo = Math.min(0, ...v);
  const top = hi > 0 ? 24 : 6;
  const scale = (h - top - 24 - (lo < 0 ? 20 : 0)) / (hi - lo || 1);
  const zero = top + hi * scale;
  const X = (k: number) => step * (k + 0.5);
  const Y = (n: number) => zero - n * scale;

  const placed: { x: number; half: number }[] = [];
  const labels: ReactNode[] = [];
  const label = (k: number) => {
    const text = write(v[k]);
    if (!text) return;
    const half = textWidth(text, k === last ? 16 : 14) / 2;
    const x = clamp(X(k), half, w - half);
    if (placed.some((q) => Math.abs(q.x - x) < q.half + half + 5)) return;
    placed.push({ x, half });
    // Las columnas que quedan abajo del rótulo: se apoya en la más alta.
    const under = v.map((n, j) =>
      Math.abs(X(j) - x) < half + 2 + thick / 2 ? (v[k] < 0 ? n : n + margin[j]) : 0
    );
    labels.push(
      <Label
        key={k}
        x={x}
        y={v[k] < 0 ? Y(Math.min(...under)) + 17 : Y(Math.max(...under)) - 8}
        className={`g-num${k === last ? " fuerte" : ""}`}
      >
        {text}
      </Label>
    );
  };
  // Con pocas columnas va el número arriba de cada una; con muchas, los que importan.
  if (v.every((n) => textWidth(write(n), 14) + 6 < step)) for (let k = last; k >= 0; k--) label(k);
  else new Set([last, ...(marked ?? []), indexOfMax(v), indexOfMin(v), 0]).forEach(label);

  const everyDate = points.every((p) => textWidth(date(p.period), 13) + 8 < step);
  const dates = everyDate
    ? points.map((p, k) => ({ text: date(p.period), x: X(k) }))
    : yearLabels(
        points.map((p) => p.period),
        X,
        w
      );

  return {
    body: (
      <>
        {points.map((p, k) => {
          const size = Math.abs(p.value) * scale;
          const m = p.margin
            ? `M${r1(X(k) - 6)} ${r1(Y(p.value + p.margin))}h12m-6 0V${r1(Y(p.value - p.margin))}m-6 0h12`
            : undefined;
          return (
            <g key={p.period}>
              <rect
                className={`g-barra${k === last ? " hoy" : marked?.includes(k) ? " elegida" : ""}`}
                x={r1(X(k) - thick / 2)}
                y={r1(p.value < 0 ? zero : zero - size)}
                width={r1(thick)}
                height={r1(Math.max(size, 0.8))}
              />
              {m ? <path className="g-margen borde" d={m} /> : null}
              {m ? <path className="g-margen" d={m} /> : null}
            </g>
          );
        })}
        <path className="g-base" d={`M0 ${r1(zero)}H${r1(w)}`} />
        <g className="rotulos">{labels}</g>
        {dates.map((a, k) => (
          <Label key={k} x={a.x} y={h - 6} className="g-eje">
            {a.text}
          </Label>
        ))}
      </>
    ),
    spots: v.map((n, k) => ({ x: X(k), y: Y(Math.max(n, 0)), from: step * k, width: step })),
  };
}

/** LÍNEA chica, sin eje: de dónde salió y dónde está. */
export function drawSmallLine({
  w,
  h,
  points,
  write = formatFree,
  date = (p) => p,
}: PlotProps & { date?: (period: string) => string }): Drawing {
  const v = points.map((p) => p.value);
  const last = v.length - 1;
  const lo = Math.min(...v);
  const hi = Math.max(...v);
  const bottom = h - 22;
  const path: XY[] = v.map((n, k) => [
    5 + (k / last) * (w - 10),
    bottom - 6 - ((n - lo) / (hi - lo || 1)) * (bottom - 34),
  ]);
  const [first, now] = [write(v[0]), write(v[last])];
  const dates = [points[0].period, points[last].period];
  // En una columna angosta del celular van solo los años.
  const fits = textWidth(date(dates[0]), 13) + textWidth(date(dates[1]), 13) + 10 < w;
  const [from, to] = dates.map(fits ? date : yearOf);
  return {
    body: (
      <>
        <path className="g-reja" d={`M0 ${r1(bottom)}H${r1(w)}`} />
        <path className="g-linea" d={linePath(path)} />
        <circle className="g-antes" cx={r1(path[0][0])} cy={r1(path[0][1])} r="3.5" />
        <circle className="g-hoy" cx={r1(path[last][0])} cy={r1(path[last][1])} r="5" />
        <Label
          x={0}
          y={lineExtreme(path, 0, textWidth(first, 14) + 6, Math.min) - 9}
          className="g-num"
          anchor="start"
        >
          {first}
        </Label>
        <Label
          x={w}
          y={lineExtreme(path, w - textWidth(now, 16) - 6, w, Math.min) - 11}
          className="g-num fuerte"
          anchor="end"
        >
          {now}
        </Label>
        <Label x={0} y={h - 5} className="g-eje" anchor="start">
          {from}
        </Label>
        <Label x={w} y={h - 5} className="g-eje" anchor="end">
          {to}
        </Label>
      </>
    ),
    spots: [],
  };
}

/** LÍNEA mínima, para un renglón de una lista: solo la forma. El número va escrito al lado. */
export function MiniLine({ values, w = 132, h = 48 }: { values: number[]; w?: number; h?: number }) {
  const last = values.length - 1;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const path: XY[] = values.map((n, k) => [
    2 + (k / last) * (w - 8),
    h - 6 - ((n - lo) / (hi - lo || 1)) * (h - 12),
  ]);
  return (
    <Canvas name="mini" w={w} h={h}>
      <path className="g-linea" d={linePath(path)} />
      <circle className="g-hoy" cx={r1(path[last][0])} cy={r1(path[last][1])} r="4" />
    </Canvas>
  );
}

/** Columnas sin números ni fechas, para un renglón de una lista. */
export function MiniColumns({ points, w = 132, h = 72 }: { points: SeriesPoint[]; w?: number; h?: number }) {
  return (
    <Canvas name="columnas" w={w} h={h}>
      {drawColumns({ w, h, points: points.map(({ period, value }) => ({ period, value })), write: () => "", date: () => "" }).body}
    </Canvas>
  );
}
