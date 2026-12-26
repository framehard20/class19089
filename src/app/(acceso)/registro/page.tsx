import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account-form";
import { getSession } from "@/lib/session";
import { signUp } from "../actions";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function SignUpPage() {
  if (await getSession()) redirect("/clases");
  return (
    <>
      <h1>Crea tu cuenta</h1>
      <p>
        Usa <strong>el mismo correo con el que pagaste</strong>. Te enviaremos un código para comprobar que es tuyo.
      </p>
      <AccountForm action={signUp} fields={["name", "email", "signupPassword"]} submit="Enviarme el código" />
      <p>
        ¿Ya tienes cuenta? <Link href="/entrar">Inicia sesión</Link>
      </p>
    </>
  );
}
