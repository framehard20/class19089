"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { adminAlertEmail } from "@/content/emails";
import { getDb } from "@/db";
import { parseForm, twoFactorSchema } from "@/lib/account-forms";
import { findCustomers, type Customer } from "@/lib/customers";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/http";
import { getClient, requireAdmin, requireOwner } from "@/lib/session";
import {
  enableTwoFactor,
  passTwoFactor,
  removeTwoFactor,
  renewRecoveryCodes,
  type CodeError,
} from "@/lib/two-factor";

export type CodesState = { error?: string; codes?: string[] };

const errors: Record<CodeError, string> = {
  invalid: "Ese código no es correcto. Mira que sea el de YILTEC y que no haya cambiado mientras lo escribías.",
  used: "Ese código ya se ha usado. Espera a que Authy enseñe el siguiente.",
  limited: "Demasiados intentos. Espera 15 minutos y vuelve a probar.",
};

/** Un aviso que no sale no puede impedir entrar. */
function alertLater(to: string, change: Parameters<typeof adminAlertEmail>[1]) {
  const email = { to, ...adminAlertEmail(siteUrl(), change, new Date()) };
  after(() => sendEmail(email).catch((error) => console.error("No se pudo enviar el aviso del panel", error)));
}

export async function enable(_: CodesState, form: FormData): Promise<CodesState> {
  const user = await requireOwner();
  const parsed = parseForm(twoFactorSchema, form);
  if ("state" in parsed) return { error: parsed.state.error };
  const account = { userId: user.userId, sessionId: user.id };
  const result = await enableTwoFactor(getDb(), account, parsed.data.code, await getClient());
  if (typeof result === "string") return { error: errors[result] };
  alertLater(user.email, "enabled");
  return result;
}

export async function verify(_: CodesState, form: FormData): Promise<CodesState> {
  const user = await requireOwner();
  const parsed = parseForm(twoFactorSchema, form);
  if ("state" in parsed) return { error: parsed.state.error };
  const account = { userId: user.userId, sessionId: user.id };
  const result = await passTwoFactor(getDb(), account, parsed.data.code, await getClient());
  if (result !== "ok" && result !== "recovered") return { error: errors[result] };
  if (result === "recovered") alertLater(user.email, "recovery");
  redirect("/panel");
}

export async function renewCodes(_: CodesState, form: FormData): Promise<CodesState> {
  const user = await requireAdmin();
  const parsed = parseForm(twoFactorSchema, form);
  if ("state" in parsed) return { error: parsed.state.error };
  const result = await renewRecoveryCodes(getDb(), user.userId, parsed.data.code, await getClient());
  if (typeof result === "string") return { error: errors[result] };
  alertLater(user.email, "renewed");
  return result;
}

export async function changePhone(_: CodesState, form: FormData): Promise<CodesState> {
  const user = await requireAdmin();
  const parsed = parseForm(twoFactorSchema, form);
  if ("state" in parsed) return { error: parsed.state.error };
  const result = await removeTwoFactor(getDb(), user.userId, parsed.data.code, await getClient());
  if (result !== "ok") return { error: errors[result] };
  alertLater(user.email, "removed");
  redirect("/panel/verificar");
}

/** Va por POST para que el correo buscado no quede en la dirección ni en los registros del servidor. */
export async function searchCustomers(_: Customer[], form: FormData): Promise<Customer[]> {
  await requireAdmin();
  const search = form.get("buscar");
  return findCustomers(getDb(), typeof search === "string" ? search.trim().slice(0, 254) : "");
}
