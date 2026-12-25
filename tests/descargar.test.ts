// La descarga de archivos grandes de la ingesta, contra un servidor local que
// se porta como catalogodatos.gub.uy en un mal día (corrida del 05/12/2026).
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { descargar, descargarTexto } from "../scripts/ingest/lib/descargar.mjs";

type Pedido = { rango?: string; siRango?: string };
let responder: (req: IncomingMessage, res: ServerResponse, n: number) => void;
let pedidos: Pedido[] = [];
let base = "";
let carpeta = "";

const servidor = createServer((req, res) => {
  pedidos.push({ rango: req.headers.range, siRango: req.headers["if-range"] as string | undefined });
  responder(req, res, pedidos.length);
});

before(async () => {
  await new Promise<void>((listo) => servidor.listen(0, "127.0.0.1", listo));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/datos.csv`;
  carpeta = await mkdtemp(path.join(tmpdir(), "descargar-"));
});
after(async () => {
  servidor.closeAllConnections();
  await new Promise((listo) => servidor.close(listo));
  await rm(carpeta, { recursive: true });
});
beforeEach(() => {
  pedidos = [];
});

const archivo = Buffer.from(Array.from({ length: 20_000 }, (_, i) => `fila ${i};ñandú\n`).join(""));
const rapido = { esperasMs: [1, 1, 1], sinDatosMs: 200 };

/** Manda `contenido` desde el rango pedido y corta la conexión después de `tope` bytes. */
function mandar(req: IncomingMessage, res: ServerResponse, contenido: Buffer, etag: string, tope = Infinity) {
  const pide = /^bytes=(\d+)-$/.exec(req.headers.range ?? "");
  const vigente = !req.headers["if-range"] || req.headers["if-range"] === etag;
  const desde = pide && vigente ? Number(pide[1]) : 0;
  const cuerpo = contenido.subarray(desde);
  res.writeHead(desde > 0 ? 206 : 200, {
    etag,
    "content-length": cuerpo.length,
    ...(desde > 0 && { "content-range": `bytes ${desde}-${contenido.length - 1}/${contenido.length}` }),
  });
  if (cuerpo.length <= tope) res.end(cuerpo);
  else res.write(cuerpo.subarray(0, tope), () => setTimeout(() => res.destroy(), 20));
}

test("si el servidor corta, sigue desde donde quedó y el archivo queda idéntico", async () => {
  responder = (req, res) => mandar(req, res, archivo, '"v1"', 100_000);
  const destino = path.join(carpeta, "cortes.csv");
  await descargar(base, destino, rapido);
  assert.ok((await readFile(destino)).equals(archivo));
  assert.ok(pedidos.length > 2, `${pedidos.length} pedidos`);
  assert.deepEqual(pedidos[0], { rango: undefined, siRango: undefined });
  assert.match(pedidos[1].rango ?? "", /^bytes=[1-9]\d*-$/);
  assert.equal(pedidos[1].siRango, '"v1"');
  assert.equal(existsSync(`${destino}.parcial`), false);
});

test("si el archivo cambia en el medio, arranca de cero y no mezcla versiones", async () => {
  const nuevo = Buffer.from("otra versión del archivo\n".repeat(9_000));
  responder = (req, res, n) => (n === 1 ? mandar(req, res, archivo, '"v1"', 100_000) : mandar(req, res, nuevo, '"v2"'));
  const destino = path.join(carpeta, "cambio.csv");
  await descargar(base, destino, rapido);
  assert.ok((await readFile(destino)).equals(nuevo));
  assert.equal(pedidos.length, 2);
});

test("si el servidor se cuelga sin cerrar, corta y retoma", async () => {
  responder = (req, res, n) => {
    if (n > 1) return mandar(req, res, archivo, '"v1"');
    res.writeHead(200, { etag: '"v1"', "content-length": archivo.length });
    res.write(archivo.subarray(0, 50_000));
  };
  const destino = path.join(carpeta, "colgado.csv");
  await descargar(base, destino, rapido);
  assert.ok((await readFile(destino)).equals(archivo));
  assert.equal(pedidos.length, 2);
});

test("un 404 no se reintenta; un 503 sí, y si no afloja, falla sin dejar archivo", async () => {
  const destino = path.join(carpeta, "error.csv");
  responder = (_req, res) => res.writeHead(404).end();
  await assert.rejects(descargar(base, destino, rapido), /HTTP 404/);
  assert.equal(pedidos.length, 1);

  pedidos = [];
  responder = (_req, res) => res.writeHead(503).end();
  await assert.rejects(descargar(base, destino, rapido), /HTTP 503/);
  assert.equal(pedidos.length, rapido.esperasMs.length);
  assert.equal(existsSync(destino), false);
  assert.equal(existsSync(`${destino}.parcial`), false);
});

test("el tiempo total tiene un límite y el error dice cuánto llegó a bajar", async () => {
  responder = (req, res) => mandar(req, res, archivo, '"v1"', 1_000);
  const destino = path.join(carpeta, "lento.csv");
  await assert.rejects(
    descargar(base, destino, { ...rapido, limiteMs: 300 }),
    /No se pudo descargar .* MB bajados\)/
  );
  assert.equal(existsSync(destino), false);
});

test("un resto de otra corrida no se usa, y el texto llega sin BOM", async () => {
  const destino = path.join(carpeta, "bom.csv");
  await writeFile(`${destino}.parcial`, "basura de una corrida anterior");
  responder = (req, res) => mandar(req, res, Buffer.from("\uFEFFdepto;votos\nSalto;1\n"), '"v1"');
  assert.equal(await descargarTexto(base, destino, rapido), "depto;votos\nSalto;1\n");
  assert.equal(pedidos[0].rango, undefined);
});
