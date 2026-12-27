import { and, desc, eq, gt } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { userAgentFromString } from "next/server";
import { AccountForm } from "@/components/account-form";
import { StudentShell } from "@/components/student-shell";
import { WITHDRAW_LABEL } from "@/content/refund";
import { site } from "@/content/site";
import { getDb } from "@/db";
import { sessions } from "@/db/schema";
import { hasAccess, lastPurchaseStatus } from "@/lib/access";
import { formatDate } from "@/lib/dates";
import { isOwner } from "@/lib/owner";
import { pendingWithdrawal, refundStatus, type RefundStatus } from "@/lib/refund";
import { requireUser } from "@/lib/session";
import { closeSession, updatePassword } from "./actions";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" });

export default async function AccountPage() {
  const user = await requireUser();
  const [active, refund, withdrawnAt, open] = await Promise.all([
    hasAccess(getDb(), user.email),
    refundStatus(getDb(), user.email),
    pendingWithdrawal(getDb(), user.email),
    getDb()
      .select()
      .from(sessions)
      .where(and(eq(sessions.userId, user.userId), gt(sessions.expiresAt, new Date())))
      .orderBy(desc(sessions.lastSeenAt)),
  ]);

  const closedStatus = active ? undefined : await lastPurchaseStatus(getDb(), user.email);

  return (
    <StudentShell current="cuenta">
      <div className="wrap narrow account">
        <h1>Mi cuenta</h1>

        {!active && (
          <section className="panel warning" role="alert">
            <h2>Tu acceso está cerrado</h2>
            <p>
              {closedStatus === "disputed"
                ? "Tu banco ha abierto una disputa por el pago. Hasta que se resuelva no puedes ver las clases."
                : "Te hemos devuelto el dinero, así que ya no puedes ver las clases."}
              {site.contactEmail && ` Si es un error, escríbeme a ${site.contactEmail}.`}
            </p>
          </section>
        )}

        {isOwner(user.userId) && (
          <section className="panel">
            <h2>Solo para ti</h2>
            <p>
              <Link href="/panel">Ver quién entra desde cada enlace</Link>
            </p>
          </section>
        )}

        <section className="panel">
          <h2>Tus datos</h2>
          <dl>
            <dt>Nombre</dt>
            <dd>{user.name}</dd>
            <dt>Correo</dt>
            <dd>{user.email}</dd>
            {refund && (
              <>
                <dt>Reembolso</dt>
                <dd>{withdrawnAt ? `Pedido el ${formatDate(withdrawnAt)}. Está pendiente` : refundLabel(refund)}</dd>
              </>
            )}
          </dl>
          {refund?.state === "available" && !withdrawnAt && (
            <Link href="/desistir" className="button withdraw">
              {WITHDRAW_LABEL}
            </Link>
          )}
        </section>

        <section className="panel">
          <h2>Sesiones abiertas</h2>
          <p>Si no reconoces alguna, ciérrala y cambia la contraseña.</p>
          <ul className="sessions">
            {open.map((session) => (
              <li key={session.id}>
                <div>
                  <strong>{deviceName(session.userAgent)}</strong>
                  <small>{session.id === user.id ? "Este dispositivo" : `Última vez: ${date.format(session.lastSeenAt)}`}</small>
                </div>
                {session.id !== user.id && (
                  <form action={closeSession}>
                    <input type="hidden" name="id" value={session.id} />
                    <button className="link-button" type="submit">
                      Cerrar
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2>Cambiar la contraseña</h2>
          <AccountForm action={updatePassword} fields={["current", "next"]} submit="Cambiar contraseña" />
        </section>
      </div>
    </StudentShell>
  );
}

function refundLabel(refund: RefundStatus): string {
  switch (refund.state) {
    case "available":
      return `Puedes pedirlo hasta el ${formatDate(refund.until)}, mientras no empieces ninguna clase`;
    case "waived":
      return `Ya no puedes pedirlo: empezaste las clases el ${formatDate(refund.at)}`;
    case "expired":
      return "El plazo de 14 días ya ha pasado";
  }
}

function deviceName(userAgent: string | null): string {
  const { browser, os } = userAgentFromString(userAgent ?? undefined);
  return [browser.name, os.name].filter(Boolean).join(" en ") || "Dispositivo desconocido";
}
