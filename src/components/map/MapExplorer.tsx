"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import ShareButton from "@/components/share/ShareButton";
import ChoroplethMap, { type MapEntry } from "@/components/map/ChoroplethMap";
import { CategoricalLegend, SequentialLegend } from "@/components/map/MapLegend";
import TerritoryTable from "@/components/map/TerritoryTable";
import { PartyBadge } from "@/components/ui/Badge";
import DataTable from "@/components/ui/DataTable";
import Fold from "@/components/ui/Fold";
import { CONJUNTO_ELECCIONES_2025 } from "@/data/catalogo";
import type { TerritoryCard, TerritoryMetric } from "@/lib/data/charts";
import { legendFormat } from "@/lib/format";
import { withUnit } from "@/lib/frases";
import { quantileScale } from "@/lib/scale";
import type { MapFrame } from "@/lib/shapes";

/** El modo que pinta con el color del partido que gobierna. Los demás son el slug de un indicador. */
const GOVERNMENT = "gobierno";

export default function MapExplorer({
  territories,
  metrics,
  frame,
  backdrop,
  profileBase,
  mapTitle,
  defaultMode = "poblacion",
  showCodes = true,
}: {
  territories: TerritoryCard[];
  metrics: TerritoryMetric[];
  frame: MapFrame;
  /** Capa de contexto no interactiva bajo el mapa (ver ChoroplethMap). */
  backdrop?: MapFrame;
  /** De acá cuelga la página de cada territorio, si tiene. */
  profileBase?: string;
  mapTitle: string;
  defaultMode?: string;
  showCodes?: boolean;
}) {
  const [mode, setMode] = useState(defaultMode);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);

  const municipal = territories[0].level === "municipio";
  const noun = municipal ? "municipio" : "departamento";
  const metric = mode === GOVERNMENT ? undefined : metrics.find((m) => m.slug === mode);
  const selected = territories.find((t) => t.id === selectedId);
  const scale = metric && quantileScale(Object.values(metric.values));
  const title = metric ? `${metric.name}, ${metric.source.when}` : "Partido de gobierno (2025)";
  const sourceOf = (m: TerritoryMetric, id: string) => m.sources[m.origin[id] ?? 0];

  const entries: Record<string, MapEntry> = {};
  for (const t of territories) {
    const v = metric?.values[t.id];
    entries[t.id] = metric
      ? {
          label: t.name,
          fill: v === undefined ? "var(--color-line)" : scale!.fillFor(v),
          sublabel: v === undefined ? "Sin dato" : `${withUnit(metric, v)} (${sourceOf(metric, t.id).when})`,
        }
      : {
          label: t.name,
          fill: t.government?.color ?? "var(--color-line)",
          sublabel: t.government ? `Gobierno: ${t.government.party}` : "Sin dato",
        };
  }

  const close = () => {
    // El foco vuelve al territorio, que es de donde salió: si no, se pierde al principio de la página.
    mapRef.current?.querySelector<SVGGElement>(`.terr[data-dep="${selectedId}"]`)?.focus({ preventScroll: true });
    setSelectedId(null);
  };

  return (
    <div className="mapa-g">
      <div>
        <div role="group" aria-label="Elegir qué mostrar en el mapa" className="seg modos">
          {[...metrics.map((m) => [m.slug, m.shortName]), [GOVERNMENT, "Gobierno"]].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}>
              {label}
            </button>
          ))}
        </div>

        <div data-share-card ref={mapRef}>
          <div className="mt-4 flex justify-end" data-no-export>
            <ShareButton filename={`mapa-${mode}`} title={title} />
          </div>
          <p hidden data-export-only className="h-ch font-display font-bold">
            {title}
          </p>
          <ChoroplethMap
            frame={frame}
            backdrop={backdrop}
            entries={entries}
            selectedId={selectedId}
            onSelect={setSelectedId}
            title={mapTitle}
            showCodes={showCodes}
          />
          {metric ? (
            <SequentialLegend breaks={scale!.breaks} format={legendFormat(metric.unit, metric.decimals)} title={title} />
          ) : (
            <CategoricalLegend title={title} items={partiesOf(territories)} />
          )}
          <p className="fuente">
            Fuente:{" "}
            {metric ? (
              metric.sources.map((s, k) => (
                <span key={s.href}>
                  {k ? "; " : null}
                  <a href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.dataset ? `${s.name}, “${s.dataset}”` : s.name}
                  </a>
                  {metric.sources.length > 1 ? ` (${s.territories} ${noun}s)` : null}
                </span>
              ))
            ) : (
              <a href={CONJUNTO_ELECCIONES_2025} target="_blank" rel="noopener noreferrer">
                Corte Electoral, elecciones departamentales y municipales de mayo de 2025
              </a>
            )}
          </p>
        </div>

        <Fold summary="Ver los datos del mapa en una tabla">
          {metric ? (
            <TerritoryTable
              metric={metric}
              places={territories}
              population={metrics.find((m) => m.slug === "poblacion")?.values}
              profileBase={profileBase}
              noun={municipal ? "Municipio" : "Departamento"}
            />
          ) : (
            <DataTable
              showCaption
              tall={territories.length > 25}
              caption={`Partido de gobierno de cada ${noun}, 2025.`}
              head={[
                municipal ? "Municipio" : "Departamento",
                "Partido de gobierno",
                municipal ? "Alcalde o alcaldesa" : "Intendente",
              ]}
              textColumns={[1, 2]}
              rows={[...territories]
                .sort((a, b) => a.name.localeCompare(b.name, "es"))
                .map((t) => ({
                  key: t.id,
                  cells: [
                    t.name,
                    t.government ? (
                      <PartyBadge key="p" color={t.government.color} name={t.government.party} />
                    ) : (
                      "sin dato"
                    ),
                    t.government?.elected ?? "sin dato",
                  ],
                }))}
            />
          )}
        </Fold>
        <p className="fuente ayuda">
          Con teclado: Tab recorre los {noun}s, Enter o Espacio elige y Escape cierra el cartel. El enlace “Saltar el
          mapa” aparece al empezar.
        </p>
        <p className="sr-only" aria-live="polite">
          {selected ? `${selected.name}: el resumen está después del mapa.` : ""}
        </p>
      </div>

      {selected ? (
        <aside key={selected.id} className="resumen" aria-label={`Detalle de ${selected.name}`}>
          <div className="res-t">
            <div>
              <h2>{selected.name}</h2>
              {selected.capital ? <p>Capital: {selected.capital}</p> : null}
            </div>
            <button type="button" onClick={close} aria-label={`Cerrar el detalle de ${selected.name}`}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" />
              </svg>
            </button>
          </div>
          <dl>
            <div className="res-g">
              <dt>{municipal ? "Gobierno municipal" : "Gobierno departamental"}</dt>
              <dd>
                {selected.government ? (
                  <>
                    <PartyBadge color={selected.government.color} name={selected.government.party} />{" "}
                    {selected.government.elected ? <b>{selected.government.elected}</b> : null}
                  </>
                ) : (
                  "Sin dato"
                )}
              </dd>
            </div>
            {metrics
              .filter((m) => m.values[selected.id] !== undefined)
              .map((m) => {
                const s = sourceOf(m, selected.id);
                return (
                  <div key={m.slug}>
                    <dt>{m.name}</dt>
                    <dd>
                      <b>{withUnit(m, m.values[selected.id])}</b>
                      <small>
                        {s.when}, {s.name}
                      </small>
                    </dd>
                  </div>
                );
              })}
          </dl>
          {municipal ? (
            <p className="fuente">
              Empleo, ingreso y pobreza salen de la Encuesta Continua de Hogares, que llega hasta el departamento.
            </p>
          ) : null}
          {profileBase ? (
            <Link className="btn" href={`${profileBase}/${selected.slug}`}>
              Ver el perfil completo
            </Link>
          ) : null}
        </aside>
      ) : (
        <aside className="resumen vacio">
          <p>Tocá un {noun} del mapa para ver su resumen.</p>
        </aside>
      )}
    </div>
  );
}

/** Los partidos que gobiernan algún territorio, del que tiene más al que tiene menos. */
function partiesOf(territories: TerritoryCard[]): { color: string; label: string }[] {
  const seen = new Map<string, { color: string; label: string; count: number }>();
  for (const { government: g } of territories) {
    if (!g) continue;
    const entry = seen.get(g.partyId) ?? { color: g.color, label: g.party, count: 0 };
    entry.count++;
    seen.set(g.partyId, entry);
  }
  return [...seen.values()].sort((a, b) => b.count - a.count);
}
