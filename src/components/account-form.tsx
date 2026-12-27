"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { PASSWORD_MIN, type FormState } from "@/lib/account-forms";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

export function AccountForm({
  action,
  fields,
  submit,
}: {
  action: Action;
  fields: ("name" | "email" | "password" | "current" | "newPassword" | "next" | "signupPassword" | "code")[];
  submit: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="account-form">
      {fields.map((field) => {
        switch (field) {
          case "name":
            return <Field key={field} label="Tu nombre" name="name" autoComplete="given-name" maxLength={80} defaultValue={state.values?.name} />;
          case "email":
            return <EmailField key={field} defaultValue={state.values?.email} />;
          case "password":
            return <Field key={field} label="Contraseña" name="password" type="password" autoComplete="current-password" />;
          case "current":
            return <Field key={field} label="Contraseña actual" name="current" type="password" autoComplete="current-password" />;
          case "signupPassword":
            return <NewPassword key={field} label="Contraseña" name="password" />;
          case "newPassword":
          case "next":
            return <NewPassword key={field} label="Contraseña nueva" name={field} />;
          case "code":
            return (
              <Field key={field} label="Código de 6 números" name="code" className="code" inputMode="numeric" autoComplete="one-time-code" maxLength={11} autoFocus />
            );
        }
      })}
      <button className="button wide" type="submit" disabled={pending}>
        {pending ? "Un momento…" : submit}
      </button>
      <Message state={state} />
    </form>
  );
}

/** Botón suelto que ejecuta una acción y enseña su respuesta. */
export function ActionButton({ action, children }: { action: () => Promise<FormState>; children: ReactNode }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="action-button">
      <button className="link-button" type="submit" disabled={pending}>
        {children}
      </button>
      <Message state={state} />
    </form>
  );
}

function Message({ state }: { state: FormState }) {
  return (
    <p role="status" className={state.error ? "form-message error" : "form-message"}>
      {state.error ?? state.notice}
    </p>
  );
}

function NewPassword({ label, name }: { label: string; name: string }) {
  return (
    <Field
      label={label}
      name={name}
      type="password"
      autoComplete="new-password"
      minLength={PASSWORD_MIN}
      maxLength={128}
      hint={`Mínimo ${PASSWORD_MIN} caracteres.`}
    />
  );
}

/** El enlace de nuestros correos trae el correo tras la almohadilla, para no tener que escribirlo. */
export function EmailField({ label = "Correo", defaultValue }: { label?: string; defaultValue?: string }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.hash.slice(1)).get("correo");
    if (fromLink && input.current && !input.current.value) input.current.value = fromLink;
  }, []);
  return <Field ref={input} label={label} name="email" type="email" autoComplete="email" maxLength={254} defaultValue={defaultValue} />;
}

export function Field({ label, hint, ...input }: { label: string; hint?: string } & React.ComponentProps<"input">) {
  return (
    <label className="field">
      <span>{label}</span>
      <input required {...input} />
      {hint && <small>{hint}</small>}
    </label>
  );
}
