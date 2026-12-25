"use client";

import { useMemo, useState } from "react";
import BarRows from "@/components/charts/BarRows";
import AllMetrics from "@/components/compare/AllMetrics";
import SingleMetric from "@/components/compare/SingleMetric";
import LocationMap from "@/components/map/LocationMap";
import type { TerritoryCard, TerritoryMetric } from "@/lib/data/charts";
import { amount } from "@/lib/frases";
import type { MapFrame } from "@/lib/shapes";

/** Cada lugar tiene su color, el mismo en el selector, en el mapa y en las barras. */
const TONES = ["hoy", "otro", undefined];
const LABELS = ["Un territorio", "El otro", "Un tercero, si querés"];

const VIEWS = [
  { id: "todos", name: "Todos los datos" },
  { id: "uno", name: "Un indicador" },
] as const;
type View = (typeof VIEWS)[number]["id"];

export type Compared = TerritoryCard & { tone?: string };

/** El departamento de un municipio: para marcarlo cuando el mapa es el del país. */
const departmentOf = (id: string) => id.slice(0, 5);

export default function CompareTool({
  territories,
  metrics: allMetrics,
  initial,
  country,
  montevideo,
}: {
  territories: TerritoryCard[];
  metrics: TerritoryMetric[];
  /** Slugs. El tercero puede estar vacío. */
  initial: [string, string, string];
  country: MapFrame;
  montevideo: MapFrame;
}) {
  const [picks, setPicks] = useState<string[]>(initial);
  const [view, setView] = useState<View>("todos");
  const [slug, setSlug] = useState("poblacion");

  const chosen: Compared[] = picks.flatMap((pick, k) => {
    const t = territories.find((x) => x.slug === pick);
    return t ? [{ ...t, tone: TONES[k] }] : [];
  });
  const names = new Intl.ListFormat("es-UY").format(chosen.map((t) => t.name));
  const levels = [...new Set(chosen.map((t) => t.level))].join(" ");

  // La escala de cada barra sale de los territorios del mismo nivel: entre dos
  // municipios, Montevideo entero no tiene nada que hacer.
  const metrics = useMemo(() => {
    const inLevel = new Set(territories.filter((t) => levels.includes(t.level)).map((t) => t.id));
    return allMetrics.map((m) => ({
      ...m,
      values: Object.fromEntries(Object.entries(m.values).filter(([id]) => inLevel.has(id))),
    }));
  }, [allMetrics, territories, levels]);
  const population = metrics.find((m) => m.slug === "poblacion");

  const pick = (k: number, value: string) => {
    const next = [...picks];
    // Elegir el que ya está en el otro lado los da vuelta.
    const repeated = value ? picks.indexOf(value) : -1;
    if (repeated >= 0) next[repeated] = picks[k];
    next[k] = value;
    setPicks(next);
    // La dirección queda lista para mandar.
    const query = new URLSearchParams(["a", "b", "c"].flatMap((key, i) => (next[i] ? [[key, next[i]]] : [])));
    window.history.replaceState(null, "", `?${query}`);
  };

  // Pestañas: las flechas cambian de vista.
  const onTabKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = view === "todos" ? "uno" : "todos";
    setView(next);
    document.getElementById(`vista-${next}`)?.focus();
  };

  const onlyMunicipalities = chosen.every((t) => t.level === "municipio");
  return (
    <>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <div className="cmp-g">
          <div>
            <h1 id="titulo">{names}</h1>
            <p className="sr-only" aria-live="polite">
              Comparando {names}
            </p>
            <div className="mandos">
              {LABELS.map((label, k) => (
                <label key={label} className={`elegir cmp-${"abc"[k]}`}>
                  <span>{label}</span>
                  <select
                    value={picks[k]}
                    onChange={(e) => pick(k, e.target.value)}
                    className={picks[k] ? undefined : "vacio"}
                  >
                    {k === 2 ? <option value="">Ninguno</option> : null}
                    <Options territories={territories} disabled={k === 2 ? picks.slice(0, 2) : []} />
                  </select>
                </label>
              ))}
            </div>
            {population ? (
              <>
                <BarRows
                  className="pareja"
                  column
                  rows={chosen.map((t) => ({
                    key: t.id,
                    name: t.name,
                    value: population.values[t.id],
                    text: amount(population, population.values[t.id]),
                    tone: t.tone,
                  }))}
                />
                <p className="fuente">
                  Personas, {population.source.when}. {population.source.name}
                </p>
              </>
            ) : null}
          </div>
          <LocationMap
            frame={onlyMunicipalities ? montevideo : country}
            marked={onlyMunicipalities ? chosen : chosen.map((t) => ({ id: departmentOf(t.id), name: t.name }))}
          />
        </div>
      </section>

      <div className="ancho sec junto">
        <div className="seg" role="tablist" aria-label="Forma de comparar">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              id={`vista-${v.id}`}
              type="button"
              role="tab"
              aria-selected={view === v.id}
              aria-controls="comparacion"
              tabIndex={view === v.id ? 0 : -1}
              onClick={() => setView(v.id)}
              onKeyDown={onTabKey}
            >
              {v.name}
            </button>
          ))}
        </div>
        <div id="comparacion" role="tabpanel" aria-labelledby={`vista-${view}`} className="mt-7">
          {view === "todos" ? (
            <AllMetrics chosen={chosen} metrics={metrics} />
          ) : (
            <SingleMetric chosen={chosen} metrics={metrics} slug={slug} onPick={setSlug} names={names} />
          )}
        </div>
      </div>
    </>
  );
}

function Options({ territories, disabled }: { territories: TerritoryCard[]; disabled: string[] }) {
  const group = (level: TerritoryCard["level"], label: string) => (
    <optgroup label={label}>
      {territories
        .filter((t) => t.level === level)
        .sort((a, b) => a.name.localeCompare(b.name, "es"))
        .map((t) => (
          <option key={t.id} value={t.slug} disabled={disabled.includes(t.slug)}>
            {t.name}
          </option>
        ))}
    </optgroup>
  );
  return (
    <>
      {group("departamento", "Departamentos")}
      {group("municipio", "Municipios de Montevideo")}
    </>
  );
}
