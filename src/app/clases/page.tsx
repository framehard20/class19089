import type { Metadata } from "next";
import { StudentShell } from "@/components/student-shell";
import { topics } from "@/content/landing";
import { getDb } from "@/db";
import { formatDate } from "@/lib/dates";
import { refundStatus } from "@/lib/refund";
import { requireStudent } from "@/lib/session";

export const metadata: Metadata = { title: "Clases", robots: { index: false } };

export default async function ClassesPage() {
  const student = await requireStudent();
  const refund = await refundStatus(getDb(), student.email);

  return (
    <StudentShell current="clases">
      <section className="wrap welcome">
        <div className="stack">
          <h1>
            Hola, <em>{student.name}</em>
          </h1>
          <p className="lead">
            Soy Mario. Tu acceso ya está abierto, pero todavía no hay clases publicadas: estoy preparando la primera. La
            verás aquí, sin pagar nada más.
          </p>
          {refund?.state === "available" && (
            <p>
              Tienes hasta el <strong>{formatDate(refund.until)}</strong> para pedir el reembolso.
            </p>
          )}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/3d/animados.webp" alt="Yiltec saluda con una claqueta en la mano" />
      </section>

      <section className="wrap">
        <h2 className="section-title">Lo que vas a aprender</h2>
        <ul className="subjects">
          {topics.map((topic) => (
            <li key={topic.image}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/3d/${topic.image}.webp`} alt="" loading="lazy" />
              <div>
                <h3>{topic.title}</h3>
                <span className="tag">En camino</span>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </StudentShell>
  );
}
