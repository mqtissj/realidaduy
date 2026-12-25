// Pasa los límites de public/geo (GeoJSON) a formas SVG ya proyectadas.
//
// Cada mapa del sitio dibuja un territorio con <use href="/geo/departamentos.svg#UY-SA">:
//  - las formas se bajan una sola vez, quedan guardadas y sirven para todas las
//    páginas (22 KB comprimidos; el GeoJSON eran 57 más la librería de proyecciones);
//  - el mapa se ve aunque no haya cargado el JavaScript.
//
// Cómo salen:
//  - Misma proyección de siempre (Mercator, 720 de ancho, con 8 de aire).
//  - Los municipios del país usan la proyección de los departamentos, que van
//    abajo como fondo: las dos capas encajan.
//  - Solo se sacan los puntos que a ese tamaño no se llegan a ver. La
//    simplificación es topológica: los bordes compartidos siguen coincidiendo.
//
// Salida, por capa (departamentos, municipios y municipios-montevideo):
//   public/geo/<capa>.svg      las formas, cada una con el id de su territorio
//   src/data/geo/<capa>.json   { w, h, centers: { id: [x, y] }, boxes: { id: [x, y, ancho, alto] } }
//
// Uso: npm run build:geo (lo corre también fetch:geo al terminar)

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { geoArea, geoMercator, geoPath } from "d3-geo";
import * as topojsonClient from "topojson-client";
import * as topojsonServer from "topojson-server";
import * as topojsonSimplify from "topojson-simplify";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ORIGEN = path.join(ROOT, "public", "geo");
const MEDIDAS = path.join(ROOT, "src", "data", "geo");
const ANCHO = 720;
const AIRE = 8;

const r1 = (n) => Math.round(n * 10) / 10;

async function leer(capa) {
  const fc = JSON.parse(await readFile(path.join(ORIGEN, `${capa}.json`), "utf8"));
  // El archivo de departamentos trae cada límite como línea cerrada: se pasa a
  // polígono. d3 lee los anillos sobre la esfera: uno dado vuelta sería "el mundo
  // menos el departamento".
  const derecho = (anillo) =>
    geoArea({ type: "Polygon", coordinates: [anillo] }) > 2 * Math.PI ? [...anillo].reverse() : anillo;
  return {
    ...fc,
    features: fc.features
      .filter((f) => f.properties?.territoryId)
      .map((f) => {
        const { type, coordinates } = f.geometry;
        const poligonos =
          type === "MultiPolygon" ? coordinates
          : type === "Polygon" ? [coordinates]
          : type === "MultiLineString" ? coordinates.map((a) => [a])
          : [[coordinates]];
        return {
          type: "Feature",
          properties: { territoryId: f.properties.territoryId },
          geometry: { type: "MultiPolygon", coordinates: poligonos.map((p) => p.map(derecho)) },
        };
      }),
  };
}

/** Un anillo como trazo relativo con un decimal: ocupa la tercera parte y se ve igual. */
function trazo(puntos) {
  const t = (n) => (n / 10).toString().replace(/^(-?)0\./, "$1.");
  let [x, y] = puntos[0].map((v) => Math.round(v * 10));
  let s = `M${t(x)} ${t(y)}l`;
  let primero = true;
  for (const p of puntos.slice(1)) {
    const a = Math.round(p[0] * 10);
    const b = Math.round(p[1] * 10);
    if (a === x && b === y) continue;
    const dx = t(a - x);
    const dy = t(b - y);
    s += (primero || dx[0] === "-" ? "" : " ") + dx + (dy[0] === "-" ? "" : " ") + dy;
    primero = false;
    x = a;
    y = b;
  }
  return `${s}z`;
}

/** Proyección con la capa a todo el ancho y arriba de todo. */
function proyectar(fc) {
  const p = geoMercator().fitWidth(ANCHO - AIRE * 2, fc);
  const [x, y] = p.translate();
  return p.translate([x + AIRE, y + AIRE]);
}

/** minimo: superficie (en la esfera) del triángulo más chico que se conserva. */
async function armar(capa, fc, proyeccion, alto, minimo) {
  const topo = topojsonSimplify.simplify(
    topojsonSimplify.presimplify(topojsonServer.topology({ d: fc })),
    minimo
  );
  const simple = topojsonClient.feature(topo, topo.objects.d);
  const camino = geoPath(proyeccion);
  const medidas = { w: ANCHO, h: alto, centers: {}, boxes: {} };
  const formas = fc.features.map((original, i) => {
    const f = simple.features[i];
    const id = original.properties.territoryId;
    const [[x0, y0], [x1, y1]] = camino.bounds(f);
    medidas.centers[id] = camino.centroid(original).map(r1);
    medidas.boxes[id] = [x0, y0, x1 - x0, y1 - y0].map(r1);
    const d = f.geometry.coordinates.flatMap((p) => p.map((a) => trazo(a.map((q) => proyeccion(q))))).join("");
    return `<path id="${id}" d="${d}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${alto}">\n${formas.join("\n")}\n</svg>\n`;
  await writeFile(path.join(ORIGEN, `${capa}.svg`), svg);
  await writeFile(path.join(MEDIDAS, `${capa}.json`), `${JSON.stringify(medidas)}\n`);
  console.log(`  ${capa}: ${formas.length} formas, ${Math.round(svg.length / 1024)} KB`);
}

const altoDe = (fc, p) => Math.ceil(geoPath(p).bounds(fc)[1][1]) + AIRE;

await mkdir(MEDIDAS, { recursive: true });
const deptos = await leer("departamentos");
const pais = proyectar(deptos);
const altoPais = altoDe(deptos, pais);
await armar("departamentos", deptos, pais, altoPais, 5e-6);
await armar("municipios", await leer("municipios"), pais, altoPais, 2e-6);

const montevideo = await leer("municipios-montevideo");
const capital = proyectar(montevideo);
await armar("municipios-montevideo", montevideo, capital, altoDe(montevideo, capital), 0);
