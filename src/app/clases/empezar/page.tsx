import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StartLessonsForm } from "@/components/start-lessons-form";
import { StudentShell } from "@/components/student-shell";
import { waiverText } from "@/content/refund";
import { site } from "@/content/site";
import { getDb } from "@/db";
import { formatDate } from "@/lib/dates";
import { lessonPath } from "@/lib/lesson-path";
import { pendingWithdrawal, refundStatus } from "@/lib/refund";
import { requireStudent } from "@/lib/session";

export const metadata: Metadata = { title: "Antes de empezar", robots: { index: false } };

export default async function StartPage({ searchParams }: PageProps<"/clases/empezar">) {
  const student = await requireStudent();
  if (!site.firstLessonReady) redirect("/clases");
  const { clase } = await searchParams;
  const refund = await refundStatus(getDb(), student.email);
  if (refund?.state !== "available") redirect(lessonPath(clase));

  const withdrawnAt = await pendingWithdrawal(getDb(), student.email);

  return (
    <StudentShell current="clases">
      <div className="wrap narrow account">
        <h1>Antes de tu primera clase</h1>
        <section className="panel">
          <h2>Si empiezas, pierdes el reembolso</h2>
          <p>
            Ahora mismo puedes pedir que te devuelva el dinero hasta el <strong>{formatDate(refund.until)}</strong>. En cuanto abras esta
            clase, ya no podrás. Si algo no funciona, conservas tus derechos como consumidor.
          </p>
          {withdrawnAt && (
            <p>
              El {formatDate(withdrawnAt)} pediste la devolución. <strong>Si empiezas la clase, la retiras.</strong>
            </p>
          )}
          <p>Te enviaremos un correo que lo confirma. Este aviso solo sale una vez.</p>
          <StartLessonsForm slug={typeof clase === "string" ? clase : ""} waiver={waiverText(withdrawnAt !== undefined)} />
          <p>
            <Link href="/clases">Todavía no, volver sin perder el reembolso</Link>
          </p>
        </section>
      </div>
    </StudentShell>
  );
}
