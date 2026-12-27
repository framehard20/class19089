import Link from "next/link";
import { Brand } from "@/components/brand";
import { logOut } from "@/app/cuenta/actions";
import "@/app/alumnos.css";

export function StudentShell({ current, children }: { current?: "clases" | "cuenta"; children: React.ReactNode }) {
  const link = (href: "/clases" | "/cuenta", label: string) => (
    <Link href={href} aria-current={href === `/${current}` ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <div className="student">
      <header className="student-nav">
        <div className="wrap nav-row">
          <Link href="/clases" className="brand">
            <Brand />
          </Link>
          <nav aria-label="Alumnos">
            {link("/clases", "Clases")}
            {link("/cuenta", "Mi cuenta")}
            <form action={logOut}>
              <button type="submit">Salir</button>
            </form>
          </nav>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
