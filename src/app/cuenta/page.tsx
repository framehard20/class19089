import { and, desc, eq, gt } from "drizzle-orm";
import type { Metadata } from "next";
import { userAgentFromString } from "next/server";
import { AccountForm } from "@/components/account-form";
import { StudentShell } from "@/components/student-shell";
import { site } from "@/content/site";
import { getDb } from "@/db";
import { sessions } from "@/db/schema";
import { hasAccess } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { closeSession, updatePassword } from "./actions";

export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" });

export default async function AccountPage() {
  const user = await requireUser();
  const [active, open] = await Promise.all([
    hasAccess(getDb(), user.email),
    getDb()
      .select()
      .from(sessions)
      .where(and(eq(sessions.userId, user.userId), gt(sessions.expiresAt, new Date())))
      .orderBy(desc(sessions.lastSeenAt)),
  ]);

  return (
    <StudentShell current="cuenta">
      <div className="wrap narrow account">
        <h1>Mi cuenta</h1>

        {!active && (
          <section className="panel warning" role="alert">
            <h2>Tu acceso está cerrado</h2>
            <p>
              Tu pago se ha devuelto o está en disputa con el banco, por eso no puedes ver las clases.
              {site.contactEmail && ` Si es un error, escríbeme a ${site.contactEmail}.`}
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
          </dl>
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

function deviceName(userAgent: string | null): string {
  const { browser, os } = userAgentFromString(userAgent ?? undefined);
  return [browser.name, os.name].filter(Boolean).join(" en ") || "Dispositivo desconocido";
}
