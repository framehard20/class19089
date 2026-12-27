import type { RefundStatus } from "@/lib/refund";
import { formatDate, formatDateTime } from "@/lib/dates";
import { WITHDRAW_LABEL } from "./refund";
import { PRICE_LABEL, site } from "./site";

/** Los textos hablan en primera persona: la marca es YILTEC, pero quien escribe es Mario. */
const SIGNATURE = `Mario, de ${site.name}`;

export type EmailContent = { subject: string; text: string; html: string };

/** El correo va tras la almohadilla para que no llegue a los registros del servidor. */
const withEmail = (url: string, email: string) => `${url}#correo=${encodeURIComponent(email)}`;

export function welcomeEmail(siteUrl: string, email: string): EmailContent {
  return compose({
    subject: "Crea tu cuenta para entrar a las clases",
    paragraphs: [
      "Gracias por tu compra. Tu pago está confirmado.",
      `Solo falta crear tu cuenta. Usa este mismo correo, ${email}: es el que tiene la compra.`,
      ...(site.refundPolicy ? [site.refundPolicy] : []),
      `Para pedirlo: «${WITHDRAW_LABEL}», en ${siteUrl}/desistir`,
    ],
    button: { label: "Crear mi cuenta", url: withEmail(`${siteUrl}/registro`, email) },
  });
}

export function alreadyRegisteredEmail(siteUrl: string, email: string): EmailContent {
  return compose({
    subject: "Ya tienes una cuenta",
    paragraphs: [
      "Este correo ya tiene una cuenta, así que solo tienes que iniciar sesión. Si no recuerdas la contraseña, puedes cambiarla desde ahí.",
      "Si no has sido tú, no hagas nada. Tu cuenta sigue igual.",
    ],
    button: { label: "Iniciar sesión", url: withEmail(`${siteUrl}/entrar`, email) },
  });
}

/** Confirmación que exige la ley para que la renuncia valga. El alumno tiene que poder conservarla. */
export function refundWaivedEmail(acceptedAt: Date, acceptedText: string): EmailContent {
  return compose({
    subject: "Has empezado las clases: ya no hay reembolso",
    paragraphs: [
      `El ${formatDateTime(acceptedAt)} aceptaste este aviso:`,
      `«${acceptedText}»`,
      "Desde ese momento ya no puedes pedir el reembolso. Tu acceso a las clases es para siempre.",
    ],
    footer: "Guarda este correo: es la confirmación de lo que aceptaste.",
  });
}

/** Acuse de recibo: la ley pide que incluya lo declarado y la fecha y hora en que llegó. */
export function withdrawalReceipt(input: {
  name: string;
  email: string;
  at: Date;
  status: RefundStatus | undefined;
  amount: number | undefined;
}): EmailContent {
  const { name, email, at, status, amount } = input;
  return compose({
    subject: "Hemos recibido tu desistimiento",
    paragraphs: [
      `Lo recibimos el ${formatDateTime(at)}. Esto es lo que declaraste:`,
      `«Desisto del contrato de acceso a las clases de ${site.name}. Nombre: ${name}. Correo de la compra: ${email}.»`,
      withdrawalAnswer(status, amount),
      `Si algo no cuadra o no lo has pedido tú, ${site.contactEmail ? `escríbeme a ${site.contactEmail}` : "avísame"}.`,
    ],
    footer: "Guarda este correo: es tu acuse de recibo.",
  });
}

function withdrawalAnswer(status: RefundStatus | undefined, amount: number | undefined): string {
  switch (status?.state) {
    case "available":
      return `Está dentro del plazo. Te devolveré ${formatEuros(amount!)} al mismo método con el que pagaste, en 14 días como máximo. Al devolverlos se cierra tu acceso. Si antes empiezas una clase y aceptas el aviso, esta petición se anula.`;
    case "waived":
      return `No hay reembolso, porque el ${formatDateTime(status.at)} aceptaste perderlo para empezar tu primera clase. Te lo confirmamos entonces por correo. Conservas tu acceso.`;
    case "expired":
      return `No hay reembolso, porque el plazo de 14 días terminó el ${formatDate(status.at)}. Conservas tu acceso.`;
    case undefined:
      return "No encuentro ninguna compra en vigor con este correo. Si pagaste con otro, repite la petición con ese.";
  }
}

/** Para Mario */
export function withdrawalNotice(input: {
  name: string;
  email: string;
  at: Date;
  paymentId: string | undefined;
  acknowledged: boolean;
}): EmailContent {
  const { name, email, at, paymentId, acknowledged } = input;
  return compose({
    subject: paymentId ? "Tienes que devolver una compra" : "Revisa una petición de devolución",
    paragraphs: [
      `${name} (${email}) desistió el ${formatDateTime(at)}.`,
      paymentId
        ? "Busca este pago en Stripe y devuélvelo antes de 14 días. El acceso se cierra solo al devolverlo."
        : "No consta ninguna compra en vigor con ese correo.",
      ...(paymentId ? [`Pago: ${paymentId}`] : []),
      ...(acknowledged ? [] : ["El acuse de recibo no se pudo enviar. Escríbele tú para confirmarlo."]),
    ],
    footer: "Cualquiera puede escribir un correo ajeno. Si te dice que no ha sido, no lo devuelvas.",
  });
}

/** Para Mario */
export function withdrawalCancelledNotice(email: string): EmailContent {
  return compose({
    subject: "Ya no hace falta devolver una compra",
    paragraphs: [`${email} había pedido la devolución, pero ha retirado la petición para empezar las clases.`],
  });
}

export function codeEmail(code: string, purpose: "signup" | "reset"): EmailContent {
  const action = purpose === "signup" ? "crear tu cuenta" : "cambiar tu contraseña";
  return compose({
    subject: `${code} es tu código`,
    paragraphs: [`Escribe este código para ${action}. Caduca en 10 minutos.`],
    code,
    footer: "No se lo des a nadie. Si no lo has pedido tú, ignora este correo.",
  });
}

/** Aviso al dueño de un cambio en el doble factor del panel. */
export function adminAlertEmail(siteUrl: string, change: "enabled" | "removed" | "recovery" | "renewed", at: Date): EmailContent {
  const what = {
    enabled: "Se ha activado el doble factor del panel de administrador",
    removed: "Se ha quitado el doble factor del panel de administrador",
    recovery: "Se ha entrado al panel con un código de recuperación",
    renewed: "Se han creado códigos de recuperación nuevos",
  }[change];
  return compose({
    subject: what,
    paragraphs: [
      `${what} el ${formatDateTime(at)}.`,
      "Si has sido tú, no tienes que hacer nada. Si no, cambia ya la contraseña: se cerrarán todas las sesiones.",
    ],
    button: { label: "Cambiar la contraseña", url: `${siteUrl}/recuperar` },
  });
}

/** El único correo que recibe quien se apuntó al aviso del lanzamiento. */
export function launchEmail(siteUrl: string): EmailContent {
  return compose({
    subject: `Ya he abierto ${site.name}`,
    paragraphs: [
      "Hola, soy Mario. Me dejaste tu correo para que te avisara: las clases ya están abiertas.",
      "Enseño a hacer vídeos con IA, webs, edición y muchas cosas más: todo lo que voy descubriendo y probando con la IA.",
      `Cuesta ${PRICE_LABEL}, en un solo pago. Entran las clases que hay hoy y todas las que vaya añadiendo.`,
      ...(site.refundPolicy ? [site.refundPolicy] : []),
    ],
    button: { label: "Ver las clases", url: `${siteUrl}/?utm_source=aviso&utm_medium=email` },
    footer: `Te escribo porque dejaste tu correo en ${new URL(siteUrl).hostname} para este aviso. No te escribiré más por esto. Si quieres que lo borre ya, respóndeme.`,
  });
}

function compose(parts: {
  subject: string;
  paragraphs: string[];
  code?: string;
  button?: { label: string; url: string };
  footer?: string;
}): EmailContent {
  const { subject, paragraphs, code, button, footer } = parts;
  const text = [...paragraphs, code, button && `${button.label}: ${button.url}`, footer, SIGNATURE]
    .filter(Boolean)
    .join("\n\n");

  const p = (content: string, style = "") => `<p style="margin:0 0 18px;${style}">${escapeHtml(content)}</p>`;
  const html = `<!doctype html>
<html lang="es"><body style="margin:0;background:#1c0302;padding:32px 16px;font:17px/1.5 -apple-system,'Segoe UI',Arial,sans-serif;color:#210906">
<div style="max-width:480px;margin:0 auto;background:#fffaf0;border-radius:24px;padding:32px 28px">
<h1 style="margin:0 0 18px;font-size:26px;line-height:1.15">${escapeHtml(code ? "Tu código" : subject)}</h1>
${paragraphs.map((content) => p(content)).join("\n")}
${code ? p(code, "font-size:38px;font-weight:800;letter-spacing:8px") : ""}
${button ? `<p style="margin:0 0 18px"><a href="${escapeHtml(button.url)}" style="display:inline-block;background:#d9300f;color:#fff;font-weight:600;text-decoration:none;border-radius:999px;padding:15px 28px">${escapeHtml(button.label)}</a></p>` : ""}
${footer ? p(footer, "color:#6b4a41;font-size:15px") : ""}
<p style="margin:0;color:#6b4a41;font-size:15px">${escapeHtml(SIGNATURE)}</p>
</div></body></html>`;
  return { subject, text, html };
}

const formatEuros = (cents: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(cents / 100);

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
