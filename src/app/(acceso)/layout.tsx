import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Brand } from "@/components/brand";
import "../alumnos.css";

export const metadata: Metadata = { robots: { index: false } };

export default async function AccessLayout({ children }: LayoutProps<"/">) {
  // La CSP lleva un nonce distinto en cada petición, así que ninguna de estas páginas puede ser estática
  await connection();

  return (
    <main className="access">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="access-scene" src="/3d/animados.webp" alt="" />
      <div className="access-panel">
        <Link href="/" className="brand">
          <Brand />
        </Link>
        <div className="access-card">{children}</div>
      </div>
    </main>
  );
}
