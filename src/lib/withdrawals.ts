import { eq } from "drizzle-orm";
import { withdrawalNotice, withdrawalReceipt } from "@/content/emails";
import type { Db } from "@/db";
import { withdrawals } from "@/db/schema";
import type { Client } from "./accounts";
import type { SendEmail } from "./email";
import { withinLimits } from "./rate-limit";
import { paidPurchases, statusOf, type RefundStatus } from "./refund";

const outcomes = { available: "accepted", waived: "waived", expired: "expired" } as const;

/**
 * Registra la declaración y envía el acuse de recibo a ese correo. Funciona sin cuenta, porque quien
 * no se ha registrado también puede desistir. Como cualquiera puede escribir un correo ajeno, ni cierra
 * el acceso ni devuelve dinero: avisa a Mario, que decide en Stripe.
 */
export async function withdraw(
  db: Db,
  send: SendEmail,
  input: { name: string; email: string },
  client: Client,
  options: { notify: string | null; now?: Date },
): Promise<{ at: Date; acknowledged: boolean } | "limited"> {
  const allowed = await withinLimits(db, [
    { key: `withdraw:${input.email}`, max: 3, minutes: 60 },
    { key: `withdraw-ip:${client.ip}`, max: 10, minutes: 60 },
  ]);
  if (!allowed) return "limited";

  const at = options.now ?? new Date();
  const paid = (await paidPurchases(db, input.email)).map((purchase) => ({ purchase, status: statusOf(purchase, at) }));
  const match = paid.find(({ status }) => status.state === "available") ?? paid[0];
  const status: RefundStatus | undefined = match?.status;

  const [{ id }] = await db
    .insert(withdrawals)
    .values({
      ...input,
      purchaseId: match?.purchase.id,
      outcome: status ? outcomes[status.state] : "not_found",
      createdAt: at,
    })
    .returning({ id: withdrawals.id });

  const receipt = withdrawalReceipt({ ...input, at, status, amount: match?.purchase.amountTotal });
  let acknowledged = true;
  try {
    await send({ to: input.email, ...receipt }, `withdrawal/${id}`);
    await db.update(withdrawals).set({ acknowledgedAt: new Date() }).where(eq(withdrawals.id, id));
  } catch (error) {
    acknowledged = false;
    console.error(`No se pudo enviar el acuse del desistimiento ${id}`, error);
  }

  if (status?.state === "available" || !acknowledged) {
    try {
      if (!options.notify) throw new Error("Falta el correo de contacto");
      const paymentId = match?.purchase.stripePaymentIntentId;
      await send({ to: options.notify, ...withdrawalNotice({ ...input, at, paymentId, acknowledged }) });
    } catch (error) {
      console.error(`No se pudo avisar a Mario del desistimiento ${id}`, error);
    }
  }
  return { at, acknowledged };
}
