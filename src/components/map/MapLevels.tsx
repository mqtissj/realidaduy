import Link from "next/link";

const LEVELS = [
  { href: "/mapa", name: "Departamentos" },
  { href: "/mapa/municipios", name: "Municipios" },
];

/** Pasar del mapa de los 19 departamentos al de los 136 municipios. */
export default function MapLevels({ current }: { current: string }) {
  return (
    <nav className="seg nivel" aria-label="Nivel territorial">
      {LEVELS.map((l) =>
        l.href === current ? (
          <span key={l.href} aria-current="page">
            {l.name}
          </span>
        ) : (
          <Link key={l.href} href={l.href}>
            {l.name}
          </Link>
        )
      )}
    </nav>
  );
}
