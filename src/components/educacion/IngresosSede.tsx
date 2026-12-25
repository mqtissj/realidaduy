import type { Territory } from "@/lib/types";
import { CENUR_SALTO_ANIOS, cenurSaltoFuente, getSedeIntake } from "@/lib/data";
import BarRows from "@/components/charts/BarRows";
import { formatNumber } from "@/lib/format";
import { TablaPlegable } from "@/components/educacion/EducacionTerciaria";

/** El último año del cuadro es parcial (inscripciones hasta marzo). */
const PARCIAL = CENUR_SALTO_ANIOS[CENUR_SALTO_ANIOS.length - 1];
const ULTIMO_COMPLETO = CENUR_SALTO_ANIOS[CENUR_SALTO_ANIOS.length - 2];

/**
 * Serie de ingresos por carrera a la sede de la UdelaR del departamento, según la
 * propia sede. Complementa el anuario del MEC, que trae un solo año.
 */
export default function IngresosSede({ dept }: { dept: Territory }) {
  const { carreras, totales } = getSedeIntake(dept.id);
  if (carreras.length === 0) return null;
  const completos = totales.filter((t) => t.anio !== PARCIAL);
  const ultimo = completos[completos.length - 1];
  const maximo = completos.reduce((a, b) => (b.total > a.total ? b : a));

  return (
    <section aria-labelledby="ingresos-sede" className="ancho sec">
      <h2 id="ingresos-sede">Ingresos a la sede de la UdelaR en {dept.name}</h2>
      <p className="lectura mt-3">
        En {ultimo.anio} entraron <b>{formatNumber(ultimo.total)}</b> estudiantes a la Sede {dept.name} del CENUR
        Litoral Norte{maximo.anio === ultimo.anio ? `, la cifra más alta desde ${completos[0].anio}` : ""}.
      </p>
      <div className="mt-4 max-w-[720px]">
        <BarRows
          label={`Ingresos totales por año a la Sede ${dept.name}`}
          rows={totales.map((t) => ({
            key: String(t.anio),
            name: `${t.anio}${t.anio === PARCIAL ? "*" : ""}`,
            value: t.total,
            text: formatNumber(t.total),
            tone: t.anio === PARCIAL ? "resto" : t.anio === ultimo.anio ? "hoy" : undefined,
          }))}
        />
      </div>
      <TablaPlegable
        label={`Ingresos por carrera a la Sede ${dept.name}, ${CENUR_SALTO_ANIOS[0]} a ${PARCIAL}`}
        head={["Carrera", ...CENUR_SALTO_ANIOS.map((a) => `${a}${a === PARCIAL ? "*" : ""}`)]}
        rows={carreras.map((c) => ({
          key: c.career,
          cells: [
            c.career,
            ...CENUR_SALTO_ANIOS.map((a) => (c.ingresos[a] == null ? "" : formatNumber(c.ingresos[a]!))),
          ],
        }))}
      />
      <p className="fuente mt-4">
        Fuente:{" "}
        <a href={cenurSaltoFuente.sourceUrl} rel="noopener noreferrer" target="_blank">
          {cenurSaltoFuente.cita}
        </a>
        , cuadro enviado por la sede a realidad.uy. Ordenadas por los ingresos de {ULTIMO_COMPLETO}. * {PARCIAL}:
        inscripciones hasta marzo, puede cambiar. Donde no hay número, el cuadro no trae dato ese año; algunas carreras
        abren inscripciones un año sí y otro no. La sede cuenta sus propias inscripciones, por eso los números no
        coinciden del todo con los ingresos del Anuario del MEC que se muestran más arriba.
      </p>
    </section>
  );
}
