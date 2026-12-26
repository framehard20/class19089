"use server";

import { site } from "@/content/site";
import { getDb } from "@/db";
import { parseForm, withdrawalSchema, type FormState } from "@/lib/account-forms";
import { formatDateTime } from "@/lib/dates";
import { sendEmail } from "@/lib/email";
import { getClient } from "@/lib/session";
import { withdraw } from "@/lib/withdrawals";

export type WithdrawalState = FormState & {
  /** Datos ya revisados, a falta de confirmar */
  review?: { name: string; email: string };
  done?: { at: string; acknowledged: boolean };
};

export async function submitWithdrawal(_: WithdrawalState, form: FormData): Promise<WithdrawalState> {
  const parsed = parseForm(withdrawalSchema, form);
  if ("state" in parsed) return parsed.state;
  const step = form.get("step");
  if (step === "edit") return { values: parsed.data };
  if (step !== "confirm") return { review: parsed.data };

  const result = await withdraw(getDb(), sendEmail, parsed.data, await getClient(), { notify: site.contactEmail });
  if (result === "limited") {
    return { review: parsed.data, error: "Ya hemos recibido varias peticiones. Espera un rato y vuelve a probar." };
  }
  return { done: { at: formatDateTime(result.at), acknowledged: result.acknowledged } };
}
