import { and, eq } from "drizzle-orm";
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
