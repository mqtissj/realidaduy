import type { Category } from "@/lib/types";

/** Los temas de los indicadores, en el orden en que se muestran. */
export const CATEGORIES: { id: Category; name: string }[] = [
  { id: "poblacion", name: "Población" },
  { id: "trabajo", name: "Trabajo" },
  { id: "economia", name: "Economía" },
  { id: "sociedad", name: "Sociedad" },
  { id: "seguridad", name: "Seguridad" },
];
