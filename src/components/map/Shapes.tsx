// Dibujos de territorios que no se tocan: siluetas y mapas chicos.

import { mapFrame, shapeViewBox } from "@/lib/geo";
import { quantileScale } from "@/lib/scale";
import { shapeHref } from "@/lib/shapes";

const DEPARTMENTS = mapFrame("departamentos");
const VIEW = `0 0 ${DEPARTMENTS.w} ${DEPARTMENTS.h}`;
const IDS = Object.keys(DEPARTMENTS.centers);

/**
 * La silueta de un departamento, agrandada hasta llenar su cuadro. Es para
 * reconocerlo en una lista: no compara tamaños.
 */
export function Silhouette({ id }: { id: string }) {
  return (
    <svg className="silueta" viewBox={shapeViewBox("departamentos", id)} aria-hidden="true">
      <use href={shapeHref("departamentos", id)} />
    </svg>
  );
}

/** El país entero en el lugar de una silueta. */
export function CountrySilhouette() {
  return (
    <svg className="silueta todo" viewBox={VIEW} aria-hidden="true">
      {IDS.map((id) => (
        <use key={id} href={shapeHref("departamentos", id)} />
      ))}
    </svg>
  );
}

/** Mapa chico de un indicador, para un renglón o para explicar cómo se lee. */
export function MiniMap({ values, title }: { values: Record<string, number>; title?: string }) {
  const scale = quantileScale(Object.values(values));
  return (
    <svg className="mapa mini" viewBox={VIEW} {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}>
      {IDS.map((id) => (
        <use
          key={id}
          className={values[id] === undefined ? "t0" : `t${scale.toneFor(values[id])}`}
          href={shapeHref("departamentos", id)}
        />
      ))}
    </svg>
  );
}
