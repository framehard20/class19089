import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StudentShell } from "@/components/student-shell";
import { getDb } from "@/db";
import { launchBindings, launchTotal } from "@/lib/launch-list";
import { linkStats, signupRate } from "@/lib/link-stats";
import { isOwner } from "@/lib/owner";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Mis enlaces", robots: { index: false } };

const number = new Intl.NumberFormat("es-ES", { useGrouping: "always" });
const DAY = 24 * 60 * 60 * 1000;
const periods = [
  { key: "", label: "Todo", days: 0 },
  { key: "7", label: "7 días", days: 7 },
  { key: "1", label: "24 horas", days: 1 },
];

/** Panel privado del dueño: para cualquier otra cuenta, esta página no existe. */
export default async function PanelPage({ searchParams }: { searchParams: Promise<{ dias?: string | string[] }> }) {
  const user = await requireUser();
  if (!isOwner(user.userId)) notFound();

  const { dias } = await searchParams;
  const period = periods.find(({ key }) => key === dias) ?? periods[0];
  const rows = await linkStats(getDb(), period.days ? new Date(new Date().getTime() - period.days * DAY) : undefined);
  const { db: launchDb } = launchBindings();
  const saved = launchDb && (await launchTotal(launchDb));
  const total = rows.reduce((sum, row) => ({ visits: sum.visits + row.visits, signups: sum.signups + row.signups }), {
    visits: 0,
    signups: 0,
  });

  return (
    <StudentShell>
      <div className="wrap narrow account">
        <h1>Mis enlaces</h1>
        {saved !== undefined && (
          <p className="lead">
            Correos en la lista: <strong>{number.format(saved)}</strong>
          </p>
        )}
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
                  <th scope="col">Dejan su correo</th>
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
      </div>
    </StudentShell>
  );
}

function Figures(row: { visits: number; signups: number }) {
  return (
    <>
      <td>{number.format(row.visits)}</td>
      <td>
        {number.format(row.signups)} <small>{number.format(signupRate(row))} %</small>
      </td>
    </>
  );
}
