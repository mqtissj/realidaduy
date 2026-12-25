"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Inicio", icon: "M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5" },
  { href: "/mapa", label: "Mapa", icon: "M9 4 4 6v14l5-2 6 2 5-2V4l-5 2-6-2Zm0 0v14m6-12v14" },
  { href: "/indicadores", label: "Indicadores", icon: "M4 20V10m5.5 10V4M15 20v-7m5.5 7V8" },
  {
    href: "/comparar",
    label: "Comparar",
    icon: "M8 7h12m0 0-4-3.5M20 7l-4 3.5M16 17H4m0 0 4-3.5M4 17l4 3.5",
  },
  { href: "/mas", label: "Más", icon: "M5 12h.01M12 12h.01M19 12h.01", grueso: true },
];

// Lo que no entra en la barra se llega por "Más": ahí también tiene que decir dónde estás.
const EN_MAS = [
  "/mas",
  "/departamentos",
  "/municipios",
  "/montevideo",
  "/elecciones",
  "/fuentes",
  "/datos",
  "/terminos",
  "/privacidad",
];

export default function BottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/mas") return EN_MAS.some((p) => pathname.startsWith(p));
    return pathname.startsWith(href);
  };
  return (
    <nav aria-label="Navegación inferior" className="abajo">
      <ul>
        {ITEMS.map((item) => (
          <li key={item.href}>
            <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d={item.icon} strokeWidth={item.grueso ? 3 : undefined} />
              </svg>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
