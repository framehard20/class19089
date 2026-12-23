import "server-only";
import type { EmailContent } from "@/content/emails";

export type Email = EmailContent & { to: string };
export type SendEmail = (email: Email, idempotencyKey?: string) => Promise<void>;

/** Sin proveedor configurado, en desarrollo el correo se escribe en la consola. */
export const sendEmail: SendEmail = async ({ to, subject, text, html }, idempotencyKey) => {
  const { RESEND_API_KEY: key, EMAIL_FROM: from } = process.env;
  if (!key || !from) {
    if (process.env.NODE_ENV === "production") throw new Error("Falta RESEND_API_KEY o EMAIL_FROM");
    console.info(`\n--- Correo para ${to} ---\n${subject}\n\n${text}\n---\n`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
    },
    body: JSON.stringify({ from, to, subject, text, html }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Resend ha respondido ${response.status}: ${await response.text()}`);
};
