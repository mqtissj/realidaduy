// Cómo se dibuja un territorio: con <use>, apuntando a su forma en /geo/<capa>.svg.
// El archivo se baja una vez y sirve para todos los mapas del sitio
// (scripts/ingest/build-geo-trazos.mjs).

export type MapLayer = "departamentos" | "municipios" | "municipios-montevideo";

/** Lo que un mapa necesita saber de su capa para ubicar carteles y códigos. */
export interface MapFrame {
  layer: MapLayer;
  w: number;
  h: number;
  /** Centro de cada territorio, en las unidades del dibujo. */
  centers: Record<string, [x: number, y: number]>;
}

export const shapeHref = (layer: MapLayer, territoryId: string) => `/geo/${layer}.svg#${territoryId}`;
