import "server-only";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { hasAccess } from "./access";
import { CHALLENGE_MINUTES, SESSION_DAYS, findSession, type Client } from "./accounts";
import { siteUrl } from "./http";
import { isOwner } from "./owner";
import { refundStatus } from "./refund";
import { isVerified } from "./two-factor";

const secure = () => siteUrl().startsWith("https://");
/** El prefijo __Host- impide que otro subdominio fije la cookie, pero exige HTTPS. */
const cookieName = (name: string) => (secure() ? `__Host-${name}` : name);

const sessionCookie = () => cookieName("sesion");
const challengeCookie = () => cookieName("verificacion");

async function setCookie(name: string, value: string, maxAge: number) {
  (await cookies()).set(name, value, { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge });
}

export const readChallengeToken = async () => (await cookies()).get(challengeCookie())?.value;
export const setChallengeToken = (token: string) => setCookie(challengeCookie(), token, CHALLENGE_MINUTES * 60);

export async function startSession(token: string) {
  await setCookie(sessionCookie(), token, SESSION_DAYS * 24 * 60 * 60);
  await setCookie(challengeCookie(), "", 0);
}

export const clearSession = () => setCookie(sessionCookie(), "", 0);

export const getSession = cache(async () => {
  const token = (await cookies()).get(sessionCookie())?.value;
  return token ? findSession(getDb(), token) : undefined;
});

/** Para páginas y acciones que necesitan una cuenta, aunque haya perdido el acceso. */
export async function requireUser() {
  return (await getSession()) ?? redirect("/entrar");
}

/** Solo para la pantalla que pide el doble factor. Para cualquier otra cuenta, el panel no existe. */
export async function requireOwner() {
  const user = await requireUser();
  if (!isOwner(user.userId)) notFound();
  return user;
}

/** Para todo el panel. Hay que llamarla en cada página y acción: exige ser el dueño y haber pasado el doble factor. */
export async function requireAdmin() {
  const user = await requireOwner();
  if (!isVerified(user)) redirect("/panel/verificar");
  return user;
}

/** Para todo el contenido de pago. Hay que llamarla en cada página y acción, no basta con el layout. */
export async function requireStudent() {
  const user = await requireUser();
  if (!isOwner(user.userId) && !(await hasAccess(getDb(), user.email))) redirect("/cuenta");
  return user;
}

/** Para abrir una clase y cualquier material suyo. Antes de la primera hay que aceptar que se pierde el reembolso. */
export async function requireLesson(slug: string) {
  const student = await requireStudent();
  const refund = await refundStatus(getDb(), student.email);
  if (refund?.state === "available") redirect(`/clases/empezar?clase=${encodeURIComponent(slug)}`);
  return student;
}

export async function getClient(): Promise<Client> {
  const list = await headers();
  // El último valor es el que añade el proxy más cercano; los anteriores los puede inventar el cliente
  const ip = list.get(process.env.CLIENT_IP_HEADER || "x-forwarded-for")?.split(",").at(-1)?.trim();
  return { ip: ip || "desconocida", userAgent: list.get("user-agent")?.slice(0, 400) ?? null };
}
