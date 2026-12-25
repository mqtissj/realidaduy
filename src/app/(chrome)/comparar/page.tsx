import type { Metadata } from "next";
import CompareTool from "@/components/compare/CompareTool";
import { departments, montevideoMunicipalities } from "@/data/territories";
import { territoryCards, territoryMetrics } from "@/lib/data/charts";
import { mapFrame } from "@/lib/geo";

export const metadata: Metadata = {
  title: "Compará territorios",
  description:
    "Dos o tres departamentos de Uruguay, o municipios de Montevideo, lado a lado: todos los datos juntos o uno por vez, contra el país y con su fuente.",
};

const TERRITORIES = [...departments, ...montevideoMunicipalities];
const CARDS = territoryCards(TERRITORIES);
const METRICS = territoryMetrics(TERRITORIES);

type Params = Partial<Record<"a" | "b" | "c" | "nivel", string | string[]>>;

/** Los territorios de la dirección (?a=salto&b=paysandu). Lo que no existe se ignora y, si falta, se completa. */
function chosenFrom({ a, b, c, nivel }: Params): [string, string, string] {
  const asked = [a, b, c].filter((x) => CARDS.some((t) => t.slug === x)) as string[];
  const start = nivel === "municipio" ? ["ch", "f"] : ["salto", "paysandu"];
  const [first, second] = [...new Set([...asked, ...start])];
  return [first, second, [...new Set(asked)][2] ?? ""];
}

export default async function CompararPage({ searchParams }: { searchParams: Promise<Params> }) {
  return (
    <CompareTool
      territories={CARDS}
      metrics={METRICS}
      initial={chosenFrom(await searchParams)}
      country={mapFrame("departamentos")}
      montevideo={mapFrame("municipios-montevideo")}
    />
  );
}
