import Link from "next/link";
import type { CareerEnrollment, Territory } from "@/lib/types";
import { departments } from "@/data/territories";
import {
  formaUdelarFuente,
  getCareers,
  getCareerWork,
  getStudentFlows,
  getStudentOrigin,
  getTechnicalTertiary,
} from "@/lib/data";
import { formatNumber } from "@/lib/format";
import BarRows from "@/components/charts/BarRows";
import DataTable from "@/components/ui/DataTable";
import Fold from "@/components/ui/Fold";

const VISIBLES = 10; // filas a la vista; el resto, plegado
const MIN_PERSONAS_ORIGEN = 100; // mismo umbral que el indicador de captación
const IMPO_CIO = "https://www.impo.com.uy/revista/ciclos-iniciales-optativos/";

const pct = (parte: number, total: number) => `${formatNumber((parte / total) * 100, 1)}%`;
const nombreDepto = (id: string) => (id === "EXT" ? "Otro país" : (departments.find((d) => d.id === id)?.name ?? id));
/** "DOCTOR EN MEDICINA" → "Doctor en medicina" (el FormA trae los nombres en mayúsculas). */
export const oracion = (s: string) => s.charAt(0) + s.slice(1).toLocaleLowerCase("es");

/** Marcas de las filas que el anuario informa con alguna salvedad. */
function salvedad(c: CareerEnrollment): string | null {
  if (c.notes?.includes("dato a confirmar con el MEC"))
    return `${c.career} (${c.institution}): el anuario informa ${formatNumber(c.ingresos ?? 0)} ingresos y una matrícula de ${formatNumber(c.matricula)}, que por definición los incluye. Dato a confirmar con el MEC.`;
  if (c.unit === null)
    return `${c.career} (${c.institution}): estos estudiantes figuran solo en una nota del cuadro, sin desglose de egresos.`;
  return null;
}

/** Institución y sede debajo del nombre de la carrera (así la tabla entra en el celular). */
function Institucion({ c }: { c: CareerEnrollment }) {
  const sede = c.unit && c.unit !== c.career ? c.unit : null;
  const incluye = c.notes?.match(/La categoría \S+ incluye (.+?)\./)?.[1];
  return (
    <>
      <small className="block font-normal text-ink-faint">
        {c.institution}
        {sede ? `, ${sede}` : ""}
      </small>
      {incluye ? <small className="block font-normal text-ink-faint">Incluye {incluye}</small> : null}
    </>
  );
}

/** Tabla de carreras: las primeras a la vista y las demás plegadas (sin JS). */
export function TablaPlegable({
  label,
  head,
  rows,
}: {
  label: string;
  head: string[];
  rows: { key: string; cells: React.ReactNode[] }[];
}) {
  const resto = rows.slice(VISIBLES);
  return (
    <div className="mt-5">
      <DataTable caption={label} head={head} rows={rows.slice(0, VISIBLES)} />
      {resto.length ? (
        <Fold summary={resto.length === 1 ? "Ver la otra carrera" : `Ver las otras ${resto.length} carreras`}>
          <DataTable caption={`${label} (resto)`} head={head} rows={resto} />
        </Fold>
      ) : null}
    </div>
  );
}

function TablaCarreras({ filas, total, dept }: { filas: CareerEnrollment[]; total: number; dept: Territory }) {
  const notas = filas.map(salvedad);
  return (
    <>
      <TablaPlegable
        label={`Carreras públicas en ${dept.name} por matrícula, 2024`}
        head={["Carrera", "Matrícula", "%", "Egresos"]}
        rows={filas.map((c, i) => ({
          key: String(i),
          cells: [
            <span key="n">
              {c.career}
              {notas[i] ? <sup> {notas.slice(0, i + 1).filter(Boolean).length}</sup> : null}
              <Institucion c={c} />
            </span>,
            formatNumber(c.matricula),
            pct(c.matricula, total),
            c.career.startsWith("CIO ") ? "no aplica" : c.egresos === null ? "sin dato" : formatNumber(c.egresos),
          ],
        }))}
      />
      {notas.some(Boolean) ? (
        <ol className="fuente mt-3">
          {notas.filter(Boolean).map((n, i) => (
            <li key={i}>
              <sup>{i + 1}</sup> {n}
            </li>
          ))}
        </ol>
      ) : null}
    </>
  );
}

/**
 * Educación terciaria pública en un departamento: carreras por matrícula (MEC),
 * vínculo de sus estudiantes con el trabajo y de dónde vienen (FormA de la UdelaR).
 */
export default function EducacionTerciaria({ dept }: { dept: Territory }) {
  const carreras = getCareers(dept.id);
  const total = carreras.reduce((s, c) => s + c.matricula, 0);
  // Las filas con matrícula 0 no aportan al ranking, salvo que el anuario las marque.
  const filas = carreras.filter((c) => c.matricula > 0 || salvedad(c));
  const ocultas = carreras.length - filas.length;
  const matriculaDe = (inst: string) =>
    carreras.filter((c) => c.institution.startsWith(inst)).reduce((s, c) => s + c.matricula, 0);
  const porInstitucion = [
    { nombre: "la UdelaR", n: matriculaDe("UdelaR") },
    { nombre: "la UTEC", n: matriculaDe("UTEC") },
    { nombre: "formación docente", n: matriculaDe("Formación en Educación") },
  ].filter((x) => x.n > 0);
  const hayUdelar = carreras.some((c) => c.institution === "UdelaR");
  const hayUniversidad = carreras.some((c) => c.institution === "UdelaR" || c.institution === "UTEC");
  const hayDocente = carreras.some((c) => c.institution.startsWith("Formación en Educación"));
  const anuarioUrl = carreras[0]?.sourceUrl;
  const hayCio = filas.some((c) => c.career.startsWith("CIO "));

  const utuTerciaria = getTechnicalTertiary(dept.id);
  const trabajo = getCareerWork(dept.id);
  const llegan = getStudentFlows(dept.id, "llegan");
  const totalLlegan = llegan.reduce((s, f) => s + f.personas, 0);
  const origen = getStudentOrigin(dept.id);
  const salenAOtros = getStudentFlows(dept.id, "salen").filter((f) => f.destinationId !== dept.id);
  const esMontevideo = dept.id === "UY-MO";

  const lista = new Intl.ListFormat("es-UY");

  return (
    <section aria-labelledby="terciaria" className="ancho sec">
      <h2 id="terciaria">Educación terciaria pública</h2>

      {/* Carreras por matrícula: MEC */}
      <h3 className="mt-7">Carreras con más estudiantes</h3>
      {total > 0 ? (
        <>
          <p className="lectura mt-2">
            En 2024 hubo <b>{formatNumber(total)}</b> inscripciones en carreras públicas que se dictan solo en{" "}
            {dept.name}
            {porInstitucion.length > 1
              ? `: ${lista.format(porInstitucion.map((x) => `${formatNumber(x.n)} en ${x.nombre}`))}.`
              : `, todas en ${porInstitucion[0].nombre}.`}
          </p>
          <TablaCarreras filas={filas} total={total} dept={dept} />
          <p className="fuente mt-4">
            Fuente:{" "}
            <a href={anuarioUrl} rel="noopener noreferrer" target="_blank">
              MEC, Anuario Estadístico de Educación 2024
            </a>{" "}
            (
            {hayUniversidad && hayDocente
              ? "cuadros II-7.2.1 y II-6.2.1"
              : hayUniversidad
                ? "cuadro II-7.2.1"
                : "cuadro II-6.2.1"}
            ). Nombres de carrera tal como figuran en el anuario. % sobre las {formatNumber(total)} inscripciones.
            {hayUdelar ? " Egresos de la UdelaR preliminares, según el anuario." : ""}
            {hayDocente
              ? " En formación docente, la matrícula es el número de inscripciones para cursar al menos una materia."
              : ""}{" "}
            No incluye carreras dictadas entre dos departamentos, la educación terciaria de UTU ni las instituciones
            privadas.
            {ocultas === 1 ? " No se muestra 1 fila que el anuario lista con matrícula 0." : ""}
            {ocultas > 1 ? ` No se muestran ${ocultas} filas que el anuario lista con matrícula 0.` : ""}
            {hayCio ? (
              <>
                {" "}
                Los CIO (ciclos iniciales optativos) son una puerta de ingreso a la UdelaR desde la que se sigue en
                distintas carreras, así que no tienen egresos (
                <a href={IMPO_CIO} rel="noopener noreferrer" target="_blank">
                  IMPO
                </a>
                ).
              </>
            ) : null}
          </p>
        </>
      ) : (
        <p className="lectura mt-2">
          El anuario del MEC no registra carreras públicas que se dicten solo en {dept.name}.
        </p>
      )}
      {utuTerciaria !== undefined && utuTerciaria > 0 ? (
        <p className="lectura mt-5">
          Aparte, UTU (DGETP) tenía una matrícula de <b>{formatNumber(utuTerciaria)}</b> en cursos terciarios no
          universitarios en {dept.name}. El anuario no la desagrega por carrera (cuadro II-5.1.1).
        </p>
      ) : null}

      <div className="dos mt-12">
        {/* De dónde vienen: FormA */}
        <div>
          <h3>De dónde vienen los que cursan la UdelaR en {dept.name}</h3>
          {totalLlegan >= MIN_PERSONAS_ORIGEN ? (
            <>
              <p className="mt-2">
                Dónde vivían el año antes de ingresar las {formatNumber(totalLlegan)} personas que cursan en {dept.name}
                .
              </p>
              <BarRows
                className="votos"
                rows={llegan.slice(0, 8).map((f) => ({
                  key: f.originId,
                  name: nombreDepto(f.originId),
                  detail: f.originId === dept.id ? "los de acá" : undefined,
                  value: f.personas,
                  text: `${formatNumber(f.personas)} (${pct(f.personas, totalLlegan)})`,
                  tone: f.originId === dept.id ? "hoy" : undefined,
                }))}
              />
              {llegan.length > 8 ? (
                <p className="fuente">
                  Otros {llegan.length - 8} orígenes:{" "}
                  {formatNumber(llegan.slice(8).reduce((s, f) => s + f.personas, 0))} personas.
                </p>
              ) : null}
            </>
          ) : (
            <p className="mt-2">
              {totalLlegan === 0
                ? `Ninguna persona declara cursar en la UdelaR en ${dept.name}.`
                : `Menos de ${MIN_PERSONAS_ORIGEN} personas cursan en la UdelaR en ${dept.name} (${formatNumber(totalLlegan)}).`}
            </p>
          )}
        </div>

        {/* Dónde cursan los que vivían en el departamento: FormA */}
        {origen ? (
          <div>
            <h3>Dónde cursan los estudiantes de {dept.name}</h3>
            <p className="mt-2">
              Las {formatNumber(origen.personas)} personas que vivían en {dept.name} el año antes de ingresar a la
              UdelaR.
            </p>
            <BarRows
              className="votos"
              rows={[
                { name: `Solo en ${dept.name}`, value: origen.soloEnDepartamento, tone: "hoy" },
                { name: `En ${dept.name} y otro lado`, value: origen.enDepartamentoYOtro },
                ...(esMontevideo ? [] : [{ name: "Solo en Montevideo", value: origen.soloMontevideo }]),
                { name: esMontevideo ? "Solo en otros lados" : "En otros lados", value: origen.otros },
              ].map((r) => ({ ...r, text: `${formatNumber(r.value)} (${pct(r.value, origen.personas)})` }))}
            />
            {salenAOtros.length > 0 ? (
              <p className="fuente">
                Cursan fuera de {dept.name}
                {salenAOtros.length > 4 ? ", sobre todo" : ""}:{" "}
                {lista.format(
                  salenAOtros.slice(0, 4).map((f) => `${formatNumber(f.personas)} en ${nombreDepto(f.destinationId)}`),
                )}
                .
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Vínculo con el trabajo: FormA */}
      {trabajo.length > 0 ? (
        <>
          <h3 className="mt-12">Cuántos estudiantes de la UdelaR ya trabajan</h3>
          <p className="lectura mt-2">
            Por carrera, en {dept.name}. Son estudiantes, no egresados: muestra cuántos trabajan mientras estudian, no
            cuánta demanda de trabajo hay para cada carrera.
          </p>
          <TablaPlegable
            label={`Estudiantes de la UdelaR en ${dept.name} que trabajan, por carrera, 2025`}
            head={["Carrera", "Inscripciones", "Trabajan", "Relacionado"]}
            rows={trabajo.map((t) => ({
              key: String(t.careerCode),
              cells: [
                oracion(t.career),
                formatNumber(t.inscripciones),
                `${formatNumber(t.trabajan, 1)}%`,
                t.relacionada === null ? "sin dato" : `${formatNumber(t.relacionada, 1)}%`,
              ],
            }))}
          />
          <p className="fuente mt-4">
            Fuente: lo que declaran los estudiantes en el{" "}
            <a href={formaUdelarFuente.sourceUrl} rel="noopener noreferrer" target="_blank">
              {formaUdelarFuente.cita}
            </a>
            . Carreras con al menos 30 inscripciones en {dept.name}; no incluye ciclos iniciales. “Trabajan”: con
            trabajo remunerado, sobre quienes respondieron. “Relacionado”: con un trabajo muy o bastante relacionado con
            la carrera, sobre quienes trabajan y respondieron. Va “sin dato” si responden menos de 10.
          </p>
        </>
      ) : null}

      <p className="fuente mt-8">
        Origen y destino: {formaUdelarFuente.cita}, sobre las personas que informaron dónde vivían el año antes
        de ingresar. Quien cursa en dos departamentos cuenta en los dos. La matrícula por carrera (anuario del MEC,
        2024) y el origen y el trabajo de los estudiantes (FormA, 2025) son fuentes y años distintos: sus cifras no
        coinciden exactamente. Los 19 departamentos en orden:{" "}
        <Link href="/indicadores/matricula-universidad-publica">matrícula</Link>,{" "}
        <Link href="/indicadores/udelar-captacion">estudiantes que llegan de afuera</Link>
        {esMontevideo ? " y " : ", "}
        <Link href="/indicadores/udelar-retencion">que cursan en su departamento</Link>
        {esMontevideo ? null : (
          <>
            {" "}
            y <Link href="/indicadores/udelar-solo-montevideo">que cursan solo en Montevideo</Link>
          </>
        )}
        .
      </p>
    </section>
  );
}
