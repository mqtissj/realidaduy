import { SITE_HOST } from "@/lib/site";

/**
 * Marco de una pieza insertable: título, contenido, fuente y atribución.
 * Vive dentro del iframe de otro sitio, así que se banca cualquier ancho y
 * todos los enlaces salen del iframe (target="_top").
 */
export default function EmbedFrame({
  title,
  subtitle,
  sourceLine,
  href,
  children,
}: {
  title: string;
  subtitle: string;
  /** "INE, Censo 2023". */
  sourceLine: string;
  /** Página del sitio con el dato completo. */
  href: string;
  children: React.ReactNode;
}) {
  return (
    <div className="pieza">
      <h1>{title}</h1>
      <p>{subtitle}</p>
      <div className="min-w-0 flex-1">{children}</div>
      <p className="fuente pie-pieza">
        <span>Fuente: {sourceLine}</span>
        <a href={href} target="_top" rel="noopener">
          {SITE_HOST}
        </a>
      </p>
    </div>
  );
}
