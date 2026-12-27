import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { LAUNCH_CONSENT } from "@/content/launch";

/** Lo que se usa de la base de datos D1 de Cloudflare. */
export type LaunchDb = {
  prepare(sql: string): {
    bind(...values: string[]): { run(): Promise<{ success: boolean }> };
    first<T>(column: string): Promise<T | null>;
  };
};
export type LaunchLimit = {
  limit(options: { key: string }): Promise<{ success: boolean }>;
};

declare global {
  interface CloudflareEnv {
    LAUNCH_DB?: LaunchDb;
    LAUNCH_LIMIT?: LaunchLimit;
  }
}

export const signupSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  /** Campo oculto: solo lo rellenan los robots */
  web: z.string().max(200).optional(),
});

/** Guarda el correo. Si ya estaba, no cambia nada y tampoco lo dice. Falla si no se ha podido guardar. */
export async function addToLaunchList(db: LaunchDb, email: string) {
  const { success } = await db
    .prepare(
      "INSERT INTO launch_list (email, consent) VALUES (?1, ?2) ON CONFLICT (email) DO NOTHING",
    )
    .bind(email, LAUNCH_CONSENT)
    .run();
  if (!success) throw new Error("No se ha guardado el correo");
}

/** Con menos gente que esta, el contador no enseña ningún número. */
export const LAUNCH_COUNT_FROM = 25;

/** El número exacto. Solo para el panel privado. */
export const launchTotal = async (db: LaunchDb) =>
  (await db
    .prepare("SELECT COUNT(*) AS total FROM launch_list")
    .first<number>("total")) ?? 0;

/** Cuántos correos hay guardados, o null si todavía son pocos para enseñarlo. */
export async function launchCount(db: LaunchDb) {
  const total = await launchTotal(db);
  return total >= LAUNCH_COUNT_FROM ? total : null;
}

export function launchBindings(): { db?: LaunchDb; limit?: LaunchLimit } {
  try {
    const { env } = getCloudflareContext();
    return { db: env.LAUNCH_DB, limit: env.LAUNCH_LIMIT };
  } catch {
    return {};
  }
}
