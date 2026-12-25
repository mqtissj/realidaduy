import type { ReactNode } from "react";
import BarRows from "@/components/charts/BarRows";
import TimeChart from "@/components/charts/TimeChart";
import { MiniMap } from "@/components/map/Shapes";
import { getIndicator } from "@/data/dictionary";
import { countryData, groupData, placeMetric } from "@/lib/data/charts";
import { getTerritoryById } from "@/data/territories";
import { amount, evenAmount, seasonOf } from "@/lib/frases";

const WIDTH = 320;
const EXAMPLES = ["UY-PA", "UY-SA", "UY-MO"];
const SALTO = "UY-SA";

/**
 * Las formas que usa el sitio, cada una con un ejemplo de verdad: los dibujos salen
 * de los mismos componentes y de los datos de hoy, así que no quedan viejos.
 */
export default function ReadingGuide() {
  const inflation = getIndicator("inflacion")!;
  const poverty = getIndicator("pobreza-personas")!;
  const inflationSeries = countryData(inflation).fine!.points;
  const povertySeries = countryData(poverty).fine!.points;
  const place = placeMetric(poverty)!;
  const byAge = groupData(poverty).find((g) => g.dimension === "edad");
  const inSalto = place.values[SALTO];
  const sameSeason = povertySeries
    .filter((p) => seasonOf(p.period) === seasonOf(povertySeries.at(-1)!.period))
    .map(({ period, value }) => ({ period, value }));

  const forms: { name: string; text: string; drawing: ReactNode; example: string }[] = [
    {
      name: "Línea",
      text: "Para ver cómo viene un dato en el tiempo. Tiene escritos el primero, el último y las puntas. Si abajo está pintada, arranca en cero. Si no, está recortada para que se vea el movimiento.",
      drawing: (
        <TimeChart
          metric={inflation}
          points={inflationSeries}
          shape="chica"
          title="Ejemplo de línea: la inflación, mes a mes"
          height={124}
          baseWidth={WIDTH}
        />
      ),
      example: "Inflación interanual",
    },
    {
      name: "Barra",
      text: "Para comparar. Siempre arranca en cero: el doble de larga es el doble. La esperanza de vida no tiene sentido desde cero, así que lleva un punto sobre una escala.",
      drawing: (
        <BarRows
          rows={EXAMPLES.map((id) => ({ id, value: place.values[id] }))
            .sort((a, b) => b.value - a.value)
            .map(({ id, value }) => ({ name: getTerritoryById(id)!.name, value, text: amount(poverty, value) }))}
        />
      ),
      example: `Pobreza, ${place.source.when}`,
    },
    {
      name: "Mapa",
      text: "Para ubicar. Cinco tonos: cuanto más oscuro, más alto. En cada tono entran más o menos cuatro departamentos.",
      drawing: <MiniMap values={place.values} title="Ejemplo de mapa: la pobreza por departamento" />,
      example: `Pobreza, ${place.source.when}`,
    },
    {
      name: "La raya negra",
      text: "Es el valor de todo el país, o el total del grupo. Lo que la pasa está por arriba.",
      drawing: (
        <BarRows
          column
          rows={[{ name: "Salto", value: inSalto, text: amount(poverty, inSalto), tone: "hoy" }]}
          max={Math.max(inSalto, place.country!) * 1.1}
          reference={{ value: place.country!, label: `Uruguay ${amount(poverty, place.country!)}` }}
        />
      ),
      example: `Pobreza en Salto, ${place.source.when}`,
    },
    {
      name: "El corchete",
      text: "Es el margen de error que publicó la fuente. Cuanto más largo, menos preciso es el dato.",
      drawing: byAge ? (
        <BarRows
          column
          rows={byAge.groups.slice(0, 3).map((g) => ({
            name: g.label,
            value: g.value,
            margin: g.margin,
            text: evenAmount(poverty, g.value),
          }))}
        />
      ) : null,
      example: `Pobreza por edad, ${byAge?.source.when}`,
    },
    {
      name: "Azul y celeste",
      text: "Azul oscuro es el último dato. Celeste, lo de antes o lo que sirve para comparar.",
      drawing: (
        <TimeChart
          metric={poverty}
          points={sameSeason}
          shape="columnas"
          title="Ejemplo de colores: la pobreza en el mismo semestre de cada año"
          height={150}
          baseWidth={WIDTH}
        />
      ),
      example: "Pobreza, el mismo semestre de cada año",
    },
  ];

  return (
    <ul className="formas">
      {forms.map((f) => (
        <li key={f.name}>
          <div className="fo-d">{f.drawing}</div>
          <h2 className="h-ch">{f.name}</h2>
          <p>{f.text}</p>
          <p className="fuente">{f.example}</p>
        </li>
      ))}
    </ul>
  );
}
