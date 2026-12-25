import Link from "next/link";
import MetricSheet from "@/components/charts/MetricSheet";
import RunoffVotes, { runoffGap, runoffTurnout } from "@/components/elections/RunoffVotes";
import TimeChart from "@/components/charts/TimeChart";
import DepartmentList from "@/components/map/DepartmentList";
import HeroMap from "@/components/map/HeroMap";
import PlaceBlock from "@/components/map/PlaceBlock";
import ShareButton from "@/components/share/ShareButton";
import { activeIndicators, getIndicator } from "@/data/dictionary";
import { getHistorySeries, getObservations } from "@/lib/data";
import { countryData, departmentData, placeMetric, places } from "@/lib/data/charts";
import { formatFree } from "@/lib/format";
import { yearOf } from "@/lib/frases";
import { mapFrame } from "@/lib/geo";

/** Los seis botones de "¿Dónde más y dónde menos?". */
const PLACE_IDS = [
  "pobreza-personas",
  "informalidad",
  "tasa-desempleo",
  "esperanza-vida",
  "homicidios-100k",
  "ingreso-medio-hogar",
];

const map = mapFrame("departamentos");

export default function Home() {
  const placeMetrics = PLACE_IDS.map((id) => placeMetric(getIndicator(id)!)!);
  const byDepartment = activeIndicators.filter((i) => departmentData(i)).length;
  return (
    <>
      <section className="hero" aria-labelledby="titulo">
        <div className="ancho hero-g">
          <div>
            <h1 id="titulo">Uruguay, en datos.</h1>
            <p className="bajada">
              La realidad política, económica y social del país, con datos públicos verificables: cada cifra
              muestra su fuente y su metodología.
            </p>
            <p className="botones">
              <Link className="btn claro" href="/mapa">
                Explorá el mapa
              </Link>
              <Link className="btn linea-clara" href="/elecciones">
                ¿Cómo votó Uruguay?
              </Link>
            </p>
          </div>
          <div className="hero-m">
            <HeroMap frame={map} names={Object.fromEntries(places.map((p) => [p.id, p.name]))} />
          </div>
        </div>
      </section>

      <section className="ancho sec" aria-labelledby="uruguay-hoy">
        <h2 id="uruguay-hoy">Uruguay hoy</h2>
        <ul className="mosaico">
          <MetricSheet indicatorId="pobreza-personas" columns={20} height={230} narrowHeight={190} />
          <MetricSheet indicatorId="tasa-desempleo" columns={28} height={230} narrowHeight={170} />
          <MetricSheet indicatorId="inflacion-interanual" columns={16} />
          <MetricSheet indicatorId="indice-medio-salarios" columns={16} />
          <MetricSheet indicatorId="dolar" columns={16} />
          <MetricSheet indicatorId="salario-minimo" columns={12} />
          <MetricSheet indicatorId="pib-variacion" columns={24} height={146} />
          <MetricSheet indicatorId="poblacion" columns={12} />
        </ul>
      </section>

      <section className="ancho sec" aria-labelledby="donde" data-share-card>
        <div className="titulo-g">
          <div>
            <h2 id="donde">¿Dónde más y dónde menos?</h2>
            <p className="intro">Los 19 departamentos en el mapa y en orden. La raya negra es el valor del país.</p>
          </div>
          <ShareButton filename="donde-mas-y-donde-menos" title="¿Dónde más y dónde menos?" />
        </div>
        <PlaceBlock
          frame={map}
          places={places}
          metrics={placeMetrics}
          more={<Link href="/mapa">Los {byDepartment} indicadores</Link>}
        />
      </section>

      <InfantMortality />

      <section className="ancho sec" aria-labelledby="balotaje" data-share-card>
        <div className="titulo-g">
          <h2 id="balotaje">El balotaje se definió por {runoffGap} votos</h2>
          <ShareButton filename="balotaje-2024" title={`El balotaje se definió por ${runoffGap} votos`} />
        </div>
        <RunoffVotes />
        <p className="lectura">Fue en noviembre de 2024. {runoffTurnout}</p>
        <p className="fuente">Corte Electoral, escrutinio definitivo</p>
        <p data-no-export>
          <Link className="btn mt-4" href="/elecciones">
            Ver el voto en cada departamento
          </Link>
        </p>
      </section>

      <section className="ancho sec" aria-labelledby="tu-departamento">
        <h2 id="tu-departamento">Buscá tu departamento</h2>
        <DepartmentList />
      </section>

      <WhereItComesFrom />
    </>
  );
}

/** Cincuenta años de un solo dato, con su primer y su último valor como título. */
function InfantMortality() {
  const indicator = getIndicator("mortalidad-infantil")!;
  const points = getHistorySeries(indicator.id, "UY").map((o) => ({ period: o.period, value: o.value! }));
  const first = points[0];
  const last = points[points.length - 1];
  const latest = countryData(indicator).latest!;
  const title = `En ${first.period}, ${formatFree(first.value, 0)} de cada mil bebés no llegaban al año. En ${last.period}, ${formatFree(last.value)}.`;
  // Las cantidades vienen en la nota del dato: si algún año no están, la frase no va.
  const note = getObservations(indicator.id, "UY").find((o) => o.period === last.period)?.notes ?? "";
  const counts = /([\d.]*\d) muertes de menores de un año y ([\d.]*\d) nacimientos/.exec(note);
  return (
    <section className="banda" aria-labelledby="mortalidad">
      <div className="ancho sec" data-share-card>
        <div className="titulo-g">
          <h2 id="mortalidad">{title}</h2>
          <ShareButton filename="mortalidad-infantil" title={title} />
        </div>
        <TimeChart
          metric={{ slug: indicator.slug, unit: indicator.unit, decimals: indicator.decimals }}
          points={points}
          shape="linea"
          title={title}
          height={340}
          narrowHeight={250}
          baseWidth={1136}
          readable
        />
        {counts ? (
          <p className="lectura">
            En {last.period} murieron {counts[1]} bebés antes de cumplir un año, sobre {counts[2]} nacimientos.
          </p>
        ) : null}
        <p className="fuente">
          <Link href={`/indicadores/${indicator.slug}`}>{indicator.name}</Link> cada 1.000 nacidos vivos,{" "}
          {latest.source.name}
        </p>
      </div>
    </section>
  );
}

/** De cuándo es el último dato de cada indicador, contado por año. */
function dataAge() {
  const dated = activeIndicators.flatMap((i) => {
    const { latest } = countryData(i);
    if (latest) return [{ year: yearOf(latest.obs.period), when: latest.source.when }];
    const d = departmentData(i);
    return d ? [{ year: /\d{4}/.exec(d.source.when)![0], when: d.source.when }] : [];
  });
  const years = [...new Set(dated.map((d) => d.year))].sort();
  const points = years.map((year) => ({ period: year, value: dated.filter((d) => d.year === year).length }));
  const oldest = dated.filter((d) => d.year === years[0]);
  const census = oldest.every((d) => d.when.startsWith("Censo"));
  return { total: dated.length, points, oldest: census ? `el Censo ${years[0]}` : years[0] };
}

function WhereItComesFrom() {
  const { total, points, oldest } = dataAge();
  const now = points[points.length - 1];
  return (
    <section className="ancho sec carta" aria-labelledby="de-donde-sale">
      <h2 id="de-donde-sale">De dónde sale cada dato</h2>
      {/* Los horarios son los de .github/workflows/actualizar-datos.yml: si cambian
          allá, cambian acá. */}
      <div className="carta-t">
        <p>
          El 5 de cada mes, a las 10 de la mañana, un proceso sale a buscar lo nuevo al INE, el Banco Central, el
          Ministerio del Interior, la Corte Electoral, ANDE, el MEC y la UdelaR. El dólar se actualiza de lunes a
          viernes, a las 7 de la tarde.
        </p>
        <p>
          Cada dato pasa por un validador que controla períodos, totales y fuentes. Los del mes, además, los revisa
          una persona antes de que salgan. Si algo no cierra, queda el dato anterior con su fecha.
        </p>
        <h3>Lo que este sitio no hace</h3>
        <ul className="no">
          <li>No rellena huecos. Si un departamento no tiene el dato, dice “sin dato”.</li>
          <li>
            No baja a barrios. Lo más chico que hay es el municipio, y la mayoría de los datos llega solo hasta el
            departamento.
          </li>
          <li>
            No te da el margen de error por departamento, porque no está publicado. Con muestras chicas, una
            diferencia de un punto puede ser casualidad.
          </li>
        </ul>
        <p>
          <Link className="btn" href="/fuentes">
            Fuentes y metodología
          </Link>
        </p>
      </div>
      <div className="edad">
        <h3>De qué año es el último dato</h3>
        <TimeChart
          metric={{ slug: "", unit: "indicadores", decimals: 0 }}
          points={points}
          shape="columnas"
          title={`Año del último dato de cada indicador: ${points.map((p) => `${p.period}, ${p.value}`).join("; ")}`}
          height={190}
          baseWidth={440}
        />
        <p>
          {now.value} de los {total} indicadores tienen un dato de {now.period}. Hay {points[0].value} que siguen en{" "}
          {oldest}: son los más viejos del sitio.
        </p>
      </div>
    </section>
  );
}
