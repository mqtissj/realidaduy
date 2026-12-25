import type { ReactNode } from "react";
import ShareButton from "@/components/share/ShareButton";
import { toSlug } from "@/lib/format";

/**
 * Título de un gráfico con su botón "Imagen". Va adentro del bloque que se
 * exporta (el que lleva data-share-card), que además tiene que incluir la fuente:
 * un gráfico nunca se publica suelto.
 */
export default function ChartHeading({
  title,
  exportTitle = title,
  exportName,
  id,
  level: Heading = "h2",
  className,
  actions,
  children,
}: {
  title: string;
  /** Cómo se llama la imagen, si el título solo se entiende en la página. */
  exportTitle?: string;
  exportName?: string;
  id?: string;
  level?: "h2" | "h3";
  className?: string;
  /** Otros botones, antes de "Imagen". */
  actions?: ReactNode;
  /** Bajada, abajo del título. */
  children?: ReactNode;
}) {
  const same = exportTitle === title;
  return (
    <div className="titulo-g">
      <div>
        <Heading id={id} className={className} data-no-export={same ? undefined : ""}>
          {title}
        </Heading>
        {same ? null : (
          <p data-export-only hidden className="h-ch font-display font-bold">
            {exportTitle}
          </p>
        )}
        {children}
      </div>
      <div className="flex flex-wrap gap-2" data-no-export>
        {actions}
        <ShareButton filename={exportName ?? toSlug(exportTitle)} title={exportTitle} />
      </div>
    </div>
  );
}
