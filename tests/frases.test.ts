// Las frases que acompañan a cada número. El error que importa es que digan otra
// cosa que el dato: acá se prueban con los valores publicados, no con inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { activeIndicators } from "../src/data/dictionary.ts";
import { allObservations } from "../src/data/observations/index.ts";
import {
  amount,
  change,
  endsSentence,
  evenAmount,
  inWords,
  labelText,
  longPeriod,
  marginOf,
  noDash,
  periodRange,
  quarterPeriod,
  sentence,
  shortLabel,
  shortPeriod,
  withUnit,
  yearsBefore,
} from "../src/lib/frases.ts";

const pct = { slug: "desempleo", unit: "%", decimals: 1 };
const years = { slug: "esperanza-de-vida", unit: "años", decimals: 1 };
const people = { slug: "poblacion", unit: "personas", decimals: 0 };
const firms = { slug: "mipymes", unit: "empresas", decimals: 0 };
const pesos = { slug: "dolar", unit: "pesos", decimals: 2 };

test("todos los indicadores activos tienen su frase, con cada valor publicado", () => {
  for (const i of activeIndicators) {
    const values = allObservations.filter((o) => o.indicatorId === i.id && o.value !== null).map((o) => o.value!);
    assert.ok(values.length > 0, `${i.slug} no tiene datos`);
    for (const v of values) {
      const s = sentence(i, v);
      assert.ok(s, `falta escribir la frase de "${i.slug}" en src/lib/frases.ts`);
      assert.match(s, /^[A-ZÁÉÍÓÚÑ\d].*\.$/, s);
      assert.doesNotMatch(s, /undefined|NaN|Infinity|--|[—–]|\d\.\d{1,2}(\D|$)/, s);
    }
  }
});

test("ninguna frase opina: describe", () => {
  for (const i of activeIndicators) {
    assert.doesNotMatch(sentence(i, 10) ?? "", /mejor|peor|lament|alarm|record|récord/i, i.slug);
  }
});

test("el redondeo en palabras no se va del número", () => {
  const cases: [number, string][] = [
    [7.1, "7"],
    [7.3, "algo más de 7"],
    [7.5, "7 y medio"],
    [14.8, "casi 15"],
    [6.96, "7"],
    [0.5, "medio"],
    [7.4, "algo más de 7"],
    [34.4, "algo más de 34"],
  ];
  for (const [v, text] of cases) assert.equal(inWords(v), text, String(v));
});

test("singular y plural", () => {
  assert.equal(sentence({ ...pct, slug: "pobreza" }, 1), "De cada 100 personas, 1 vive en la pobreza.");
  assert.equal(sentence({ ...pct, slug: "pobreza" }, 14.8), "De cada 100 personas, casi 15 viven en la pobreza.");
});

test("subas y bajas se dicen como son", () => {
  assert.match(sentence({ ...pct, slug: "pib" }, -1.5)!, /1,5% menos/);
  assert.match(sentence({ ...pct, slug: "pib" }, 1.5)!, /1,5% más/);
  assert.match(sentence({ ...pct, slug: "salario-real" }, -0.4)!, /0,4% menos/);
  assert.match(sentence({ ...pct, slug: "inflacion" }, 5.04)!, /\$\u00a0105,04/);
});

test("el cambio entre dos fechas", () => {
  assert.equal(change(pct, 7.3, 6.9), "bajó 0,4 puntos porcentuales");
  assert.equal(change(pct, 6, 7), "subió 1 punto porcentual");
  assert.equal(change(pct, 7, 7), "no cambió");
  // 0,1 + 0,2 no da 0,3 en la máquina: sin redondear, "subió 0" en vez de "no cambió".
  assert.equal(change(pct, 0.1 + 0.2, 0.3), "no cambió");
  assert.equal(change(years, 77, 78), "subió 1 año");
  assert.equal(change(people, 200, 150), "bajó 25%");
  assert.equal(change(firms, 0, 5), "subió 5", "desde cero no hay porcentaje");
});

test("cada número con su unidad", () => {
  assert.equal(amount(pct, 6.9), "6,9%");
  assert.equal(amount(pesos, 41.3), "$\u00a041,30");
  assert.equal(amount({ slug: "pib-per-capita", unit: "USD", decimals: 0 }, 25216), "US$\u00a025.216");
  assert.equal(amount(years, 77.4), "77,4 años");
  assert.equal(amount(years, 77.4, true), "77,4");
  assert.equal(withUnit(firms, 82), "82 empresas");
  assert.equal(withUnit(pct, 6), "6%");
  assert.equal(evenAmount(pct, 6), "6,0%");
});

test("los períodos, cortos y para meter en una frase", () => {
  const cases: [string, string, string][] = [
    ["2026", "2026", "2026"],
    ["2026-09", "set 2026", "setiembre de 2026"],
    ["2026-Q3", "3er trim. 2026", "el tercer trimestre de 2026"],
    ["2026-S1", "1er sem. 2026", "el primer semestre de 2026"],
    ["2026-12-04", "4 dic 2026", "4 de diciembre de 2026"],
  ];
  for (const [p, short, long] of cases) {
    assert.equal(shortPeriod(p), short);
    assert.equal(longPeriod(p), long);
  }
  assert.equal(periodRange("2024-S1", "2026-S1"), "del primer semestre de 2024 al primer semestre de 2026");
  assert.equal(periodRange("2024-01", "2026-11"), "de enero de 2024 a noviembre de 2026");
  assert.equal(quarterPeriod("2026-Q3"), "T3 26");
  assert.equal(yearsBefore("2026-S1", 2), "2024-S1");
});

test("ningún período publicado se escribe a medias", () => {
  for (const p of new Set(allObservations.map((o) => o.period))) {
    assert.doesNotMatch(shortPeriod(p) + longPeriod(p), /undefined|NaN/, p);
  }
});

test("las etiquetas van detrás de la fuente, sin rayas ni mayúsculas sueltas", () => {
  assert.equal(labelText("Setiembre 2026"), "setiembre 2026");
  assert.equal(labelText("Censo 2023"), "Censo 2023");
  assert.equal(shortLabel("2025 (promedio anual)"), "2025");
  assert.equal(shortLabel("Desde julio 2026"), "julio 2026");
  assert.equal(noDash("uno — dos"), "uno, dos");
  assert.equal(noDash("2021–2023"), "2021-2023");
});

test("las dos puntas de una lista nombran a todos los empatados", () => {
  const ranked = ["Rivera", "Salto", "Flores", "Maldonado"].map((name) => ({ id: name, name }));
  const values = { Rivera: 28.1, Salto: 12, Flores: 6, Maldonado: 6 };
  assert.equal(endsSentence(pct, values, ranked), "En una punta, Rivera (28,1%). En la otra, Flores y Maldonado (6%).");
  const zeros = { Rivera: 28.1, a: 0, b: 0, c: 0, d: 0 };
  const many = ["Rivera", "a", "b", "c", "d"].map((name) => ({ id: name, name }));
  assert.match(endsSentence(pct, zeros, many), /4 departamentos con 0%/);
});

test("el margen de error se lee de la nota de la fuente", () => {
  assert.equal(marginOf({ notes: "Margen de error: ± 0,9 puntos porcentuales." }), 0.9);
  assert.equal(marginOf({ notes: "Sin margen publicado" }), undefined);
  assert.equal(marginOf({}), undefined);
  // Si la ingesta cambia la redacción, el corchete desaparecería del gráfico sin avisar.
  assert.ok(allObservations.some((o) => o.indicatorId.startsWith("pobreza") && marginOf(o) !== undefined));
});
