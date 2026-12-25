// Las imágenes de vista previa (Open Graph / Twitter Card): lo que se ve cuando
// alguien pega un link de realidad.uy en WhatsApp, X, LinkedIn o Slack. A la
// izquierda, la pregunta y su dato; a la derecha, el mismo dibujo que la página.
// Se arman en el build, una por página: en producción no cuestan nada.
//
// Satori (el motor detrás de ImageResponse) soporta un subconjunto de CSS: solo
// flexbox, y todo div con más de un hijo necesita display:flex. Tampoco lee WOFF2:
// por eso Rambla está también en TTF, solo para esto.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { MARCA } from "@/lib/marca";
import type { Sketch } from "@/lib/data/charts";
import { linePath, r1, type XY } from "@/lib/grafico";
import { quantileScale } from "@/lib/scale";

// Satori no lee variables CSS: son los mismos colores de globals.css.
const NAVY = "#1e3a5f";
const CELESTE = "#7fa3c4";
const CELESTE_SOFT = "#dde7f1";
const CELESTE_DEEP = "#4a75a0";
const CANVAS = "#f5f7f8";
const TONES = ["#e0e5e9", "#dde7f1", "#b3c9de", CELESTE, CELESTE_DEEP, NAVY];

const SIZE = { width: 1200, height: 630 };
/** El lugar del dibujo, a la derecha. */
const W = 380;
const H = 420;

export interface OgContent {
  title: string;
  /** Dato destacado, ya escrito ("8,2%"). */
  value?: string;
  /** Qué quiere decir, en una oración. */
  phrase?: string;
  /** Fuente y período. */
  source?: string;
  drawing?: ReactElement;
}

const file = (...parts: string[]) => readFile(path.join(process.cwd(), ...parts));

export async function renderOgImage({ title, value, phrase, source, drawing }: OgContent): Promise<ImageResponse> {
  const [regular, bold] = await Promise.all([
    file("src", "app", "fonts", "rambla-400.ttf"),
    file("src", "app", "fonts", "rambla-700.ttf"),
  ]);
  const [x, y, w, h] = MARCA.box;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: CANVAS, fontFamily: "Rambla" }}>
        <div
          style={{
            width: 740,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: NAVY,
            color: "#ffffff",
            padding: "52px 56px 48px",
          }}
        >
          <svg width={(44 * w) / h} height={44} viewBox={`${x} ${y} ${w} ${h}`}>
            <path fill="#ffffff" d={MARCA.nombre} />
            <path fill={CELESTE} d={MARCA.dominio} />
          </svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: titleSize(title, value), fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
            {value ? (
              <div style={{ marginTop: 18, fontSize: value.length > 9 ? 88 : 116, fontWeight: 700, lineHeight: 1 }}>
                {value}
              </div>
            ) : null}
            {phrase ? (
              <div style={{ marginTop: 20, fontSize: 30, lineHeight: 1.3, color: CELESTE_SOFT }}>{phrase}</div>
            ) : null}
          </div>
          <div style={{ fontSize: 24, color: CELESTE_SOFT }}>
            {source ?? "Datos públicos, con su fuente a la vista"}
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>{drawing}</div>
      </div>
    ),
    {
      ...SIZE,
      fonts: [
        { name: "Rambla", data: regular, weight: 400 },
        { name: "Rambla", data: bold, weight: 700 },
      ],
    }
  );
}

function titleSize(title: string, value?: string): number {
  if (title.length <= 16) return 92;
  if (!value) return 64;
  return title.length > 60 ? 44 : 52;
}

/** Las formas de los departamentos: el mismo archivo que usan los mapas del sitio. */
async function shapes(): Promise<{ viewBox: string; paths: { id: string; d: string }[] }> {
  const svg = await file("public", "geo", "departamentos.svg").then(String);
  return {
    viewBox: /viewBox="([^"]+)"/.exec(svg)![1],
    paths: [...svg.matchAll(/<path id="([^"]+)" d="([^"]+)"/g)].map(([, id, d]) => ({ id, d })),
  };
}

async function countryMap(fillOf: (id: string) => string): Promise<ReactElement> {
  const { viewBox, paths } = await shapes();
  const [, , w, h] = viewBox.split(" ").map(Number);
  return (
    <svg width={W} height={(W * h) / w} viewBox={viewBox}>
      {paths.map(({ id, d }) => (
        <path key={id} d={d} fill={fillOf(id)} stroke={CANVAS} strokeWidth="2" />
      ))}
    </svg>
  );
}

/** El país con cada departamento en su tono, igual que en la página. */
export function tonedMap(values: Record<string, number>): Promise<ReactElement> {
  const scale = quantileScale(Object.values(values));
  return countryMap((id) => TONES[values[id] === undefined ? 0 : scale.toneFor(values[id])]);
}

/** El país claro y un departamento marcado. */
export const markedMap = (marked: string): Promise<ReactElement> =>
  countryMap((id) => (id === marked ? NAVY : TONES[2]));

/** El dibujo de un indicador. Sin números: a ese tamaño, en el celular, no se leerían. */
export async function sketch(s: Sketch): Promise<ReactElement> {
  if (s.kind === "map") return tonedMap(s.values);
  const values = s.points.map((p) => p.value);
  const last = values.length - 1;
  if (s.kind === "columns") {
    const max = Math.max(...values);
    const step = W / values.length;
    return (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {values.map((v, k) => (
          <rect
            key={k}
            x={r1(k * step + step * 0.12)}
            y={r1(H - (v / max) * H)}
            width={r1(step * 0.76)}
            height={r1((v / max) * H)}
            fill={k === last ? NAVY : CELESTE}
          />
        ))}
      </svg>
    );
  }
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const line: XY[] = values.map((v, k) => [
    8 + (k / last) * (W - 30),
    H - 40 - ((v - lo) / (hi - lo || 1)) * (H - 80),
  ]);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <path d={linePath(line)} fill="none" stroke={CELESTE_DEEP} strokeWidth="7" strokeLinejoin="round" />
      <circle cx={r1(line[last][0])} cy={r1(line[last][1])} r="14" fill={NAVY} />
    </svg>
  );
}
