"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LaunchCounter } from "@/components/launch-counter";
import { LAUNCH_CONSENT } from "@/content/launch";
import { track } from "@/lib/client-funnel";

const errors: Record<number, string> = {
  400: "Ese correo no parece correcto. Revísalo.",
  429: "Demasiados intentos seguidos. Espera un minuto y prueba otra vez.",
};
const FAILED = "No se ha podido guardar tu correo. Inténtalo otra vez.";

/** Deja el correo para el aviso del lanzamiento. Solo dice «apuntado» cuando el servidor confirma que está guardado. */
export function NotifyForm() {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    setState("sending");
    try {
      const response = await fetch("/api/avisos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"),
          web: data.get("web"),
        }),
      });
      if (response.status === 204) {
        // Solo cuenta de qué enlace viene la visita: el correo no se envía ni se une a este dato
        track("launch_signup");
        return setState("done");
      }
      setError(errors[response.status] ?? FAILED);
    } catch {
      setError(FAILED);
    }
    setState("idle");
  }

  if (state === "done") {
    return (
      <div className="notify" id="aviso">
        <p className="notify-done" role="status">
          <strong>Apuntado.</strong> Te escribiré el día que abra la venta.
        </p>
        <LaunchCounter joined />
      </div>
    );
  }

  return (
    <form className="notify" id="aviso" onSubmit={submit}>
      <label htmlFor="aviso-correo">
        Déjame tu correo y te aviso el día que abra
      </label>
      <div className="notify-row">
        <input
          id="aviso-correo"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="tu@correo.com"
          maxLength={254}
          required
          aria-describedby="aviso-nota"
        />
        <input
          className="trap"
          name="web"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        <button className="button" type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Guardando…" : "Avísame"}
        </button>
      </div>
      <p role="alert" className="form-message">
        {error}
      </p>
      <p className="notify-note" id="aviso-nota">
        {LAUNCH_CONSENT} <Link href="/legal/privacidad">Privacidad</Link>
      </p>
      <LaunchCounter />
    </form>
  );
}
