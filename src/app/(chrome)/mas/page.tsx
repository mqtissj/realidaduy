import type { Metadata } from "next";
import Link from "next/link";
import { SITE_INSTAGRAM_HANDLE, SITE_INSTAGRAM_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Más secciones",
};

// Lo que no entra en la barra de abajo del celular.
const LINKS = [
  { href: "/departamentos", title: "Departamentos", body: "Los 19, cada uno con su página." },
  { href: "/municipios", title: "Municipios de Uruguay", body: "Los 136 y quién ganó cada alcaldía." },
  {
    href: "/montevideo/municipios",
    title: "Municipios de Montevideo",
    body: "Los 8 de la capital, con mapa y población.",
  },
  { href: "/elecciones", title: "Elecciones", body: "Cómo votó Uruguay en 2024 y 2025." },
  { href: "/fuentes", title: "Fuentes y metodología", body: "Cómo leer los gráficos y de dónde sale cada dato." },
  { href: "/datos", title: "Descargar datos", body: "Todo en CSV abierto, con fuente y período." },
];

export default function MasPage() {
  return (
    <section className="ancho sec arriba" aria-labelledby="titulo">
      <h1 id="titulo">Más</h1>
      <ul className="lista-mas">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href}>
              {l.title}
              <small>{l.body}</small>
            </Link>
          </li>
        ))}
        <li>
          <a href={SITE_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            Instagram<span className="sr-only"> (se abre en otra pestaña)</span>
            <small>{SITE_INSTAGRAM_HANDLE}: datos explicados y novedades del sitio.</small>
          </a>
        </li>
      </ul>
    </section>
  );
}
