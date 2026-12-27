"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { site } from "@/content/site";
import { getDb } from "@/db";
import {
  codeSchema,
  loginSchema,
  parseForm,
  resetCodeSchema,
  resetSchema,
  signupSchema,
  typedValues,
  type FormState,
} from "@/lib/account-forms";
import { completeChallenge, findChallenge, logIn, purgeExpired, resendCode, startChallenge } from "@/lib/accounts";
import { sendEmail, type Email } from "@/lib/email";
import { siteUrl } from "@/lib/http";
import { isOwner } from "@/lib/owner";
import { getClient, readChallengeToken, setChallengeToken, startSession } from "@/lib/session";

const LIMITED = "Demasiados intentos. Espera un rato y vuelve a probar.";
const EXPIRED = "Ha pasado demasiado tiempo. Vuelve a empezar.";

/** Se envía después de responder, para que el tiempo de respuesta no revele si el correo tiene compra. */
function sendLater(email: Email | null) {
  if (email) after(() => sendEmail(email).catch((error) => console.error("No se pudo enviar el correo", error)));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(signupSchema, form);
  if ("state" in parsed) return parsed.state;
  return begin({ purpose: "signup", ...parsed.data }, form);
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(resetSchema, form);
  if ("state" in parsed) return parsed.state;
  return begin({ purpose: "reset", ...parsed.data }, form);
}

async function begin(input: Parameters<typeof startChallenge>[1], form: FormData): Promise<FormState> {
  const result = await startChallenge(getDb(), input, await getClient(), siteUrl());
  if (result === "limited") return { error: LIMITED, values: typedValues(form) };
  await setChallengeToken(result.token);
  sendLater(result.email);
  redirect("/verificar");
}

export async function sendNewCode(): Promise<FormState> {
  const token = await readChallengeToken();
  const result = token ? await resendCode(getDb(), token, await getClient(), siteUrl()) : "expired";
  if (result === "expired") return { error: EXPIRED };
  if (result === "limited") return { error: LIMITED };
  sendLater(result.email);
  return { notice: "Pedido. Si este correo tiene una compra, el código nuevo llega enseguida. El anterior ya no vale." };
}

export async function verifyCode(_: FormState, form: FormData): Promise<FormState> {
  const token = await readChallengeToken();
  const challenge = token ? await findChallenge(getDb(), token) : undefined;
  if (!token || !challenge) return { error: EXPIRED };

  const parsed = parseForm(challenge.purpose === "reset" ? resetCodeSchema : codeSchema, form);
  if ("state" in parsed) return parsed.state;

  const result = await completeChallenge(getDb(), { token, ...parsed.data }, await getClient(), site.deviceLimit);
  if (result === "invalid") {
    return { error: "El código no es correcto o ha caducado. Tras 5 fallos hay que pedir otro." };
  }
  await startSession(result.sessionToken);
  redirect(isOwner(result.userId) ? "/panel" : "/clases");
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseForm(loginSchema, form);
  if ("state" in parsed) return parsed.state;

  const result = await logIn(getDb(), parsed.data, await getClient(), site.deviceLimit);
  if (result === "limited") return { error: LIMITED, values: typedValues(form) };
  if (result === "invalid") return { error: "El correo o la contraseña no son correctos.", values: typedValues(form) };

  await startSession(result.sessionToken);
  after(() => purgeExpired(getDb()).catch((error) => console.error("No se pudo limpiar lo caducado", error)));
  redirect(isOwner(result.userId) ? "/panel" : "/clases");
}
