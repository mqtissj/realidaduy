import Link from "next/link";
import SiteChrome from "@/components/layout/SiteChrome";

// La 404 cuelga del layout raíz (no del route group), así que trae el marco
// del sitio por su cuenta.
export default function NotFound() {
  return (
    <SiteChrome>
      <section className="ancho sec arriba" aria-labelledby="titulo">
        <h1 id="titulo">Esta página no está</h1>
        <p className="intro">La dirección no existe o cambió de nombre. Probá por alguno de estos lados.</p>
        <p className="botones">
          <Link className="btn" href="/">
            Ir al inicio
          </Link>
          <Link className="btn hueco" href="/indicadores">
            Ver los indicadores
          </Link>
        </p>
      </section>
    </SiteChrome>
  );
}
