"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { shapeHref, type MapFrame } from "@/lib/shapes";

const HINT = "19 departamentos · tocá para explorar";

/**
 * Firma visual del sitio: el país dibujado con su propia cartografía. Los 19
 * departamentos aparecen uno a uno al cargar (la animación es de CSS y se apaga
 * con prefers-reduced-motion).
 *
 * Es un atajo para el mouse y el dedo: para el teclado y los lectores de pantalla
 * queda afuera, porque el botón "Explorá el mapa" que está al lado hace lo mismo.
 */
export default function HeroMap({ frame, names }: { frame: MapFrame; names: Record<string, string> }) {
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <Link href="/mapa" tabIndex={-1} aria-hidden="true">
      <svg className="portada" viewBox={`0 0 ${frame.w} ${frame.h}`} onMouseLeave={() => setHovered(null)}>
        {Object.keys(frame.centers).map((id, i) => (
          <use
            key={id}
            href={shapeHref(frame.layer, id)}
            style={{ "--i": i } as CSSProperties}
            onMouseEnter={() => setHovered(id)}
          />
        ))}
      </svg>
      {/* Debajo del mapa y no encima: sobre el relleno claro de la costa el
          texto blanco quedaba sin contraste. */}
      <span>{(hovered && names[hovered]) || HINT}</span>
    </Link>
  );
}
