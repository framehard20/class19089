"use client";

import { useActionState } from "react";
import { submitWithdrawal } from "@/app/(acceso)/desistir/actions";
import { EmailField, Field } from "@/components/account-form";
import { WITHDRAW_CONFIRM_LABEL } from "@/content/refund";

export function WithdrawalForm({ seller, initial }: { seller: string; initial?: { name: string; email: string } }) {
  const [state, action, pending] = useActionState(submitWithdrawal, { values: initial });
  const { review, done } = state;

  if (done) {
    return (
      <div role="status" className="account-form">
        <p className="declaration">
          <strong>Hemos recibido tu desistimiento el {done.at}.</strong>
        </p>
        <p>
          {done.acknowledged
            ? "Te hemos enviado el acuse de recibo por correo, con la respuesta sobre tu reembolso."
            : "No hemos podido enviarte el acuse por correo. Tu petición sí está guardada: haz una captura de esta página."}
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="account-form">
      {review ? (
        <>
          <p className="declaration">
            Desisto del contrato de acceso a las clases de {seller}.
            <br />
            Nombre: <strong>{review.name}</strong>
            <br />
            Correo de la compra: <strong>{review.email}</strong>
          </p>
          <input type="hidden" name="name" value={review.name} />
          <input type="hidden" name="email" value={review.email} />
          <button className="button wide" type="submit" name="step" value="confirm" disabled={pending}>
            {pending ? "Un momento…" : WITHDRAW_CONFIRM_LABEL}
          </button>
          <button className="link-button" type="submit" name="step" value="edit" disabled={pending}>
            Corregir los datos
          </button>
        </>
      ) : (
        <>
          <Field label="Tu nombre" name="name" autoComplete="name" maxLength={80} defaultValue={state.values?.name} />
          <EmailField label="Correo con el que pagaste" defaultValue={state.values?.email} />
          <p>Te enviaremos el acuse de recibo a ese correo.</p>
          <button className="button wide" type="submit" name="step" value="review" disabled={pending}>
            Continuar
          </button>
        </>
      )}
      <p role="alert" className="form-message error">
        {state.error}
      </p>
    </form>
  );
}
