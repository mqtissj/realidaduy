// En qué se aparta un departamento del resto del país.

import { yearOf } from "./frases.ts";

interface Comparable {
  unit: string;
  period: string;
  values: Record<string, number>;
  country: number | null;
}

/** Con datos más viejos (los censales de 2011) se diría cómo era, no cómo es. */
const SINCE = "2022";
/** Menos de un punto porcentual no es apartarse. */
const MIN_GAP = 1;

/**
 * Los indicadores donde el departamento está más lejos del país, del más lejano al
 * menos. La distancia se mide en desvíos entre los 19, así un punto de desempleo y
 * uno de pobreza se pueden comparar. Solo porcentajes: el resto depende del tamaño.
 */
export function furthestFromCountry<T extends Comparable>(metrics: T[], id: string): T[] {
  return metrics
    .flatMap((m) => {
      const v = m.values[id];
      if (m.unit !== "%" || m.country === null || v === undefined || yearOf(m.period) < SINCE) return [];
      const gap = Math.abs(v - m.country);
      if (gap < MIN_GAP) return [];
      const all = Object.values(m.values);
      const mean = all.reduce((a, b) => a + b, 0) / all.length;
      const deviation = Math.sqrt(all.reduce((a, b) => a + (b - mean) ** 2, 0) / all.length);
      return [{ m, distance: gap / deviation }];
    })
    .sort((a, b) => b.distance - a.distance)
    .map((x) => x.m);
}
