import { and, desc, eq } from "drizzle-orm";
import type { Db } from "@/db";
import { purchases } from "@/db/schema";

/** Un reembolso o una disputa cambian el estado de la compra, y con él se pierde el acceso al momento. */
export async function hasAccess(db: Db, email: string): Promise<boolean> {
  const rows = await db
    .select({ id: purchases.id })
    .from(purchases)
    .where(and(eq(purchases.email, email), eq(purchases.status, "paid")))
    .limit(1);
  return rows.length > 0;
}

/** Para explicar por qué está cerrado el acceso */
export async function lastPurchaseStatus(db: Db, email: string) {
  const [purchase] = await db
    .select({ status: purchases.status })
    .from(purchases)
    .where(eq(purchases.email, email))
    .orderBy(desc(purchases.createdAt))
    .limit(1);
  return purchase?.status;
}
