import { and, eq, isNull } from "drizzle-orm";
import { alreadyRegisteredEmail, welcomeEmail } from "@/content/emails";
import type { Db } from "@/db";
import { purchases, users } from "@/db/schema";
import type { SendEmail } from "./email";

/**
 * Envía el enlace de registro de una compra, una sola vez.
 * Si el envío falla lanza un error, para que Stripe repita el aviso y se vuelva a intentar.
 */
export async function sendWelcome(db: Db, send: SendEmail, stripeSessionId: string, siteUrl: string) {
  const [purchase] = await db
    .select({ id: purchases.id, email: purchases.email, userId: users.id })
    .from(purchases)
    .leftJoin(users, eq(users.email, purchases.email))
    .where(
      and(
        eq(purchases.stripeSessionId, stripeSessionId),
        eq(purchases.status, "paid"),
        isNull(purchases.welcomeSentAt),
      ),
    );
  if (!purchase) return;

  const { id, email, userId } = purchase;
  const content = userId ? alreadyRegisteredEmail(siteUrl, email) : welcomeEmail(siteUrl, email);
  await send({ to: email, ...content }, `welcome/${id}`);
  await db.update(purchases).set({ welcomeSentAt: new Date() }).where(eq(purchases.id, id));
}
