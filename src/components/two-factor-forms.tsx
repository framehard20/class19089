"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { changePhone, enable, renewCodes, verify, type CodesState } from "@/app/panel/actions";

type Action = (state: CodesState, form: FormData) => Promise<CodesState>;

export const EnableForm = () => <CodeForm action={enable} title="2. Escribe el código que te da" submit="Activar y entrar" />;
export const VerifyForm = () => <CodeForm action={verify} submit="Entrar al panel" recovery autoFocus />;
export const RenewCodesForm = () => <CodeForm action={renewCodes} submit="Crear códigos nuevos" recovery />;
export const ChangePhoneForm = () => <CodeForm action={changePhone} submit="Quitar Authy y empezar de nuevo" recovery />;

function CodeForm({
  action,
  title,
  submit,
  recovery,
  autoFocus,
}: {
  action: Action;
  title?: string;
  submit: string;
  /** También vale un código de recuperación, que lleva letras */
  recovery?: boolean;
  autoFocus?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [withRecovery, setWithRecovery] = useState(false);
  if (state.codes) return <RecoveryCodes codes={state.codes} />;

  return (
    <form action={formAction} className="account-form">
      {title && <h2>{title}</h2>}
      <label className="field">
        <span>{withRecovery ? "Código de recuperación" : "Código de Authy"}</span>
        {withRecovery ? (
          <input key="recovery" name="code" required maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} autoFocus />
        ) : (
          <input key="totp" name="code" className="code" required maxLength={11} inputMode="numeric" autoComplete="one-time-code" autoFocus={autoFocus} />
        )}
      </label>
      <button className="button wide" type="submit" disabled={pending}>
        {pending ? "Un momento…" : submit}
      </button>
      <p role="status" className="form-message error">
        {state.error}
      </p>
      {recovery && (
        <button className="link-button" type="button" onClick={() => setWithRecovery(!withRecovery)}>
          {withRecovery ? "Usar el código de Authy" : "No tengo Authy a mano: usar un código de recuperación"}
        </button>
      )}
    </form>
  );
}

function RecoveryCodes({ codes }: { codes: string[] }) {
  const [saved, setSaved] = useState(false);
  return (
    <div className="recovery" role="status">
      <h2>Guarda estos códigos ahora</h2>
      <p>
        Son tu única entrada si pierdes el móvil. Cada uno vale una vez y <strong>no los volverás a ver</strong>. Guárdalos
        fuera de este móvil: en el ordenador o en papel.
      </p>
      <ul>
        {codes.map((code) => (
          <li key={code}>
            <code>{code}</code>
          </li>
        ))}
      </ul>
      <CopyButton text={codes.join("\n")}>Copiar los códigos</CopyButton>
      <label className="consent">
        <input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} />
        <span>Ya los he guardado fuera de este móvil</span>
      </label>
      {saved && (
        <Link href="/panel" className="button wide" prefetch={false}>
          Ir al panel
        </Link>
      )}
    </div>
  );
}

export function CopyButton({ text, children }: { text: string; children: string }) {
  const [message, setMessage] = useState("");
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setMessage("Copiado"),
      () => setMessage("No se ha podido copiar. Mantén pulsado el texto y cópialo a mano."),
    );
  return (
    <div className="copy">
      <button className="button wide" type="button" onClick={copy}>
        {children}
      </button>
      <span role="status">{message}</span>
    </div>
  );
}
