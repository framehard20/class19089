import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";
import { requestReset } from "../actions";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ResetPage() {
  return (
    <>
      <h1>Cambia tu contraseña</h1>
      <p>Escribe el correo de tu cuenta y te enviaremos un código.</p>
      <AccountForm action={requestReset} fields={["email"]} submit="Enviar código" />
      <p>
        <Link href="/entrar">Volver a iniciar sesión</Link>
      </p>
    </>
  );
}
