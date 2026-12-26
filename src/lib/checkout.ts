import type Stripe from "stripe";
import { PRICE_CENTS, launchBlockers, site, type Site } from "@/content/site";
import type { Attribution } from "./funnel";

/** Marca los pagos de esta web, por si la cuenta de Stripe se usa para algo más. */
export const APP_TAG = "class19089";

type Env = Record<string, string | undefined>;

/** Motivo por el que no se puede cobrar, o `null` si se puede. */
export function checkoutProblem(env: Env = process.env, s: Site = site): string | null {
  for (const name of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "DATABASE_URL"]) {
    if (!env[name]) return `Falta ${name}`;
  }
  const isTestKey = /^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY!);
  // Con una clave de prueba cualquiera "compraría" con una tarjeta de prueba y entraría sin pagar
  if (isTestKey && env.ALLOW_TEST_PAYMENTS !== "true") return "Las claves de prueba de Stripe exigen ALLOW_TEST_PAYMENTS";
  const blockers = launchBlockers(s);
  if (!isTestKey && blockers.length > 0) return `Falta antes de vender: ${blockers.join(", ")}`;
  return null;
}

/** Si el botón de pago está activo. Se decide al compilar: `checkoutProblem` lo vuelve a comprobar al pagar. */
export const salesOpen = (env: Env = process.env, s: Site = site) =>
  env.ALLOW_TEST_PAYMENTS === "true" || launchBlockers(s).length === 0;

export function checkoutParams(
  attribution: Attribution,
  options: { siteUrl: string; taxEnabled: boolean },
): Stripe.Checkout.SessionCreateParams {
  const metadata: Record<string, string> = {
    app: APP_TAG,
  };
  for (const [key, value] of Object.entries(attribution)) {
    if (value) metadata[key] = value;
  }

  return {
    mode: "payment",
    locale: "es",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: PRICE_CENTS,
          tax_behavior: "inclusive",
          product_data: {
            name: `Acceso de por vida a todas las clases de ${site.name}`,
            description: "Pago único. Incluye las secciones de hoy y las que vengan.",
          },
        },
      },
    ],
    customer_creation: "always",
    billing_address_collection: "required",
    tax_id_collection: { enabled: true },
    automatic_tax: { enabled: options.taxEnabled },
    invoice_creation: { enabled: true },
    custom_text: {
      submit: {
        message: ["Usa tu propio correo: es el mismo con el que crearás tu cuenta para entrar a las clases.", site.refundPolicy]
          .filter(Boolean)
          .join(" "),
      },
    },
    metadata,
    payment_intent_data: { metadata: { app: APP_TAG } },
    success_url: `${options.siteUrl}/gracias?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${options.siteUrl}/#precio`,
  };
}
