import type { ReactNode } from "react";
import TableWrap from "@/components/ui/TableWrap";

/** Tabla de datos: la primera columna nombra la fila y las demás son números. */
export default function DataTable({
  caption,
  showCaption = false,
  head,
  rows,
  textColumns = [],
  tall = false,
}: {
  caption: string;
  showCaption?: boolean;
  head: string[];
  rows: { key: string; cells: ReactNode[] }[];
  /** Columnas que son texto y no números (van a la izquierda). */
  textColumns?: number[];
  /** Muchas filas: la tabla se desliza adentro de su cuadro. */
  tall?: boolean;
}) {
  const align = (k: number) => (k > 0 && !textColumns.includes(k) ? "num" : undefined);
  return (
    <TableWrap label={caption} className={tall ? "baja" : undefined}>
      <table className="tabla">
        <caption className={showCaption ? undefined : "sr-only"}>{caption}</caption>
        <thead>
          <tr>
            {head.map((h, k) => (
              <th key={h} scope="col" className={align(k)}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((c, k) =>
                k === 0 ? (
                  <th key={k} scope="row">
                    {c}
                  </th>
                ) : (
                  <td key={k} className={align(k)}>
                    {c}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </TableWrap>
  );
}
