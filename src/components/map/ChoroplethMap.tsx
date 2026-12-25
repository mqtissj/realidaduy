"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { shapeHref, type MapFrame } from "@/lib/shapes";

export interface MapEntry {
  fill: string;
  label: string;
  sublabel?: string;
}

type Props = {
  frame: MapFrame;
  /**
   * Capa de contexto no interactiva que se dibuja debajo (p. ej. los límites
   * departamentales bajo el mapa de municipios, que no cubren todo el país).
   */
  backdrop?: MapFrame;
  entries: Record<string, MapEntry>;
  selectedId?: string | null;
  /** Territorio marcado desde afuera del mapa (el renglón de la lista que está abajo del mouse). */
  hoveredId?: string | null;
  onSelect?: (id: string | null) => void;
  onHover?: (id: string | null) => void;
  /** Mostrar código corto en el centro (solo pantallas medianas+). */
  showCodes?: boolean;
  title: string;
};

/** Montevideo mide 25 px en un celular: lleva alrededor un círculo invisible para acertarle con el dedo. */
const MONTEVIDEO = "UY-MO";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

// Navegadores sin :focus-visible tiran error al consultarlo: ahí se marca siempre.
function isFocusVisible(el: Element): boolean {
  try {
    return el.matches(":focus-visible");
  } catch {
    return true;
  }
}

export default function ChoroplethMap({
  frame,
  backdrop,
  entries,
  selectedId = null,
  hoveredId = null,
  onSelect,
  onHover,
  showCodes = true,
  title,
}: Props) {
  const [tipId, setTipId] = useState<string | null>(null);
  // Territorio con foco de teclado: se marca con un contorno de dos tonos
  // (blanco y ámbar) dibujado encima, visible sobre cualquier relleno.
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const pressed = useRef<{ id: string; x: number; y: number } | null>(null);
  const endId = useId();
  const ids = Object.keys(frame.centers);

  // El cartel se cierra con Escape sin mover el mouse ni el foco (WCAG 1.4.13).
  useEffect(() => {
    if (!tipId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTipId(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [tipId]);

  useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    []
  );

  // El cartel va centrado sobre el territorio (no sigue al puntero), sin salirse de
  // la pantalla: el de Colonia o el de Artigas se cortaban en el celular.
  useBeforePaint(() => {
    const box = boxRef.current;
    const tip = tipRef.current;
    if (!tipId || !box || !tip) return;
    const edge = box.getBoundingClientRect().left;
    const scale = box.clientWidth / frame.w;
    const [cx, cy] = frame.centers[tipId];
    const max = document.documentElement.clientWidth - 8 - edge - tip.offsetWidth;
    const left = Math.max(8 - edge, Math.min(max, cx * scale - tip.offsetWidth / 2));
    tip.style.left = `${left}px`;
    tip.style.top = `${cy * scale - tip.offsetHeight - 10}px`;
  }, [tipId, frame, entries]);

  const keepTip = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  };
  const showTip = (id: string) => {
    keepTip();
    setTipId(id);
  };
  // Con un respiro, para poder pasar el mouse al cartel sin que se vaya (WCAG 1.4.13).
  const hideTipSoon = () => {
    keepTip();
    hideTimer.current = setTimeout(() => setTipId(null), 200);
  };

  const toggle = (id: string) => onSelect?.(id === selectedId ? null : id);
  const idAt = (e: MouseEvent | PointerEvent) =>
    (e.target as Element).closest?.("[data-dep]")?.getAttribute("data-dep") ?? null;

  // El cartel puede aparecer abajo del dedo justo entre apretar y soltar, y ahí el
  // click no cae en nadie: vale el territorio que se apretó.
  const onPointerDown = (e: PointerEvent) => {
    const id = idAt(e);
    pressed.current = id ? { id, x: e.clientX, y: e.clientY } : null;
  };
  const onClick = (e: MouseEvent) => {
    const p = pressed.current;
    const id = idAt(e) ?? (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4 ? p.id : null);
    if (id) toggle(id);
  };

  const outlines: [string | null, string][] = [
    [hoveredId !== selectedId ? hoveredId : null, "sobre"],
    [selectedId !== focusedId ? selectedId : null, "elegido"],
    [focusedId, "foco"],
  ];

  return (
    <div
      ref={boxRef}
      className="coro"
      data-elige={onSelect ? "" : undefined}
      onPointerDownCapture={onSelect && onPointerDown}
      onClick={onSelect && onClick}
    >
      {/* Con teclado, cada territorio es una parada de Tab (136 en el mapa de
          municipios): este enlace permite saltear el mapa entero. */}
      <a href={`#${endId}`} className="saltar-mapa">
        Saltar el mapa
      </a>
      <svg viewBox={`0 0 ${frame.w} ${frame.h}`} role="group" aria-label={title} className="mapa">
        {backdrop ? (
          <g className="fondo" aria-hidden="true">
            {Object.keys(backdrop.centers).map((id) => (
              <use key={id} href={shapeHref(backdrop.layer, id)} />
            ))}
          </g>
        ) : null}
        {ids.map((id) => {
          const entry = entries[id];
          if (!entry) return null;
          return (
            <g
              key={id}
              data-dep={id}
              className="terr"
              tabIndex={0}
              {...(onSelect ? { role: "button", "aria-pressed": id === selectedId } : { role: "img" })}
              aria-label={entry.sublabel ? `${entry.label}, ${entry.sublabel}` : entry.label}
              onKeyDown={(e) => {
                if (onSelect && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  toggle(id);
                }
              }}
              onMouseEnter={() => {
                showTip(id);
                onHover?.(id);
              }}
              onMouseLeave={() => {
                hideTipSoon();
                onHover?.(null);
              }}
              onFocus={(e) => {
                showTip(id);
                if (isFocusVisible(e.currentTarget)) setFocusedId(id);
              }}
              onBlur={() => {
                setTipId(null);
                setFocusedId(null);
              }}
            >
              <use href={shapeHref(frame.layer, id)} fill={entry.fill} />
              {id === MONTEVIDEO ? (
                <circle className="dedo" cx={frame.centers[id][0]} cy={frame.centers[id][1] + 6} r="26" />
              ) : null}
            </g>
          );
        })}
        {/* Contornos de selección y de foco, encima de todo para que ningún
            vecino los tape: blanco abajo y color arriba, se ven sobre
            rellenos claros y oscuros (WCAG 1.4.11 y 2.4.7). */}
        <g className="contornos" aria-hidden="true">
          {outlines.map(([id, name]) =>
            id && frame.centers[id] ? (
              <g key={name}>
                <use className="halo" href={shapeHref(frame.layer, id)} />
                <use className={name} href={shapeHref(frame.layer, id)} />
              </g>
            ) : null
          )}
        </g>
        {showCodes ? (
          <g className="codigos" aria-hidden="true">
            {ids.map((id) => (
              <text key={id} x={frame.centers[id][0]} y={frame.centers[id][1]}>
                {id.split("-").pop()}
              </text>
            ))}
          </g>
        ) : null}
      </svg>
      <span id={endId} tabIndex={-1} className="sr-only">
        Fin del mapa
      </span>
      {tipId && entries[tipId] ? (
        <div
          ref={tipRef}
          data-dep={tipId}
          data-no-export
          className="globo"
          role="tooltip"
          onMouseEnter={keepTip}
          onMouseLeave={hideTipSoon}
          // Sin esto, apretar sobre el cartel le saca el foco al territorio, el
          // cartel se esconde y el click se pierde.
          onMouseDown={(e) => e.preventDefault()}
        >
          <b>{entries[tipId].label}</b>
          {entries[tipId].sublabel}
        </div>
      ) : null}
    </div>
  );
}
