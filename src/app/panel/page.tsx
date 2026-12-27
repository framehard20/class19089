import type { Metadata } from "next";
import Link from "next/link";
import { CustomerList } from "@/components/customer-list";
import { StudentShell } from "@/components/student-shell";
import { ChangePhoneForm, RenewCodesForm } from "@/components/two-factor-forms";
import { getDb } from "@/db";
import { findCustomers, recentActivity } from "@/lib/customers";
import { formatDateTime } from "@/lib/dates";
import { deviceName } from "@/lib/device";
import { launchBindings, launchTotal } from "@/lib/launch-list";
import { linkStats, signupRate } from "@/lib/link-stats";
import { requireAdmin } from "@/lib/session";
import { recoveryCodesLeft } from "@/lib/two-factor";

export const metadata: Metadata = { title: "Panel", robots: { index: false } };

const number = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
const DAY = 24 * 60 * 60 * 1000;
const periods = [
  { key: "", label: "Todo", days: 0 },
  { key: "7", label: "7 días", days: 7 },
  { key: "1", label: "24 horas", days: 1 },
];

const activity: Record<string, string> = {
  signup: "Cuenta creada",
  login: "Entrada con contraseña",
  login_failed: "Contraseña incorrecta",
  password_reset: "Contraseña recuperada por correo",
  password_changed: "Contraseña cambiada",
  logout: "Sesión cerrada",
  session_closed: "Otra sesión cerrada",
  two_factor_enabled: "Authy activado",
  two_factor_ok: "Entrada al panel con Authy",
  two_factor_failed: "Código del panel incorrecto",
  two_factor_removed: "Authy quitado",
  recovery_code_used: "Entrada con código de recuperación",
  recovery_codes_renewed: "Códigos de recuperación nuevos",
};

/** Panel de administrador: exige ser el dueño y haber pasado el doble factor. */
export default async function PanelPage({ searchParams }: { searchParams: Promise<{ dias?: string | string[] }> }) {
  const user = await requireAdmin();

  const { dias } = await searchParams;
  const period = periods.find(({ key }) => key === dias) ?? periods[0];
  const [rows, customers, events, codesLeft] = await Promise.all([
    linkStats(getDb(), period.days ? new Date(new Date().getTime() - period.days * DAY) : undefined),
    findCustomers(getDb()),
    recentActivity(getDb(), user.userId),
    recoveryCodesLeft(getDb(), user.userId),
  ]);
  const { db: launchDb } = launchBindings();
  const saved = launchDb && (await launchTotal(launchDb));
  const total = rows.reduce(
    (sum, row) => ({ visits: sum.visits + row.visits, signups: sum.signups + row.signups, sales: sum.sales + row.sales }),
    { visits: 0, signups: 0, sales: 0 },
  );

  return (
    <StudentShell>
      <div className="wrap narrow account">
        <h1>Panel de administrador</h1>
        {saved !== undefined && (
          <p className="lead">
            Correos en la lista: <strong>{number.format(saved)}</strong>
          </p>
        )}
        <h2>De dónde viene la gente</h2>
        <nav className="periods" aria-label="Periodo">
          {periods.map(({ key, label }) => (
            <Link key={label} href={key ? `/panel?dias=${key}` : "/panel"} aria-current={key === period.key ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>

        <section className="panel">
          {rows.length === 0 ? (
            <p>Todavía no ha entrado nadie en este periodo.</p>
          ) : (
            <table className="stats">
              <thead>
                <tr>
                  <th scope="col">Enlace</th>
                  <th scope="col">Visitas</th>
                  <th scope="col">Correos</th>
                  <th scope="col">Ventas</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.link ?? ""}>
                    <th scope="row">{row.link ?? "Otros"}</th>
                    <Figures {...row} />
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <Figures {...total} />
                </tr>
              </tfoot>
            </table>
          )}
        </section>

        <p className="fine">
          Recargar la web cuenta como otra visita. Las tuyas no cuentan si has entrado en tu cuenta en ese navegador. «Otros»
          son los que llegan sin un enlace de vídeo. Para medir uno nuevo, comparte <code>yiltec.es/?v=nombre</code>.
        </p>

        <h2>Alumnos y compras</h2>
        <section className="panel">
          <CustomerList initial={customers} />
        </section>

        <h2>Seguridad</h2>
        <section className="panel">
          <h3>Últimos movimientos de tu cuenta</h3>
          <ul className="sessions">
            {events.map((event) => (
              <li key={event.id}>
                <div>
                  <strong>{activity[event.type] ?? event.type}</strong>
                  <small>
                    {formatDateTime(event.at)} · {deviceName(event.userAgent)}
                  </small>
                </div>
              </li>
            ))}
          </ul>
          <p>
            Te quedan <strong>{codesLeft}</strong> códigos de recuperación.
          </p>
          <details>
            <summary>Crear códigos de recuperación nuevos</summary>
            <p>Los que tengas guardados dejarán de valer.</p>
            <RenewCodesForm />
          </details>
          <details>
            <summary>Cambiar de móvil</summary>
            <p>Quita Authy y te deja configurarlo de nuevo. Hazlo con el móvil nuevo a mano.</p>
            <ChangePhoneForm />
          </details>
        </section>
      </div>
    </StudentShell>
  );
}

function Figures(row: { visits: number; signups: number; sales: number }) {
  return (
    <>
      <td>{number.format(row.visits)}</td>
      <td>
        {number.format(row.signups)} <small>{number.format(signupRate(row))} %</small>
      </td>
      <td>{number.format(row.sales)}</td>
    </>
  );
}
