"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import BarRows from "@/components/charts/BarRows";
import ChoroplethMap, { type MapEntry } from "@/components/map/ChoroplethMap";
import { SequentialLegend } from "@/components/map/MapLegend";
import { useMovingRows } from "@/components/map/use-moving-rows";
import { legendFormat } from "@/lib/format";
import { amount, endsSentence, evenAmount, isCount, type Metric } from "@/lib/frases";
import { barScale } from "@/lib/grafico";
import { quantileScale } from "@/lib/scale";
import type { MapFrame } from "@/lib/shapes";

export interface PlaceMetric extends Metric {
  name: string;
  /** Cómo se llama en el botón que lo elige. */
  shortName: string;
  source: { name: string; href: string; when: string };
  /** Valor por departamento. El que no está, no tiene el dato. */
  values: Record<string, number>;
  country: number | null;
}

export interface Place {
  id: string;
  slug: string;
  name: string;
}

/**
 * Dónde más y dónde menos: el mapa y los 19 en orden, con el mismo color de un
 * lado y del otro. Tocar en uno marca en los dos. Con varios indicadores, al
 * cambiar de uno a otro cada departamento camina hasta su puesto nuevo.
 */
export default function PlaceBlock({
  frame,
  places,
  metrics,
  more,
  linkSource = true,
}: {
  frame: MapFrame;
  places: Place[];
  metrics: PlaceMetric[];
  /** Va al final de los botones: el enlace a los demás indicadores. */
  more?: ReactNode;
  /** El nombre del indicador lleva a su página (en la propia página, no). */
  linkSource?: boolean;
}) {
  const [slug, setSlug] = useState(metrics[0].slug);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const remember = useMovingRows(list, slug);

  const m = metrics.find((x) => x.slug === slug) ?? metrics[0];
  const scale = quantileScale(Object.values(m.values));
  const ranked = places.filter((p) => m.values[p.id] !== undefined).sort((a, b) => m.values[b.id] - m.values[a.id]);
  const missing = places.filter((p) => m.values[p.id] === undefined);
  // La raya del país va en tasas y promedios. En una cantidad sería la suma de los 19.
  const country = isCount(m.unit) ? null : m.country;
  const bars = barScale(m.unit, [...Object.values(m.values), ...(country === null ? [] : [country])]);

  const entries: Record<string, MapEntry> = {};
  for (const p of places) {
    const v = m.values[p.id];
    entries[p.id] = {
      fill: v === undefined ? "var(--color-line)" : scale.fillFor(v),
      label: p.name,
      sublabel: v === undefined ? "Sin dato" : `${amount(m, v)} (${m.source.when})`,
    };
  }

  return (
    <>
      {metrics.length > 1 ? (
        <div data-no-export className="fichas" role="group" aria-label="Elegí un indicador">
          {metrics.map((x) => (
            <button
              key={x.slug}
              type="button"
              aria-pressed={x.slug === slug}
              onClick={() => {
                remember();
                setSlug(x.slug);
              }}
            >
              {x.shortName}
            </button>
          ))}
          {more}
        </div>
      ) : null}
      {metrics.length > 1 ? (
        <p data-export-only hidden className="h-ch">
          {m.name} por departamento
        </p>
      ) : null}
      <div className="lugar">
        <div>
          <ChoroplethMap
            frame={frame}
            entries={entries}
            selectedId={selected}
            hoveredId={hovered}
            onSelect={setSelected}
            onHover={setHovered}
            title={`${m.name} en los 19 departamentos`}
          />
          <SequentialLegend
            breaks={scale.breaks}
            format={legendFormat(m.unit, m.decimals)}
            title={`${m.name}, ${m.source.when}`}
          />
          <p className="lectura" aria-live="polite">
            <Reading metric={m} ranked={ranked} country={country} selected={places.find((p) => p.id === selected)} />
          </p>
        </div>
        <div className="lu-orden" ref={list}>
          <BarRows
            className="orden"
            column
            label={`${m.name}, de mayor a menor`}
            rows={ranked.map((p) => ({
              key: p.id,
              name: p.name,
              value: m.values[p.id],
              text: evenAmount(m, m.values[p.id]),
              tone: `t${scale.toneFor(m.values[p.id])}`,
              href: `/departamentos/${p.slug}`,
              selected: p.id === selected,
              hovered: p.id === hovered,
            }))}
            {...bars}
            reference={
              country === null ? undefined : { value: country, label: `Uruguay ${amount(m, country, true)}` }
            }
            onHover={(id) => setHovered(id ?? null)}
          />
          {missing.length ? <p className="fuente">Sin dato: {missing.map((p) => p.name).join(", ")}.</p> : null}
        </div>
      </div>
      <p className="fuente">
        {linkSource ? (
          <>
            <Link href={`/indicadores/${m.slug}`}>{m.name}</Link>,{" "}
          </>
        ) : null}
        <a href={m.source.href} target="_blank" rel="noopener noreferrer">
          {m.source.name}
        </a>
        , {m.source.when}
      </p>
    </>
  );
}

/** La lectura en una frase: el elegido, o las dos puntas si no hay nadie elegido. */
function Reading({
  metric,
  ranked,
  country,
  selected,
}: {
  metric: PlaceMetric;
  ranked: Place[];
  country: number | null;
  selected?: Place;
}) {
  const at = (p: Place) => amount(metric, metric.values[p.id]);
  if (selected) {
    const k = ranked.indexOf(selected);
    if (k < 0) return <strong>{selected.name}: sin dato.</strong>;
    return (
      <>
        <strong>
          {selected.name}: {at(selected)}.
        </strong>{" "}
        Puesto {k + 1} de {ranked.length}, de mayor a menor.
        {country === null ? "" : ` En el país, ${amount(metric, country)}.`}{" "}
        <Link href={`/departamentos/${selected.slug}`}>Ver {selected.name}</Link>
      </>
    );
  }
  return <>{endsSentence(metric, metric.values, ranked)}</>;
}
