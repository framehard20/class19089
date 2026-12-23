import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account-form";
import { getSession } from "@/lib/session";
import { signIn } from "../actions";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function SignInPage() {
  if (await getSession()) redirect("/clases");
  return (
    <>
      <h1>Hola otra vez</h1>
      <AccountForm action={signIn} fields={["email", "password"]} submit="Entrar a las clases" />
      <p>
        <Link href="/recuperar">No recuerdo la contraseña</Link>
      </p>
      <p>
        ¿Has pagado y aún no tienes cuenta? <Link href="/registro">Créala aquí</Link>
      </p>
    </>
  );
}
