import type { Territory } from "@/lib/types";
import { formaUdelarFuente, getCareersAbroad } from "@/lib/data";
import { formatNumber } from "@/lib/format";
import { TablaPlegable, oracion } from "@/components/educacion/EducacionTerciaria";

/**
 * Qué carreras de la UdelaR cursan fuera del departamento quienes vivían en él
 * (FormA): sirve para ver qué oferta falta en el departamento.
 */
export default function EstudianAfuera({ dept }: { dept: Territory }) {
  const { carreras, resumen } = getCareersAbroad(dept.id);
  if (!resumen || resumen.personas === 0) return null;
  const noSeDictan = carreras.filter((c) => c.enOrigen === 0).length;

  return (
    <section aria-labelledby="afuera" className="ancho sec">
      <h2 id="afuera">Qué estudian afuera los de {dept.name}</h2>
      <p className="lectura mt-3">
        <b>{formatNumber(resumen.personas)}</b> personas que vivían en {dept.name} el año antes de ingresar a la UdelaR
        cursan en otro departamento, en {formatNumber(resumen.carreras)} carreras.
        {carreras.length > 0
          ? ` Abajo, las ${carreras.length} con al menos 10 personas; ${noSeDictan} de ellas no se dictan en ${dept.name}.`
          : ""}
      </p>
      {carreras.length > 0 ? (
        <TablaPlegable
          label={`Carreras que cursan fuera de ${dept.name} quienes vivían ahí, 2025`}
          head={["Carrera", "Personas", "Montevideo", "Salto", "Otros", `En ${dept.name}`]}
          rows={carreras.map((c) => ({
            key: String(c.careerCode),
            cells: [
              oracion(c.career),
              formatNumber(c.personas),
              formatNumber(c.montevideo),
              formatNumber(c.salto),
              formatNumber(c.otros),
              c.enOrigen === 0 ? <b key="no">No se dicta</b> : formatNumber(c.enOrigen),
            ],
          }))}
        />
      ) : null}
      <p className="fuente mt-4">
        Fuente: lo que declaran los estudiantes en el{" "}
        <a href={formaUdelarFuente.sourceUrl} rel="noopener noreferrer" target="_blank">
          {formaUdelarFuente.cita}
        </a>
        . Solo carreras de grado (sin ciclos iniciales). “Personas” cuenta a cada estudiante una vez por carrera;
        Montevideo, Salto y Otros son inscripciones según dónde cursa, y quien cursa en dos departamentos cuenta en los
        dos. “En {dept.name}”: inscripciones de esa carrera en {dept.name}, vengan de donde vengan; “No se dicta” =
        ninguna.
        {resumen.otrasCarreras > 0
          ? ` No se listan ${resumen.otrasCarreras} carreras con menos de 10 personas cada una (${formatNumber(resumen.otrasPersonas)} personas en total).`
          : ""}
      </p>
    </section>
  );
}
