// BARRAS: un renglón por cosa, desde cero, con su número. La raya negra es contra
// qué se compara (el país, el total). Van en porcentajes: se estiran solas y no
// necesitan JavaScript.

import Link from "next/link";
import type { ReactNode } from "react";

export interface BarRow {
  key?: string;
  name: string;
  /** Segunda línea del nombre, en chico. */
  detail?: string;
  value: number;
  text: string;
  margin?: number;
  /** Color de un partido. Lo demás se pinta con una clase: "hoy", "otro", "resto" o un tono del mapa ("t3"). */
  color?: string;
  tone?: string;
  href?: string;
  selected?: boolean;
  hovered?: boolean;
}

const pct = (x: number) => `${Math.round(x * 100) / 100}%`;

export default function BarRows({
  rows,
  max,
  from = 0,
  ends,
  reference,
  column = false,
  className = "",
  label,
  onHover,
}: {
  rows: BarRow[];
  /** Valor de la barra entera. Por defecto, el más alto. */
  max?: number;
  /** Solo para lo que no tiene sentido desde cero (barScale): en vez de barra va un punto sobre una escala. */
  from?: number;
  /** Los dos extremos de esa escala, escritos. */
  ends?: [string, string];
  /** La raya negra. Sin label, la explica el texto de la página. */
  reference?: { value: number; label?: string };
  /** El número va antes de la barra, uno abajo del otro. Es la forma de todo lo que lleva raya: así nunca lo cruza. */
  column?: boolean;
  className?: string;
  label?: string;
  /** Solo desde un componente del navegador: el renglón (su key) que está abajo del mouse. */
  onHover?: (key?: string) => void;
}) {
  const top = max ?? Math.max(...rows.map((r) => r.value + (r.margin ?? 0)), reference?.value ?? 0);
  const at = (x: number) => ((x - from) / (top - from || 1)) * 100;
  const mark = reference && pct(at(reference.value));
  // Con un borde claro, para que se vea también encima de una barra oscura.
  const line = mark ? (
    <>
      <line className="g-ref-b" x1={mark} x2={mark} y1="0" y2="100%" />
      <line className="g-ref" x1={mark} x2={mark} y1="0" y2="100%" />
    </>
  ) : null;
  const wide = rows.some((r) => r.text.length > 6);

  // El rótulo de la raya se corre para el lado que tiene lugar: en el celular no se puede salir.
  const side = !reference ? "middle" : at(reference.value) > 62 ? "end" : at(reference.value) < 30 ? "start" : "middle";
  const extra = (name: string, body: ReactNode) => (
    <li className={name} aria-hidden="true">
      <div>
        <span />
        {column ? <span /> : null}
        <svg className="barra">{body}</svg>
      </div>
    </li>
  );

  return (
    <ul
      className={`filas ${className}${column ? ` en-columna${wide ? " largo" : ""}` : ""}`}
      aria-label={label}
    >
      {reference?.label
        ? extra(
            "fi-ref",
            <>
              <text className="g-reft" x={mark} y="15" textAnchor={side}>
                {reference.label}
              </text>
              <line className="g-ref" x1={mark} x2={mark} y1="21" y2="100%" />
            </>
          )
        : null}
      {rows.map((r) => {
        const key = r.key ?? r.name;
        const paint = r.color ? { fill: r.color } : { className: `ba ${r.tone ?? ""}` };
        const [m0, m1] = r.margin ? [pct(at(r.value - r.margin)), pct(at(r.value + r.margin))] : [];
        const bar = (
          <svg className="barra" aria-hidden="true">
            {from ? (
              <>
                <line className="g-riel" x1="0" x2="100%" y1="50%" y2="50%" />
                {line}
                <circle {...paint} cx={pct(at(r.value))} cy="50%" r="7" />
              </>
            ) : (
              <>
                <rect {...paint} width={pct(Math.max(at(r.value), 0))} height="18" y="6" />
                {line}
              </>
            )}
            {m0 ? (
              <g className="g-margen">
                <line x1={m0} x2={m1} y1="15" y2="15" />
                <line x1={m0} x2={m0} y1="10" y2="20" />
                <line x1={m1} x2={m1} y1="10" y2="20" />
              </g>
            ) : null}
            {column ? null : (
              <text className="fi-v" x={pct(at(r.value + (r.margin ?? 0)))} dx="9" y="20.5">
                {r.text}
              </text>
            )}
          </svg>
        );
        const body = (
          <>
            <span className="fi-n">
              {r.name}
              {r.detail ? <small>{r.detail}</small> : null}
            </span>
            {column ? <b className="fi-t">{r.text}</b> : null}
            {bar}
            {column ? null : <span className="sr-only">: {r.text}</span>}
          </>
        );
        return (
          <li
            key={key}
            data-dep={onHover ? key : undefined}
            className={r.selected ? "elegida" : r.hovered ? "sobre" : undefined}
            onMouseEnter={onHover && (() => onHover(key))}
            onMouseLeave={onHover && (() => onHover())}
          >
            {r.href ? <Link href={r.href}>{body}</Link> : <div>{body}</div>}
          </li>
        );
      })}
      {ends
        ? extra(
            "fi-esc",
            <>
              <text className="g-eje" x="0" y="16">
                {ends[0]}
              </text>
              <text className="g-eje" x="100%" y="16" textAnchor="end">
                {ends[1]}
              </text>
            </>
          )
        : null}
    </ul>
  );
}
