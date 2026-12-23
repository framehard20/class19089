import { after } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { checkoutParams, checkoutProblem } from "@/lib/checkout";
import { attributionSchema, recordEvent } from "@/lib/funnel";
import { isSameOrigin, readSmallJson, siteUrl } from "@/lib/http";
import { getStripe } from "@/lib/stripe";

const bodySchema = z.object({
  waivesWithdrawal: z.literal(true),
  attribution: attributionSchema,
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const parsed = bodySchema.safeParse(await readSmallJson(request));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });

  const problem = checkoutProblem();
  if (problem) {
    console.warn(`Compra no disponible. ${problem}`);
    return Response.json({ error: "closed" }, { status: 503 });
  }

  const { attribution } = parsed.data;
  try {
    const session = await getStripe().checkout.sessions.create(
      checkoutParams(attribution, {
        siteUrl: siteUrl(),
        taxEnabled: process.env.STRIPE_TAX_ENABLED === "true",
        now: new Date(),
      }),
    );
    after(() =>
      recordEvent(getDb(), "checkout_started", attribution).catch((error) =>
        console.error("No se pudo guardar checkout_started", error),
      ),
    );
    return Response.json({ url: session.url });
  } catch (error) {
    console.error("Stripe no ha podido crear la sesión de pago", error);
    return Response.json({ error: "stripe" }, { status: 502 });
  }
}
