// Medidas de cada capa de mapa. Es para el servidor: a los componentes del
// navegador les llega solo la capa que usan, como prop.

import departamentos from "@/data/geo/departamentos.json";
import municipios from "@/data/geo/municipios.json";
import municipiosMontevideo from "@/data/geo/municipios-montevideo.json";
import type { MapFrame, MapLayer } from "@/lib/shapes";

type Box = [x: number, y: number, width: number, height: number];
interface Layer extends Omit<MapFrame, "layer"> {
  boxes: Record<string, Box>;
}

// TypeScript lee las listas de un JSON como number[]: el script que lo genera
// siempre escribe dos números por centro y cuatro por caja.
const LAYERS = {
  departamentos,
  municipios,
  "municipios-montevideo": municipiosMontevideo,
} as unknown as Record<MapLayer, Layer>;

export function mapFrame(layer: MapLayer): MapFrame {
  const { w, h, centers } = LAYERS[layer];
  return { layer, w, h, centers };
}

/** El cuadrado que encierra a un territorio, para dibujar su silueta suelta. */
export function shapeViewBox(layer: MapLayer, territoryId: string): string {
  const [x, y, w, h] = LAYERS[layer].boxes[territoryId];
  const side = Math.max(w, h) * 1.02;
  return [x + w / 2 - side / 2, y + h / 2 - side / 2, side, side].map((n) => n.toFixed(1)).join(" ");
}
