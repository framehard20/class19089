import { Brand } from "@/components/brand";
import { legalPages } from "@/content/legal";
import { site } from "@/content/site";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <Brand light />
        <span>{site.contactEmail ?? <Pending>correo de contacto</Pending>}</span>
        <nav aria-label="Legal">
          {legalPages.map((page) => (
            <a key={page.slug} href={`/legal/${page.slug}`}>
              {page.title}
            </a>
          ))}
        </nav>
        <p>Los personajes de esta web están animados con IA. Las demás escenas 3D están hechas con Blender.</p>
      </div>
    </footer>
  );
}

/** Dato que falta por parte de Mario. `launchBlockers` impide vender mientras quede alguno. */
export function Pending({ children }: { children: React.ReactNode }) {
  return <mark className="pending">Pendiente: {children}</mark>;
}
