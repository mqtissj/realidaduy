import Header from "@/components/layout/Header";
import BottomNav from "@/components/layout/BottomNav";
import Footer from "@/components/layout/Footer";

/**
 * Marco del sitio: cabecera, pie y navegación inferior.
 * Lo usan el route group (chrome) y la página 404; las páginas de inserción
 * (/embed/…) deliberadamente no lo usan: van dentro del iframe de un medio.
 */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <Footer />
      <BottomNav />
    </>
  );
}
