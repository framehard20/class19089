import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm, ActionButton } from "@/components/account-form";
import { getDb } from "@/db";
import { findChallenge } from "@/lib/accounts";
import { readChallengeToken } from "@/lib/session";
import { sendNewCode, verifyCode } from "../actions";

export const metadata: Metadata = { title: "Escribe tu código" };

export default async function VerifyPage() {
  const token = await readChallengeToken();
  const challenge = token ? await findChallenge(getDb(), token) : undefined;
  if (!challenge) redirect("/entrar");
  const isReset = challenge.purpose === "reset";

  return (
    <>
      <h1>Mira tu correo</h1>
      <p>
        Si <strong>{challenge.email}</strong> tiene una {isReset ? "cuenta" : "compra"}, te llegará un código. Si no te
        llega, mira en spam y revisa que sea el correo que usaste al pagar.
      </p>
      <AccountForm
        action={verifyCode}
        fields={isReset ? ["code", "newPassword"] : ["code"]}
        submit={isReset ? "Cambiar contraseña y entrar" : "Entrar a las clases"}
      />
      <ActionButton action={sendNewCode}>Enviarme otro código</ActionButton>
      <p>
        <Link href={isReset ? "/recuperar" : "/registro"}>Usar otro correo</Link>
      </p>
    </>
  );
}
