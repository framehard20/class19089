import { and, asc, eq, isNull } from "drizzle-orm";
import { refundWaivedEmail, withdrawalCancelledNotice } from "@/content/emails";
import { waiverText } from "@/content/refund";
import type { Db } from "@/db";
import { purchases, withdrawals } from "@/db/schema";
import type { SendEmail } from "./email";

const DAY = 24 * 60 * 60_000;
export const REFUND_DAYS = 14;

type Purchase = typeof purchases.$inferSelect;
export type RefundStatus = { state: "available"; until: Date } | { state: "waived"; at: Date } | { state: "expired"; at: Date };

export function statusOf(purchase: Purchase, now = new Date()): RefundStatus {
  if (purchase.refundWaivedAt) return { state: "waived", at: purchase.refundWaivedAt };
  const until = new Date(purchase.createdAt.getTime() + REFUND_DAYS * DAY);
  // Un día de margen: el plazo dura hasta que acaba el día 14
  if (now.getTime() >= until.getTime() + DAY) return { state: "expired", at: until };
  return { state: "available", until };
}

/** Compras en vigor de ese correo, de la más antigua a la más nueva */
export const paidPurchases = (db: Db, email: string): Promise<Purchase[]> =>
  db
    .select()
    .from(purchases)
    .where(and(eq(purchases.email, email), eq(purchases.status, "paid")))
    .orderBy(asc(purchases.createdAt));

/**
 * `undefined` si no hay ninguna compra en vigor. Si alguien paga dos veces por error,
 * cuenta la primera, y la segunda conserva su reembolso.
 */
export async function refundStatus(db: Db, email: string, now = new Date()): Promise<RefundStatus | undefined> {
  const [purchase] = await paidPurchases(db, email);
  return purchase && statusOf(purchase, now);
}

/** Fecha en que pidió la devolución, si está pendiente */
export async function pendingWithdrawal(db: Db, email: string): Promise<Date | undefined> {
  const [row] = await db
    .select({ at: withdrawals.createdAt })
    .from(withdrawals)
    .innerJoin(purchases, eq(purchases.id, withdrawals.purchaseId))
    .where(
      and(
        eq(purchases.email, email),
        eq(purchases.status, "paid"),
        eq(withdrawals.outcome, "accepted"),
        isNull(withdrawals.cancelledAt),
      ),
    )
    .orderBy(asc(withdrawals.createdAt))
    .limit(1);
  return row?.at;
}

/**
 * Guarda que el alumno acepta perder el reembolso y retira la devolución que tuviera pedida.
 * Sin el correo de confirmación la renuncia no vale, así que si no se puede enviar lanza un error
 * y el reembolso sigue en pie.
 */
export async function waiveRefund(
  db: Db,
  send: SendEmail,
  email: string,
  options: { notify?: string | null; now?: Date } = {},
): Promise<boolean> {
  const now = options.now ?? new Date();
  const [purchase] = await paidPurchases(db, email);
  if (!purchase || purchase.refundWaivedAt) return false;

  const cancels = (await pendingWithdrawal(db, email)) !== undefined;
  const text = waiverText(cancels);
  await send({ to: email, ...refundWaivedEmail(now, text) });
  // Se avisa antes de abrir la clase, para que Mario no devuelva un dinero que ya no toca devolver
  if (cancels && options.notify) await send({ to: options.notify, ...withdrawalCancelledNotice(email) });

  return db.transaction(async (tx) => {
    const updated = await tx
      .update(purchases)
      .set({ refundWaivedAt: now, refundWaiverText: text })
      .where(and(eq(purchases.id, purchase.id), eq(purchases.status, "paid"), isNull(purchases.refundWaivedAt)))
      .returning({ id: purchases.id });
    if (updated.length === 0) return false;
    await tx
      .update(withdrawals)
      .set({ cancelledAt: now })
      .where(and(eq(withdrawals.purchaseId, purchase.id), isNull(withdrawals.cancelledAt)));
    return true;
  });
}
