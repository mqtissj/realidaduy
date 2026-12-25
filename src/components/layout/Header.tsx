"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/layout/Logo";

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/mapa", label: "Mapa" },
  { href: "/departamentos", label: "Departamentos" },
  { href: "/indicadores", label: "Indicadores" },
  { href: "/elecciones", label: "Elecciones" },
  { href: "/comparar", label: "Comparar" },
  { href: "/fuentes", label: "Fuentes" },
];

export default function Header() {
  const pathname = usePathname();
  return (
    <header className="cab">
      <div className="ancho">
        <Link href="/" className="marca">
          <Logo />
        </Link>
        <nav aria-label="Navegación principal">
          <ul>
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined}>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
