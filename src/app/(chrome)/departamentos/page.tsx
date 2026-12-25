import type { Metadata } from "next";
import DepartmentList from "@/components/map/DepartmentList";

export const metadata: Metadata = {
  title: "Departamentos de Uruguay",
  description:
    "Los 19 departamentos de Uruguay: cuánta gente vive, cómo está cada uno contra el resto del país, dónde se estudia y quién gobierna.",
};

export default function DepartamentosPage() {
  return (
    <section className="ancho sec arriba" aria-labelledby="titulo">
      <h1 id="titulo">Los 19 departamentos</h1>
      <p className="intro">
        Entrá al tuyo: cuánta gente vive, cómo está contra el resto del país, dónde se estudia y quién gobierna.
      </p>
      <DepartmentList />
    </section>
  );
}
