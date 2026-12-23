import { and, eq, inArray } from "drizzle-orm";
import type Stripe from "stripe";
import type { Db } from "@/db";
import { purchases } from "@/db/schema";
import { APP_TAG } from "./checkout";
import { attributionSchema, recordEvent } from "./funnel";

type Status = (typeof purchases.$inferSelect)["status"];

const idOf = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : value?.id;

/**
 * Aplica un evento de Stripe ya verificado. Se puede repetir sin efectos.
 * Si lanza un error, Stripe vuelve a enviar el evento más tarde.
 */
export async function handleStripeEvent(
  db: Db,
  event: Stripe.Event,
  /** Dice si un pago se hizo en esta web */
  isOurs: (paymentIntentId: string) => Promise<boolean>,
): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      return recordPurchase(db, event.data.object);
    case "charge.refunded":
      // `refunded` solo es true cuando se devuelve todo el importe
      if (!event.data.object.refunded) return;
      return changeStatus(db, idOf(event.data.object.payment_intent), ["paid", "disputed"], "refunded", isOurs);
    case "charge.dispute.created":
      return changeStatus(db, idOf(event.data.object.payment_intent), ["paid"], "disputed", isOurs);
    case "charge.dispute.closed":
      if (event.data.object.status !== "won") return;
      return changeStatus(db, idOf(event.data.object.payment_intent), ["disputed"], "paid", isOurs);
  }
}

async function recordPurchase(db: Db, session: Stripe.Checkout.Session) {
  if (session.metadata?.app !== APP_TAG) return;
  // Los métodos de pago lentos se completan antes de cobrarse
  if (session.payment_status !== "paid") return;

  const email = session.customer_details?.email?.trim().toLowerCase();
  const paymentIntentId = idOf(session.payment_intent);
  if (!email || !paymentIntentId || session.amount_total === null || !session.currency) {
    throw new Error(`La sesión ${session.id} llega sin correo o sin datos del pago`);
  }

  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(purchases)
      .values({
        stripeSessionId: session.id,
        stripePaymentIntentId: paymentIntentId,
        email,
        amountTotal: session.amount_total!,
        currency: session.currency!,
        withdrawalWaivedAt: new Date(session.metadata!.withdrawal_waived_at),
      })
      .onConflictDoNothing()
      .returning({ id: purchases.id });
    if (inserted.length === 0) return;

    const attribution = attributionSchema.safeParse(session.metadata);
    if (attribution.success) await recordEvent(tx, "payment_completed", attribution.data);
  });
}

async function changeStatus(
  db: Db,
  paymentIntentId: string | undefined,
  from: Status[],
  to: Status,
  isOurs: (paymentIntentId: string) => Promise<boolean>,
) {
  if (!paymentIntentId) return;
  const updated = await db
    .update(purchases)
    .set({ status: to, updatedAt: new Date() })
    .where(and(eq(purchases.stripePaymentIntentId, paymentIntentId), inArray(purchases.status, from)))
    .returning({ id: purchases.id });
  if (updated.length > 0) return;

  const existing = await db
    .select({ id: purchases.id })
    .from(purchases)
    .where(eq(purchases.stripePaymentIntentId, paymentIntentId));
  if (existing.length === 0 && (await isOurs(paymentIntentId))) {
    throw new Error(`El pago ${paymentIntentId} aún no está registrado`);
  }
}
