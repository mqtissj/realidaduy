import { shapeHref, type MapFrame } from "@/lib/shapes";

/** Dónde queda: el mapa claro y uno, dos o tres territorios marcados, cada uno con el color de sus barras. */
export default function LocationMap({ frame, marked }: { frame: MapFrame; marked: { id: string; name: string }[] }) {
  const names = new Intl.ListFormat("es-UY").format(marked.map((m) => m.name));
  const where = frame.layer === "municipios-montevideo" ? "Montevideo" : "Uruguay";
  return (
    <svg
      className="ubicacion"
      viewBox={`0 0 ${frame.w} ${frame.h}`}
      role="img"
      aria-label={`Dónde ${marked.length === 1 ? "queda" : "quedan"} ${names} en el mapa de ${where}`}
    >
      {Object.keys(frame.centers).map((id) => {
        const k = marked.findIndex((m) => m.id === id);
        return <use key={id} className={["ub-a", "ub-b", "ub-c"][k]} href={shapeHref(frame.layer, id)} />;
      })}
    </svg>
  );
}
