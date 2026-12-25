import Link from "next/link";
import { CountrySilhouette, Silhouette } from "@/components/map/Shapes";
import { departmentPopulation, places } from "@/lib/data/charts";
import { formatNumber } from "@/lib/format";

/** Los 19 con su silueta, para encontrar el propio de un vistazo. */
export default function DepartmentList() {
  return (
    <ul className="deptos">
      {places.map((p) => (
        <li key={p.id}>
          <Link href={`/departamentos/${p.slug}`}>
            <Silhouette id={p.id} />
            <span>{p.name}</span>
            <small>{formatNumber(departmentPopulation[p.id])} personas</small>
          </Link>
        </li>
      ))}
      <li>
        <Link href="/mapa">
          <CountrySilhouette />
          <span>En el mapa</span>
          <small>Los 19 juntos</small>
        </Link>
      </li>
    </ul>
  );
}
