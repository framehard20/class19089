"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { sessions } from "@/db/schema";
import { changePasswordSchema, parseForm, type FormState } from "@/lib/account-forms";
import { audit, changePassword } from "@/lib/accounts";
import { clearSession, getClient, requireUser } from "@/lib/session";

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseForm(changePasswordSchema, form);
  if ("state" in parsed) return parsed.state;

  const input = { userId: user.userId, sessionId: user.id, ...parsed.data };
  const result = await changePassword(getDb(), input, await getClient());
  if (result === "limited") return { error: "Demasiados intentos. Espera un rato y vuelve a probar." };
  if (result === "invalid") return { error: "La contraseña actual no es correcta." };
  revalidatePath("/cuenta");
  return { notice: "Contraseña cambiada. Hemos cerrado las demás sesiones." };
}

export async function closeSession(form: FormData) {
  const user = await requireUser();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return;
  const closed = await getDb()
    .delete(sessions)
    .where(and(eq(sessions.id, id.data), eq(sessions.userId, user.userId)))
    .returning({ id: sessions.id });
  if (closed.length > 0) await audit(getDb(), "session_closed", user.userId, await getClient());
  revalidatePath("/cuenta");
}

export async function logOut() {
  const user = await requireUser();
  await getDb().delete(sessions).where(eq(sessions.id, user.id));
  await audit(getDb(), "logout", user.userId, await getClient());
  await clearSession();
  redirect("/entrar");
}
