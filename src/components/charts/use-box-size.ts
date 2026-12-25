import { useEffect, useLayoutEffect, useRef, useState } from "react";

// useLayoutEffect avisa por consola si corre en el servidor: ahí no hay nada que medir.
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * El tamaño de la caja de un gráfico, para trazarlo a la medida: así las letras
 * miden siempre lo mismo. Arranca con el tamaño que supone el servidor.
 */
export function useBoxSize(w0: number, h0: number) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: w0, h: h0 });
  useBeforePaint(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const w = Math.max(120, Math.round(el.clientWidth));
      const h = Math.round(el.clientHeight);
      // Adentro de un pliegue cerrado mide cero: se traza cuando se abre.
      if (h) setSize((s) => (Math.abs(s.w - w) < 2 && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { box, ...size };
}
