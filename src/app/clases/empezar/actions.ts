"use server";

import { redirect } from "next/navigation";
import { site } from "@/content/site";
import { getDb } from "@/db";
import type { FormState } from "@/lib/account-forms";
import { audit } from "@/lib/accounts";
import { sendEmail } from "@/lib/email";
import { lessonPath } from "@/lib/lesson-path";
import { refundStatus, waiveRefund } from "@/lib/refund";
import { getClient, requireStudent } from "@/lib/session";

export async function startLessons(_: FormState, form: FormData): Promise<FormState> {
  const student = await requireStudent();
  // Nadie debe perder el reembolso mientras no haya una clase que ver
  if (!site.firstLessonReady) redirect("/clases");
  if (form.get("waives") !== "on") return { error: "Marca la casilla para empezar la clase." };

  const refund = await refundStatus(getDb(), student.email);
  if (refund?.state === "available") {
    try {
      const waived = await waiveRefund(getDb(), sendEmail, student.email, { notify: site.contactEmail });
      if (waived) await audit(getDb(), "refund_waived", student.userId, await getClient());
    } catch (error) {
      console.error("No se pudo confirmar la renuncia al reembolso", error);
      return { error: "No hemos podido enviarte la confirmación, así que conservas el reembolso. Inténtalo otra vez." };
    }
  }
  redirect(lessonPath(form.get("clase")));
}
