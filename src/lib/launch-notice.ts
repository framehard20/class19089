import { launchEmail } from "@/content/emails";
import { launchBlockers } from "@/content/site";

/** Lo que se usa de la base de datos D1 de Cloudflare. */
export type NoticeDb = {
  prepare(sql: string): {
    bind(...values: (string | number)[]): {
      run(): Promise<unknown>;
      all<T>(): Promise<{ results: T[] }>;
    };
  };
};

export type NoticeEnv = {
  LAUNCH_DB: NoticeDb;
  SITE_URL: string;
  EMAIL_FROM: string;
  RESEND_API_KEY?: string;
  /** Avisos al día. Con 0 no se envía ninguno */
  LAUNCH_NOTICES_PER_DAY?: string;
};

/** Lo máximo que admite Resend en una petición. */
const BATCH = 100;
/** Resend recuerda un envío 24 horas. Después, repetirlo podría mandar el correo dos veces. */
const RETRY_HOURS = 23;

/**
 * Envía el aviso de que se ha abierto la venta a quien lo pidió, por orden de llegada y una sola vez a cada uno.
 * Lo llama Cloudflare cada hora. Devuelve cuántos correos ha aceptado Resend.
 */
export async function sendLaunchNotices(env: NoticeEnv, blockers = launchBlockers()): Promise<number> {
  const perDay = Number(env.LAUNCH_NOTICES_PER_DAY ?? 0);
  if (!(perDay > 0)) return 0;
  // Nadie debe recibir el aviso con la venta cerrada
  if (blockers.length > 0) throw new Error(`Aviso del lanzamiento sin enviar. Falta: ${blockers.join(", ")}`);
  if (!env.RESEND_API_KEY) throw new Error("Aviso del lanzamiento sin enviar. Falta RESEND_API_KEY");

  const db = env.LAUNCH_DB;
  const [pending] = await rows<{ id: string; expired: number }>(
    db,
    `SELECT notice_id AS id, notice_at < datetime('now', ?1) AS expired FROM launch_list
     WHERE notice_id IS NOT NULL AND notified_at IS NULL ORDER BY notice_at LIMIT 1`,
    `-${RETRY_HOURS} hours`,
  );
  if (pending?.expired) throw new Error(`No se sabe si salió el envío ${pending.id}. Hay que mirarlo en Resend`);

  const id = pending?.id ?? (await claim(db, perDay));
  const people = await rows<{ email: string }>(
    db,
    "SELECT email FROM launch_list WHERE notice_id = ?1 AND notified_at IS NULL ORDER BY email",
    id,
  );
  if (people.length === 0) return 0;

  const response = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `launch/${id}`,
      // Un correo mal escrito no frena a los demás
      "x-batch-validation": "permissive",
    },
    body: JSON.stringify(
      people.map(({ email }) => ({ from: env.EMAIL_FROM, to: email, ...launchEmail(env.SITE_URL) })),
    ),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    // Con un 4xx es seguro que no ha salido ninguno. El 409 es la excepción: ese envío ya se había pedido
    if (response.status < 500 && response.status !== 409) {
      await db.prepare("UPDATE launch_list SET notice_id = NULL, notice_at = NULL WHERE notice_id = ?1").bind(id).run();
    }
    throw new Error(`Resend ha respondido ${response.status} al aviso del lanzamiento`);
  }

  await db.prepare("UPDATE launch_list SET notified_at = datetime('now') WHERE notice_id = ?1").bind(id).run();
  const { errors = [] } = (await response.json()) as { errors?: unknown[] };
  if (errors.length > 0) console.warn(`Resend ha rechazado ${errors.length} correos del envío ${id}`);
  return people.length - errors.length;
}

/** Aparta a los siguientes antes de enviar, para que dos ejecuciones a la vez no escriban a la misma persona. */
async function claim(db: NoticeDb, perDay: number): Promise<string> {
  const id = crypto.randomUUID();
  await db
    .prepare(
      `UPDATE launch_list SET notice_id = ?1, notice_at = datetime('now') WHERE email IN (
         SELECT email FROM launch_list WHERE notice_id IS NULL ORDER BY created_at, email
         LIMIT max(0, min(?2, ?3 - (SELECT COUNT(*) FROM launch_list WHERE notice_at >= date('now')))))`,
    )
    .bind(id, BATCH, perDay)
    .run();
  return id;
}

/** Cumple lo que dice la política de privacidad: 30 días después del aviso o, si no se abre la venta, un año. */
export async function purgeLaunchList(db: NoticeDb) {
  await db
    .prepare("DELETE FROM launch_list WHERE notified_at < datetime('now', ?1) OR created_at < datetime('now', ?2)")
    .bind("-29 days", "-364 days")
    .run();
}

const rows = async <T>(db: NoticeDb, sql: string, ...values: (string | number)[]) =>
  (await db.prepare(sql).bind(...values).all<T>()).results;
