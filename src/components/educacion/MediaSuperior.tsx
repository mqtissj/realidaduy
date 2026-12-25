import type { SixthGradeChoice, Territory } from "@/lib/types";
import { getSixthGrade, getTechnicalCourses, mediaMecFuente } from "@/lib/data";
import { formatNumber } from "@/lib/format";
import BarRows from "@/components/charts/BarRows";
import DataTable from "@/components/ui/DataTable";

const pct = (parte: number, total: number) => `${formatNumber((parte / total) * 100, 1)}%`;
const totalDe = (s: SixthGradeChoice) => s.publica + (s.privada ?? 0);

/**
 * Educación media superior en un departamento: qué opción eligen en 6º de liceo
 * y cuántos cursan en UTU, según el anuario del MEC. Es la antesala de la
 * universidad: muestra hacia qué áreas se orientan antes de elegir carrera.
 */
export default function MediaSuperior({ dept }: { dept: Territory }) {
  const sexto = getSixthGrade(dept.id);
  const total = sexto.reduce((s, x) => s + totalDe(x), 0);
  const publica = sexto.reduce((s, x) => s + x.publica, 0);
  const grupos = [
    { titulo: "Reformulación 2006, liceos públicos y privados", plan: "Reformulación 2006" },
    { titulo: "Plan 94, liceos públicos", plan: "Plan 94" },
  ].map((g) => ({
    ...g,
    filas: sexto.filter((s) => s.plan === g.plan && totalDe(s) > 0).sort((a, b) => totalDe(b) - totalDe(a)),
  }));
  const utu = getTechnicalCourses(dept.id);
  const totalUtu = utu.reduce((s, u) => s + u.publica + u.privada, 0);
  const privadaUtu = utu.reduce((s, u) => s + u.privada, 0);

  const fuente = (
    <a href={mediaMecFuente.sourceUrl} rel="noopener noreferrer" target="_blank">
      {mediaMecFuente.cita}
    </a>
  );

  return (
    <section aria-labelledby="media-superior" className="ancho sec">
      <h2 id="media-superior">Educación media superior</h2>
      <div className="dos mt-7">
        <div>
          <h3>Qué opción eligen en 6º de liceo</h3>
          <p className="mt-2">
            En {mediaMecFuente.periodo} había <b>{formatNumber(total)}</b> estudiantes en 6º de liceo en {dept.name}
            {total === publica
              ? ", todos en liceos públicos."
              : `: ${formatNumber(publica)} en liceos públicos y ${formatNumber(total - publica)} en privados.`}
          </p>
          {grupos
            .filter((g) => g.filas.length > 0)
            .map((g) => (
              <div key={g.plan} className="mt-5">
                <DataTable
                  showCaption
                  caption={g.titulo}
                  head={["Opción", "Estudiantes", "%"]}
                  rows={g.filas.map((s) => ({
                    key: s.option,
                    cells: [s.option, formatNumber(totalDe(s)), pct(totalDe(s), total)],
                  }))}
                />
              </div>
            ))}
          <p className="fuente mt-4">
            Fuente: {fuente} (cuadros II-4.2.8 y II-4.2.9). % sobre el total de 6º. La educación pública tiene dos
            planes con opciones distintas; en los liceos privados el anuario da las opciones de la Reformulación 2006
            para todos los planes juntos. El anuario abrevia las del Plan 94 (3º DER, 3º ECO, 3º AGR, 3º MED, 3º ARQ, 3º
            ING). No se muestran las opciones sin estudiantes.
          </p>
        </div>

        <div>
          <h3>Media superior en UTU</h3>
          {totalUtu > 0 ? (
            <>
              <p className="mt-2">
                En {mediaMecFuente.periodo} había <b>{formatNumber(totalUtu)}</b> estudiantes de educación media
                superior en UTU (DGETP) en {dept.name}
                {privadaUtu > 0 ? `, ${formatNumber(privadaUtu)} de ellos en cursos privados` : ""}.
              </p>
              <BarRows
                className="votos"
                rows={utu.map((u) => ({
                  name: u.course,
                  value: u.publica + u.privada,
                  text: `${formatNumber(u.publica + u.privada)} (${pct(u.publica + u.privada, totalUtu)})`,
                }))}
              />
            </>
          ) : (
            <p className="mt-2">El anuario no registra estudiantes de media superior en UTU en {dept.name}.</p>
          )}
          <p className="fuente mt-4">
            Fuente: {fuente} (cuadro II-4.2.2), por tipo de curso. Las áreas de estudio de UTU (servicios, tecnologías
            de la información, administración de empresas, etc.) el anuario las da solo para todo el país (cuadro
            II-4.2.4), no por departamento.
          </p>
        </div>
      </div>
    </section>
  );
}
