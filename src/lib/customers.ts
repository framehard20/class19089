import { and, desc, eq, ilike, isNull, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { auditLog, purchases, users, withdrawals } from "@/db/schema";

const CUSTOMERS_SHOWN = 50;
export type Customer = {
  id: string;
  email: string;
  name: string | null;
  status: (typeof purchases.$inferSelect)["status"];
  /** Ha pedido la devolución y aún no se le ha hecho */
  withdrawing: boolean;
  boughtAt: Date;
};

/** Las compras más recientes, o las que contienen `search` en el correo. */
export async function findCustomers(db: Db, search = ""): Promise<Customer[]> {
  const pending = db
    .select({ one: sql`1` })
    .from(withdrawals)
    .where(
      and(eq(withdrawals.purchaseId, purchases.id), eq(withdrawals.outcome, "accepted"), isNull(withdrawals.cancelledAt)),
    );
  return db
    .select({
      id: purchases.id,
      email: purchases.email,
      name: users.name,
      status: purchases.status,
      withdrawing: sql<boolean>`${purchases.status} = 'paid' and exists ${pending}`,
      boughtAt: purchases.createdAt,
    })
    .from(purchases)
    .leftJoin(users, eq(users.email, purchases.email))
    .where(search ? ilike(purchases.email, `%${search.replace(/[\\%_]/g, "\\$&")}%`) : undefined)
    .orderBy(desc(purchases.createdAt))
    .limit(CUSTOMERS_SHOWN);
}

/** Lo último que ha pasado en una cuenta. */
export const recentActivity = (db: Db, userId: string) =>
  db
    .select({ id: auditLog.id, type: auditLog.type, userAgent: auditLog.userAgent, at: auditLog.createdAt })
    .from(auditLog)
    .where(eq(auditLog.userId, userId))
    .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
    .limit(8);
