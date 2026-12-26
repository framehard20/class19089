import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { site } from "@/content/site";
import { APP_TAG } from "@/lib/checkout";
import { maskEmail } from "@/lib/mask-email";
import { getStripe } from "@/lib/stripe";

export const metadata: Metadata = { title: "Gracias", robots: { index: false }, referrer: "no-referrer" };

/** Solo informa. El acceso lo concede el webhook, nunca esta página. */
export default async function ThanksPage({ searchParams }: PageProps<"/gracias">) {
  const { session_id: sessionId } = await searchParams;
  const purchase = typeof sessionId === "string" ? await findPurchase(sessionId) : null;

  return (
    <>
      <main className="simple">
        {purchase?.paid ? (
          <>
            <h1>Gracias, ya está pagado</h1>
            {purchase.email && (
              <p>
                Has comprado con <strong>{purchase.email}</strong>. Usa ese mismo correo para crear tu cuenta.
              </p>
            )}
            <p>Te enviamos un correo con el enlace para registrarte. Si no lo ves en unos minutos, mira en spam.</p>
            {site.contactEmail && (
              <p>
                ¿Ese correo no es el tuyo? Escríbeme a {site.contactEmail} con el recibo de Stripe y lo cambio.
              </p>
            )}
          </>
        ) : (
          <>
            <h1>Estamos confirmando tu pago</h1>
            <p>Si has pagado, te llegará un correo en cuanto se confirme. No hace falta que pagues otra vez.</p>
          </>
        )}
        <Link href="/">Volver al inicio</Link>
      </main>
      <Footer />
    </>
  );
}

async function findPurchase(sessionId: string) {
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(sessionId) || !process.env.STRIPE_SECRET_KEY) return null;
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.metadata?.app !== APP_TAG) return null;
    const email = session.customer_details?.email;
    return { paid: session.payment_status === "paid", email: email ? maskEmail(email) : null };
  } catch (error) {
    console.error("No se pudo consultar la sesión de pago", error);
    return null;
  }
}
