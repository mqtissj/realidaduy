import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Al reordenar una lista, cada renglón se mueve desde donde estaba hasta su lugar
 * nuevo: se ve quién sube y quién baja. Devuelve la función que hay que llamar
 * justo antes de cambiar el orden. Los renglones se reconocen por data-dep.
 */
export function useMovingRows(list: RefObject<HTMLElement | null>, order: string): () => void {
  const before = useRef<Map<string, number> | null>(null);
  const rows = () => [...(list.current?.querySelectorAll<HTMLElement>("li[data-dep]") ?? [])];

  useBeforePaint(() => {
    const from = before.current;
    before.current = null;
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const li of rows()) {
      const y = (from.get(li.dataset.dep!) ?? li.offsetTop) - li.offsetTop;
      if (!y) continue;
      li.animate([{ transform: `translateY(${y}px)` }, { transform: "none" }], {
        duration: 520,
        easing: "cubic-bezier(0.22, 0.8, 0.28, 1)",
      });
    }
    // Solo cuando cambia el orden; `rows` lee siempre la lista de ahora.
  }, [order]);

  return () => {
    before.current = new Map(rows().map((li) => [li.dataset.dep!, li.offsetTop]));
  };
}
