import { Brand } from "@/components/brand";
import { legalPages } from "@/content/legal";
import { WITHDRAW_LABEL } from "@/content/refund";
import { site } from "@/content/site";

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <Brand light />
        {site.contactEmail && <span>{site.contactEmail}</span>}
        <nav aria-label="Legal">
          <a href="/desistir">{WITHDRAW_LABEL}</a>
          {legalPages.map((page) => (
            <a key={page.slug} href={`/legal/${page.slug}`}>
              {page.title}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
