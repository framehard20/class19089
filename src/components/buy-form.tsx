"use client";

import { useState, type FormEvent } from "react";
import { getAttribution, track } from "@/lib/client-funnel";

const messages = {
  consent: "Marca la casilla para continuar.",
  closed: "La venta todavía no está abierta.",
  error: "No hemos podido abrir el pago. No se te ha cobrado nada. Inténtalo otra vez.",
};

export function BuyForm({ children }: { children: string }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function buy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    track("buy_click");
    if (!new FormData(event.currentTarget).has("waives")) {
      setMessage(messages.consent);
      return;
    }
    setMessage("");
    setLoading(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waivesWithdrawal: true, attribution: getAttribution() }),
      });
      if (response.ok) {
        const { url } = (await response.json()) as { url: string };
        window.location.assign(url);
        return;
      }
      setMessage(response.status === 503 ? messages.closed : messages.error);
    } catch {
      setMessage(messages.error);
    }
    setLoading(false);
  }

  return (
    <form className="buy-form" onSubmit={buy} noValidate>
      <p className="own-email">
        <strong>Paga con tu propio correo.</strong> Es el mismo con el que crearás tu cuenta. Con otro correo no podrás
        entrar.
      </p>
      <label className="consent">
        <input type="checkbox" name="waives" />
        <span>
          Quiero acceder ya al contenido y entiendo que, al hacerlo, pierdo el derecho de desistimiento de 14 días.
        </span>
      </label>
      <button className="button wide" type="submit" disabled={loading}>
        {loading ? "Abriendo el pago…" : children}
      </button>
      <p role="status" className="form-message">
        {message}
      </p>
    </form>
  );
}
