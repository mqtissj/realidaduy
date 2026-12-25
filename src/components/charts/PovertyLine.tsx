"use client";

import { useState } from "react";
import DataTable from "@/components/ui/DataTable";
import Fold from "@/components/ui/Fold";
import { formatFree } from "@/lib/format";
import type { LineaPobrezaFila } from "@/data/observations/ine-pobreza";

type Region = "montevideo" | "interior";
type Tenure = "inquilinos" | "noInquilinos";

const TENURE: Record<Tenure, string> = { inquilinos: "alquila", noInquilinos: "no alquila" };
const REGION: Record<Region, string> = { montevideo: "Montevideo", interior: "el Interior" };
const COLUMNS: [Region, Tenure][] = [
  ["montevideo", "inquilinos"],
  ["montevideo", "noInquilinos"],
  ["interior", "inquilinos"],
  ["interior", "noInquilinos"],
];

const pesos = (n: number) => `$\u00a0${formatFree(n, 0)}`;
const people = (n: number) => (n === 1 ? "1 persona" : `${n} personas`);

/**
 * La línea de pobreza, contada para el hogar que uno elija: "Un hogar de 3
 * personas que alquila en Montevideo es pobre si le entran menos de…".
 */
export default function PovertyLine({
  rows,
  when,
  sourceUrl,
}: {
  rows: LineaPobrezaFila[];
  /** "junio de 2026" */
  when: string;
  sourceUrl: string;
}) {
  const [size, setSize] = useState(rows[0].personas);
  const [tenure, setTenure] = useState<Tenure>("inquilinos");
  const [region, setRegion] = useState<Region>("montevideo");
  const row = rows.find((r) => r.personas === size) ?? rows[0];

  return (
    <section className="ancho sec" aria-labelledby="linea-pobreza">
      <h2 id="linea-pobreza">¿Cuánta plata hace falta para no ser pobre?</h2>
      <p className="perillas grande">
        Un hogar de{" "}
        <select aria-label="Personas en el hogar" value={size} onChange={(e) => setSize(Number(e.target.value))}>
          {rows.map((r) => (
            <option key={r.personas} value={r.personas}>
              {people(r.personas)}
            </option>
          ))}
        </select>{" "}
        que{" "}
        <select aria-label="Si alquila" value={tenure} onChange={(e) => setTenure(e.target.value as Tenure)}>
          {Object.entries(TENURE).map(([k, t]) => (
            <option key={k} value={k}>
              {t}
            </option>
          ))}
        </select>{" "}
        en{" "}
        <select aria-label="Región" value={region} onChange={(e) => setRegion(e.target.value as Region)}>
          {Object.entries(REGION).map(([k, t]) => (
            <option key={k} value={k}>
              {t}
            </option>
          ))}
        </select>{" "}
        <span aria-live="polite">
          es pobre si le entran menos de <strong>{pesos(row[region][tenure])}</strong> por mes.
        </span>
      </p>
      <p className="lectura">
        La línea no crece en proporción al tamaño, porque varias personas comparten la vivienda y otros gastos.
      </p>
      <p className="fuente">
        <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
          INE, informe de pobreza
        </a>
        , metodología 2017, valores de {when}
      </p>
      <Fold summary="Ver todos los hogares en una tabla">
        <DataTable
          showCaption
          caption={`Línea de pobreza del hogar, en pesos por mes, ${when}.`}
          head={["Hogar de", ...COLUMNS.map(([r, t]) => `${r === "interior" ? "Interior" : "Montevideo"}, ${TENURE[t]}`)]}
          rows={rows.map((r) => ({
            key: String(r.personas),
            cells: [people(r.personas), ...COLUMNS.map(([region, tenure]) => pesos(r[region][tenure]))],
          }))}
        />
      </Fold>
    </section>
  );
}
