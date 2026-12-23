import { legalPages } from "@/content/legal";
import { WITHDRAW_LABEL } from "@/content/refund";
import { site } from "@/content/site";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <span>
          {site.name} · {site.contactEmail ?? <Pending>correo de contacto</Pending>}
        </span>
        <nav aria-label="Legal">
          <a href="/desistir">{WITHDRAW_LABEL}</a>
          {legalPages.map((page) => (
            <a key={page.slug} href={`/legal/${page.slug}`}>
              {page.title}
            </a>
          ))}
        </nav>
        <p>Las escenas 3D de esta web están hechas con Blender, no con el método de las clases.</p>
      </div>
    </footer>
  );
}

/** Dato que falta por parte de Mario. `launchBlockers` impide vender mientras quede alguno. */
export function Pending({ children }: { children: React.ReactNode }) {
  return <mark className="pending">Pendiente: {children}</mark>;
}
