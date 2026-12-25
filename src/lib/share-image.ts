// Exportar tarjetas de gráficos como imagen PNG, del lado del cliente.
// Estrategia: se clona la tarjeta fuera de pantalla (la página no parpadea),
// se le quita lo interactivo ([data-no-export]), se revela el contenido solo
// de exportación ([data-export-only] + hidden) y se agrega un pie de marca
// con la URL del sitio. La imagen siempre viaja con título y fuente porque
// la tarjeta ya los contiene (un gráfico nunca se publica suelto).

import { MARCA } from "@/lib/marca";
import { SITE_HOST } from "@/lib/site";

export { SITE_HOST };

export interface CapturedImage {
  dataUrl: string;
  blob: Blob;
}

/** Aire alrededor del contenido. En la página los gráficos van sueltos sobre el
 * fondo, sin tarjeta: en la imagen necesitan su margen. */
const AIRE = 24;
const FONDO = "#ffffff";
const SVG_NS = "http://www.w3.org/2000/svg";

/** Las formas de cada capa de mapa ya bajadas: el navegador las tiene guardadas. */
const shapeFiles = new Map<string, Promise<Document>>();
function shapeFile(url: string): Promise<Document> {
  let file = shapeFiles.get(url);
  if (!file) {
    file = fetch(url)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${url}: ${r.status}`))))
      .then((text) => new DOMParser().parseFromString(text, "image/svg+xml"));
    // Si falló, que el próximo intento la vuelva a pedir.
    file.catch(() => shapeFiles.delete(url));
    shapeFiles.set(url, file);
  }
  return file;
}

/** Lo que hace que una forma o un texto de SVG se vea como se ve. */
const SVG_LOOK = [
  "display",
  "visibility",
  "opacity",
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
  "paint-order",
  "vector-effect",
  "shape-rendering",
  "font-family",
  "font-size",
  "font-weight",
  "letter-spacing",
  "text-anchor",
  "dominant-baseline",
];
/** En los resultados electorales, el alto de cada barra también sale de la hoja de estilos. */
const BAR_LOOK = [...SVG_LOOK, "y", "height"];

/**
 * html-to-image copia los SVG enteros, sin los estilos que les da la hoja de
 * estilos: las barras salían negras y el gráfico de línea, tapado. Acá cada
 * forma se lleva puesto lo suyo. Y los mapas dibujan cada territorio con <use> y
 * su forma está en otro archivo: en la imagen, cada <use> pasa a ser su trazo.
 */
async function bakeSvgs(root: HTMLElement): Promise<void> {
  // Primero se lee todo y después se escribe: intercalado, el navegador
  // recalcula los estilos de la tarjeta por cada forma del mapa.
  const looks = [...root.querySelectorAll<SVGElement>("svg *")].map((node) => {
    const seen = getComputedStyle(node);
    const properties = node.localName === "rect" ? BAR_LOOK : SVG_LOOK;
    return { node, look: properties.map((p) => [p, seen.getPropertyValue(p)] as const) };
  });
  for (const { node, look } of looks) {
    let target = node;
    const [url, id] = node.localName === "use" ? (node.getAttribute("href") ?? "").split("#") : [];
    const d = url && id ? (await shapeFile(url)).getElementById(id)?.getAttribute("d") : null;
    if (d) {
      target = document.createElementNS(SVG_NS, "path");
      target.setAttribute("d", d);
      node.replaceWith(target);
    }
    for (const [property, value] of look) if (value) target.style.setProperty(property, value);
  }
}

/** Una lista desplegable no se puede abrir en una imagen: queda escrito lo elegido.
 * Se lee del original, porque al clonar vuelve a la opción del principio. */
function writeSelects(card: HTMLElement, clone: HTMLElement): void {
  const originals = card.querySelectorAll("select");
  clone.querySelectorAll("select").forEach((select, i) => {
    const chosen = document.createElement("b");
    chosen.textContent = originals[i].selectedOptions[0]?.text ?? "";
    select.replaceWith(chosen);
  });
}

/** data:URL → Blob sin fetch (fetch a data: está bloqueado por la CSP). */
function dataUrlToBlob(dataUrl: string): Blob {
  const [head, body] = dataUrl.split(",");
  const mime = /data:(.*?);base64/.exec(head)?.[1] ?? "image/png";
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/** Pie de marca que solo existe en la imagen exportada (estilos en línea). */
function buildBrandFooter(): HTMLElement {
  const footer = document.createElement("div");
  footer.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;gap:12px;" +
    "margin-top:14px;padding-top:10px;border-top:1px solid #e0e5e9;";
  const brand = document.createElementNS(SVG_NS, "svg");
  brand.setAttribute("viewBox", MARCA.box.join(" "));
  brand.style.cssText = "display:block;width:109px;height:20px;overflow:visible;";
  for (const [d, color] of [
    [MARCA.nombre, BRAND_NAVY],
    [MARCA.dominio, "#4a75a0"],
  ]) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", color);
    brand.appendChild(path);
  }
  const url = document.createElement("span");
  url.style.cssText = "font-family:var(--font-body),system-ui,sans-serif;font-size:12px;color:#5c6874;";
  url.textContent = `Datos con fuente · ${SITE_HOST}`;
  footer.append(brand, url);
  return footer;
}

// El escaneo de @font-face sobre todas las hojas de estilo es lo más caro de
// la captura (~3 s la primera vez): se hace una sola vez por sesión.
let fontCssPromise: Promise<string> | null = null;

/**
 * Formato de salida:
 *  · "card" — la tarjeta tal cual, a 2× (para web, WhatsApp, documentos).
 *  · "tv"   — placa 1920×1080 (16:9) con la tarjeta centrada sobre fondo de
 *             marca, lista para entrar al aire o a una placa de informativo.
 */
export type ExportFormat = "card" | "tv";

const TV = { width: 1920, height: 1080 };
const BRAND_NAVY = "#1e3a5f";
const BRAND_CELESTE = "#7fa3c4";
const BRAND_CELESTE_SOFT = "#dde7f1";

/** Familia tipográfica real detrás de una variable CSS (next/font la genera). */
function fontStack(variable: string): string {
  const value =
    typeof document !== "undefined" ? getComputedStyle(document.body).getPropertyValue(variable).trim() : "";
  return `${value ? `${value}, ` : ""}system-ui, sans-serif`;
}

/** Dibuja la tarjeta centrada sobre una placa 16:9 con la marca. */
function composeTvPlate(img: HTMLImageElement, cardWidth: number, cardHeight: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = TV.width;
  canvas.height = TV.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas no disponible");

  ctx.fillStyle = BRAND_NAVY;
  ctx.fillRect(0, 0, TV.width, TV.height);

  const margin = 64;
  const top = 128;
  const bottom = 96;
  const boxW = TV.width - margin * 2;
  const boxH = TV.height - top - bottom;
  const scale = Math.min(boxW / cardWidth, boxH / cardHeight);
  const w = cardWidth * scale;
  const h = cardHeight * scale;
  const x = (TV.width - w) / 2;
  const y = top + (boxH - h) / 2;

  // Panel blanco y recto, como las láminas del sitio.
  ctx.fillStyle = FONDO;
  ctx.fillRect(x, y, w, h);

  // El SVG se redibuja al tamaño final (no se escala un bitmap): queda nítido.
  ctx.drawImage(img, x, y, w, h);

  // La marca, apoyada en y = 82 (el dibujo tiene la línea de base en cero).
  const k = 46 / 1000;
  ctx.save();
  ctx.translate(margin, 82);
  ctx.scale(k, k);
  ctx.fillStyle = "#ffffff";
  ctx.fill(new Path2D(MARCA.nombre));
  ctx.fillStyle = BRAND_CELESTE;
  ctx.fill(new Path2D(MARCA.dominio));
  ctx.restore();

  const body = fontStack("--font-source-sans");
  ctx.textBaseline = "alphabetic";

  ctx.font = `400 26px ${body}`;
  ctx.fillStyle = BRAND_CELESTE_SOFT;
  ctx.fillText("Datos públicos con fuente, período y metodología a la vista", margin, TV.height - 44);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 26px ${body}`;
  ctx.fillText(SITE_HOST, TV.width - margin, TV.height - 44);
  ctx.textAlign = "left";

  return canvas;
}

/**
 * Captura una tarjeta como PNG: a 2× de resolución en formato "card", o como
 * placa 1920×1080 en formato "tv".
 * El clon se monta fijo fuera del viewport para que las hojas de estilo le
 * apliquen igual que al original, sin tocar ni mover la página real.
 */
export async function captureCard(
  card: HTMLElement,
  { format = "card" }: { format?: ExportFormat } = {},
): Promise<CapturedImage> {
  const { toSvg, getFontEmbedCSS } = await import("html-to-image");

  const clone = card.cloneNode(true) as HTMLElement;
  writeSelects(card, clone);
  clone.querySelectorAll("[data-no-export]").forEach((n) => n.remove());
  clone.querySelectorAll("[data-export-only]").forEach((n) => n.removeAttribute("hidden"));
  // --fondo es el color con que los números recortan la raya que pasa por atrás.
  clone.style.setProperty("--fondo", FONDO);
  clone.style.cssText += `;margin:0;width:100%;max-width:none;padding:${AIRE}px;background:${FONDO};`;
  // En la placa de TV la marca va en el fondo, no dentro de la tarjeta.
  if (format === "card") clone.appendChild(buildBrandFooter());

  const holder = document.createElement("div");
  holder.setAttribute("aria-hidden", "true");
  holder.style.cssText =
    `position:fixed;top:0;left:-200vw;width:${card.clientWidth + AIRE * 2}px;` + "z-index:-1;pointer-events:none;";
  holder.appendChild(clone);
  document.body.appendChild(holder);

  try {
    await bakeSvgs(clone);
    if (!fontCssPromise) fontCssPromise = getFontEmbedCSS(clone);
    const width = clone.offsetWidth;
    const height = clone.offsetHeight;
    const svgUrl = await toSvg(clone, {
      width,
      height,
      fontEmbedCSS: await fontCssPromise,
    });

    // Rasterizado propio (decode + canvas) en lugar del toPng de la librería:
    // toPng espera un requestAnimationFrame, que en una pestaña en segundo
    // plano no llega nunca y dejaría la captura colgada.
    const img = new Image();
    img.src = svgUrl;
    await img.decode();

    let canvas: HTMLCanvasElement;
    if (format === "tv") {
      canvas = composeTvPlate(img, width, height);
    } else {
      const scale = 2;
      canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas no disponible");
      ctx.fillStyle = FONDO;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // Safari a veces dibuja el primer intento sin las fuentes: repasar.
      if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
        await new Promise((r) => setTimeout(r, 150));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }
    }
    const dataUrl = canvas.toDataURL("image/png");
    return { dataUrl, blob: dataUrlToBlob(dataUrl) };
  } finally {
    holder.remove();
  }
}

export function downloadImage(image: CapturedImage, filename: string): void {
  const a = document.createElement("a");
  a.href = image.dataUrl;
  a.download = `${filename}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function canCopyImage(): boolean {
  return typeof navigator !== "undefined" && Boolean(navigator.clipboard) && typeof ClipboardItem !== "undefined";
}

export async function copyImage(image: CapturedImage): Promise<boolean> {
  if (!canCopyImage()) return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": image.blob })]);
    return true;
  } catch {
    return false;
  }
}

function asFile(image: CapturedImage, filename: string): File {
  return new File([image.blob], `${filename}.png`, { type: "image/png" });
}

export function canShareImage(image: CapturedImage, filename: string): boolean {
  if (typeof navigator === "undefined" || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [asFile(image, filename)] });
  } catch {
    return false;
  }
}

export async function shareImage(image: CapturedImage, filename: string, title: string): Promise<boolean> {
  try {
    await navigator.share({ files: [asFile(image, filename)], title });
    return true;
  } catch {
    // El usuario canceló la hoja de compartir o el navegador no la soporta.
    return false;
  }
}
