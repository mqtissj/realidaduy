// Las cuentas de los gráficos: ejes, rótulos y escalas.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  axisTicks,
  barScale,
  drawsAsColumns,
  lineExtreme,
  needsLightInk,
  startsAtZero,
  textWidth,
  yearLabels,
} from "../src/lib/grafico.ts";

test("los cortes del eje son redondos y cubren todos los datos", () => {
  assert.deepEqual(axisTicks(0, 10), [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(axisTicks(6.5, 9), [6.5, 7, 7.5, 8, 8.5, 9]);
  for (const [min, max] of [
    [6.51, 8.98],
    [-7.4, 11.2],
    [0, 3499451],
    [38.2, 41.3],
    [5, 5],
  ]) {
    const ticks = axisTicks(min, max);
    assert.ok(ticks[0] <= min && ticks[ticks.length - 1] >= max, `${min} a ${max}: ${ticks}`);
    assert.ok(ticks.length >= 2 && ticks.length <= 8, `${min} a ${max}: ${ticks.length} cortes`);
  }
});

test("el eje arranca en cero solo si la serie baja a la mitad o más", () => {
  assert.equal(startsAtZero([20, 6]), true);
  assert.equal(startsAtZero([9, 6.5]), false);
  assert.equal(startsAtZero([5, -2]), false, "con negativos el cero queda adentro");
});

test("los años de abajo no se pisan, no se repiten y el último siempre está", () => {
  const monthly = Array.from(
    { length: 35 },
    (_, k) => `${2024 + Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, "0")}`,
  );
  const annual = Array.from({ length: 60 }, (_, k) => String(1965 + k));
  for (const [periods, width] of [
    [monthly, 320],
    [annual, 320],
    [annual, 640],
  ] as const) {
    const labels = yearLabels([...periods], (k) => 30 + (k * (width - 40)) / (periods.length - 1), width).reverse();
    assert.equal(labels[labels.length - 1].text, periods[periods.length - 1].slice(0, 4));
    assert.equal(new Set(labels.map((l) => l.text)).size, labels.length);
    const w = textWidth("2026", 13);
    labels.forEach((l, k) => {
      assert.ok(l.x - w / 2 >= 0 && l.x + w / 2 <= width, `${l.text} se sale`);
      if (k) assert.ok(l.x - labels[k - 1].x >= w, `${labels[k - 1].text} y ${l.text} se pisan`);
    });
  }
});

test("las barras arrancan en cero, salvo la esperanza de vida, que escribe su escala", () => {
  assert.deepEqual(barScale("%", [6, 12.9]), { from: 0, max: 12.9 });
  assert.deepEqual(barScale("años", [74.2, 78.6]), { from: 73, max: 79, ends: ["73 años", "79 años"] });
});

test("pocas fechas o PIB: columnas", () => {
  assert.equal(drawsAsColumns("pobreza", 4), true);
  assert.equal(drawsAsColumns("desempleo", 35), false);
  assert.equal(drawsAsColumns("pib", 40), true);
});

test("por dónde pasa la línea entre dos puntos", () => {
  const line: [number, number][] = [
    [0, 10],
    [10, 0],
    [20, 10],
  ];
  assert.equal(lineExtreme(line, 5, 15, Math.min), 0);
  assert.equal(lineExtreme(line, 5, 15, Math.max), 5);
});

test("tinta clara sobre oscuro y oscura sobre claro", () => {
  assert.equal(needsLightInk("#1e3a5f"), true);
  assert.equal(needsLightInk("#dde7f1"), false);
  assert.equal(needsLightInk("#8fbfe8"), false);
});
