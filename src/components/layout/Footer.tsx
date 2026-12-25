import Link from "next/link";
import InstagramLink from "@/components/layout/InstagramLink";
import Logo from "@/components/layout/Logo";

const EXPLORAR = [
  ["/mapa", "Mapa de Uruguay"],
  ["/departamentos", "Departamentos"],
  ["/municipios", "Municipios de Uruguay"],
  ["/montevideo/municipios", "Municipios de Montevideo"],
  ["/elecciones", "Elecciones"],
  ["/comparar", "Comparador"],
];

const TRANSPARENCIA = [
  ["/fuentes", "Fuentes y metodología"],
  ["/datos", "Descargar datos (CSV)"],
  ["/indicadores", "Diccionario de indicadores"],
  ["/terminos", "Términos y condiciones"],
  ["/privacidad", "Política de privacidad"],
];

function Links({ items }: { items: string[][] }) {
  return (
    <ul>
      {items.map(([href, label]) => (
        <li key={href}>
          <Link href={href}>{label}</Link>
        </li>
      ))}
    </ul>
  );
}

export default function Footer() {
  return (
    <footer className="pie">
      <div className="ancho">
        <div>
          <Link href="/" className="marca">
            <Logo claro />
          </Link>
          <p>
            Plataforma ciudadana e independiente. Datos públicos con fuente, período y metodología a la
            vista. Sin afiliación partidaria.
          </p>
          <InstagramLink />
        </div>
        <nav aria-labelledby="pie-explorar">
          <h2 id="pie-explorar">Explorar</h2>
          <Links items={EXPLORAR} />
        </nav>
        <nav aria-labelledby="pie-transparencia">
          <h2 id="pie-transparencia">Transparencia</h2>
          <Links items={TRANSPARENCIA} />
          <p className="chico">
            Límites territoriales: IDE/Servicio Geográfico Militar, DINOT/MVOT (municipios) e INE
            (cartografía censal 2023), publicados como datos abiertos.
          </p>
        </nav>
        <p className="legal">
          © 2026 realidad.uy. Plataforma cívica independiente, sin afiliación estatal ni partidaria. Sin
          cuentas, sin cookies, sin rastreadores.
        </p>
      </div>
    </footer>
  );
}
