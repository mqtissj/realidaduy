/** Leyenda de los mapas por valor: los cinco tonos con sus cortes. */
export function SequentialLegend({
  breaks,
  format,
  title,
}: {
  breaks: number[];
  format: (v: number) => string;
  title: string;
}) {
  const cuts = breaks.map(format);
  return (
    <div className="leyenda">
      <p>{title}</p>
      <div className="tonos" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((t) => (
          <i key={t} className={`t${t}`} />
        ))}
      </div>
      <div className="cortes" aria-hidden="true">
        {cuts.map((c, k) => (
          <span key={k}>{c}</span>
        ))}
      </div>
      <p className="sr-only">Escala de menor (claro) a mayor (oscuro). Cortes: {cuts.join(", ")}.</p>
    </div>
  );
}

/** Leyenda de los mapas por categoría (partidos): color y nombre. */
export function CategoricalLegend({
  items,
  title,
}: {
  items: { color: string; label: string }[];
  title: string;
}) {
  return (
    <div className="leyenda">
      <p>{title}</p>
      <ul>
        {items.map((item) => (
          <li key={item.label}>
            <Swatch color={item.color} />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** El cuadradito de color de un partido. Siempre va con su nombre al lado. */
export function Swatch({ color }: { color: string }) {
  return (
    <svg className="pto" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
      <rect width="12" height="12" fill={color} />
    </svg>
  );
}
