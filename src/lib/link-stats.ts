import { and, count, desc, gte, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { funnelEvents } from "@/db/schema";

export type LinkStats = { link: string | null; visits: number; signups: number; sales: number };

/** Visitas, apuntados y ventas de cada enlace `?v=`. Sin etiqueta, `link` es null. No contiene ningún correo. */
export async function linkStats(db: Pick<Db, "select">, since?: Date): Promise<LinkStats[]> {
  const visits = count(sql`case when ${funnelEvents.type} = 'visit' then 1 end`);
  const signups = count(sql`case when ${funnelEvents.type} = 'launch_signup' then 1 end`);
  const sales = count(sql`case when ${funnelEvents.type} = 'payment_completed' then 1 end`);
  return db
    .select({ link: funnelEvents.utmContent, visits, signups, sales })
    .from(funnelEvents)
    .where(
      and(
        inArray(funnelEvents.type, ["visit", "launch_signup", "payment_completed"]),
        since ? gte(funnelEvents.createdAt, since) : undefined,
      ),
    )
    .groupBy(funnelEvents.utmContent)
    // Quien se apunta ha entrado antes: sin ninguna visita, es una prueba
    .having(sql`${visits} > 0`)
    .orderBy(desc(sales), desc(signups), desc(visits));
}

/** De cada 100 visitas, cuántas se apuntan. */
export const signupRate = ({ visits, signups }: Pick<LinkStats, "visits" | "signups">) =>
  visits === 0 ? 0 : Math.round((signups / visits) * 1000) / 10;
