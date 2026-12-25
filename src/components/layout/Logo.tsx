import { MARCA } from "@/lib/marca";

/** La marca dibujada. "claro" es la versión para fondos azules. */
export default function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <svg viewBox={MARCA.box.join(" ")} role="img" aria-label="realidad.uy">
      <path fill={claro ? "#ffffff" : "var(--color-primary)"} d={MARCA.nombre} />
      <path fill={claro ? "var(--color-celeste)" : "var(--color-celeste-deep)"} d={MARCA.dominio} />
    </svg>
  );
}
