// Los mapas apuntan a su forma por id (/geo/<capa>.svg#<id>). Si falta una, el
// territorio desaparece sin ningún error: por eso se cuenta acá.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { departments, montevideoMunicipalities, municipalTerritories } from "../src/data/territories.ts";

const layers = {
  departamentos: departments,
  municipios: municipalTerritories,
  "municipios-montevideo": montevideoMunicipalities,
};

for (const [layer, territories] of Object.entries(layers)) {
  test(`la capa ${layer} tiene la forma de cada territorio`, () => {
    const svg = readFileSync(new URL(`../public/geo/${layer}.svg`, import.meta.url), "utf8");
    const missing = territories.filter(
      (t) => !new RegExp(`id="${t.id}"[^>]* d="M|d="M[^"]*"[^>]* id="${t.id}"`).test(svg),
    );
    assert.deepEqual(
      missing.map((t) => t.name),
      [],
    );
  });
}
