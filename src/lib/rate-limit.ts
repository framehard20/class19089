import { sql } from "drizzle-orm";
import type { Db } from "@/db";
import { rateLimits } from "@/db/schema";
import { sha256 } from "./tokens";

export type Limit = { key: string; max: number; minutes: number };

/** Suma un intento a cada límite. Devuelve `false` si se ha pasado alguno. */
export async function withinLimits(db: Db, limits: Limit[]): Promise<boolean> {
  let allowed = true;
  for (const { key, max, minutes } of limits) {
    const resetsAt = sql`now() + make_interval(mins => ${minutes}::int)`;
    const [row] = await db
      .insert(rateLimits)
      .values({ key: sha256(key), count: 1, resetsAt })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: {
          count: sql`case when ${rateLimits.resetsAt} <= now() then 1 else ${rateLimits.count} + 1 end`,
          resetsAt: sql`case when ${rateLimits.resetsAt} <= now() then ${resetsAt} else ${rateLimits.resetsAt} end`,
        },
      })
      .returning({ count: rateLimits.count });
    if (row.count > max) allowed = false;
  }
  return allowed;
}
