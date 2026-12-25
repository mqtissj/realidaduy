import Link from "next/link";
import BarRows from "@/components/charts/BarRows";
import type { PlaceMetric } from "@/components/map/PlaceBlock";
import { amount, isCount, shortLabel } from "@/lib/frases";
import { barScale } from "@/lib/grafico";

/**
 * Un renglón de "dato por dato": el indicador, una barra por territorio y la raya
 * del país. Cada indicador tiene su escala: la barra entera es el territorio más
 * alto de todos, no solo de los que se ven.
 */
export default function FactRow({
  metric: m,
  territories,
  showCountry = false,
}: {
  metric: PlaceMetric;
  territories: { id: string; name: string; tone?: string }[];
  /** Escribe el valor del país al final. Con dos territorios no entra: queda la raya. */
  showCountry?: boolean;
}) {
  const country = isCount(m.unit) ? null : m.country;
  const { from, max } = barScale(m.unit, [...Object.values(m.values), ...(country === null ? [] : [country])]);
  const missing = territories.filter((t) => m.values[t.id] === undefined);
  return (
    <li>
      <Link className="da-n" href={`/indicadores/${m.slug}`}>
        {m.shortName}
        <small>
          {shortLabel(m.source.when)}
          {m.unit === "cada mil"
            ? ", cada 1.000 nacidos"
            : m.unit === "cada 100 mil"
              ? ", cada 100.000 personas"
              : from
                ? `, escala de ${from} a ${max} años`
                : ""}
        </small>
      </Link>
      <div className="min-w-0">
        <BarRows
          column
          rows={territories
            .filter((t) => m.values[t.id] !== undefined)
            .map((t) => ({
              key: t.id,
              name: t.name,
              value: m.values[t.id],
              text: amount(m, m.values[t.id], true),
              tone: t.tone,
            }))}
          from={from}
          max={max}
          reference={country === null ? undefined : { value: country }}
        />
        {missing.length ? <p className="fuente">Sin dato: {missing.map((t) => t.name).join(", ")}.</p> : null}
      </div>
      {showCountry ? <span className="da-p">{country === null ? "" : `País, ${amount(m, country)}`}</span> : null}
    </li>
  );
}
