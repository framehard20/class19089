import type Stripe from "stripe";
import { getDb } from "@/db";
import { APP_TAG } from "@/lib/checkout";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/http";
import { handleStripeEvent } from "@/lib/purchases";
import { getStripe } from "@/lib/stripe";
import { sendWelcome } from "@/lib/welcome";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response(null, { status: 400 });

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(await request.text(), signature, secret);
  } catch {
    return new Response(null, { status: 400 });
  }

  try {
    await handleStripeEvent(getDb(), event, async (id) => {
      const intent = await stripe.paymentIntents.retrieve(id);
      return intent.metadata.app === APP_TAG;
    });
    if (event.type.startsWith("checkout.session.")) {
      const session = event.data.object as Stripe.Checkout.Session;
      await sendWelcome(getDb(), sendEmail, session.id, siteUrl());
    }
  } catch (error) {
    console.error(`Error al procesar ${event.type} (${event.id})`, error);
    return new Response(null, { status: 500 });
  }
  return new Response(null, { status: 200 });
}
