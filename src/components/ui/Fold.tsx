import type { ReactNode } from "react";

/** Lo que no hace falta ver de entrada: la tabla atrás de un gráfico. Se abre sin JavaScript. */
export default function Fold({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="pliegue" data-no-export>
      <summary>{summary}</summary>
      {children}
    </details>
  );
}
