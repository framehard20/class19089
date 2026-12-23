import { and, asc, eq, isNull } from "drizzle-orm";
import { refundWaivedEmail } from "@/content/emails";
import { REFUND_WAIVER } from "@/content/refund";
import type { Db } from "@/db";
import { purchases } from "@/db/schema";
import type { SendEmail } from "./email";

const DAY = 24 * 60 * 60_000;
export const REFUND_DAYS = 14;

export type RefundStatus = { state: "available"; until: Date } | { state: "waived"; at: Date } | { state: "expired" };

/** `undefined` si no hay ninguna compra en vigor */
export async function refundStatus(db: Db, email: string, now = new Date()): Promise<RefundStatus | undefined> {
  const purchase = await currentPurchase(db, email);
  if (!purchase) return undefined;
  if (purchase.refundWaivedAt) return { state: "waived", at: purchase.refundWaivedAt };
  // Un día de margen: el plazo dura hasta que acaba el día 14
  if (now.getTime() >= purchase.createdAt.getTime() + (REFUND_DAYS + 1) * DAY) return { state: "expired" };
  return { state: "available", until: new Date(purchase.createdAt.getTime() + REFUND_DAYS * DAY) };
}

/**
 * Guarda que el alumno acepta perder el reembolso. Sin el correo de confirmación la renuncia no vale,
 * así que si no se puede enviar lanza un error y el reembolso sigue en pie.
 */
export async function waiveRefund(db: Db, send: SendEmail, email: string, now = new Date()): Promise<boolean> {
  const purchase = await currentPurchase(db, email);
  if (!purchase || purchase.refundWaivedAt) return false;

  await send({ to: email, ...refundWaivedEmail(now) });
  const updated = await db
    .update(purchases)
    .set({ refundWaivedAt: now, refundWaiverText: REFUND_WAIVER })
    .where(and(eq(purchases.id, purchase.id), isNull(purchases.refundWaivedAt)))
    .returning({ id: purchases.id });
  return updated.length > 0;
}

/** La primera en vigor: si alguien paga dos veces por error, la segunda conserva su reembolso. */
async function currentPurchase(db: Db, email: string) {
  const [purchase] = await db
    .select({ id: purchases.id, createdAt: purchases.createdAt, refundWaivedAt: purchases.refundWaivedAt })
    .from(purchases)
    .where(and(eq(purchases.email, email), eq(purchases.status, "paid")))
    .orderBy(asc(purchases.createdAt))
    .limit(1);
  return purchase;
}
