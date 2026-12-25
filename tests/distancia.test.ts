import { test } from "node:test";
import assert from "node:assert/strict";
import { furthestFromCountry } from "../src/lib/distancia.ts";

const metric = (name: string, here: number, over = {}) => ({
  name,
  unit: "%",
  period: "2025",
  country: 10 as number | null,
  values: { here, a: 9, b: 10, c: 11 } as Record<string, number>,
  ...over,
});
const names = (list: { name: string }[]) => list.map((m) => m.name);

test("primero lo que está más lejos del país, para cualquiera de los dos lados", () => {
  // Con otra dispersión, la misma distancia en puntos pesa menos.
  const spread = metric("muy disperso", 14, { values: { here: 14, a: 0, b: 20, c: 30 } });
  assert.deepEqual(names(furthestFromCountry([spread, metric("abajo", 4)], "here")), ["abajo", "muy disperso"]);
});

test("quedan afuera las cantidades, los datos viejos, lo que no se aparta y lo que no tiene dato", () => {
  const out = [
    metric("cantidad", 90, { unit: "personas" }),
    metric("censo viejo", 90, { period: "2011" }),
    metric("casi igual", 10.9),
    metric("sin país", 90, { country: null }),
    metric("sin dato", 90, { values: { a: 9, b: 10 } }),
  ];
  assert.deepEqual(furthestFromCountry(out, "here"), []);
});
