"use client";

import { useState, type FormEvent } from "react";
import { NotifyForm } from "@/components/notify-form";
import { dataController, site } from "@/content/site";
import { getAttribution, track } from "@/lib/client-funnel";

const messages = {
  closed: "La venta todavía no está abierta.",
  error: "No hemos podido abrir el pago. No se te ha cobrado nada. Inténtalo otra vez.",
};

/** Con `open` a false la venta está cerrada: se avisa en el botón, antes de que nadie lo pulse. */
export function BuyForm({ children, open }: { children: string; open: boolean }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function buy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    track("buy_click");
    setMessage("");
    setLoading(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attribution: getAttribution() }),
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

  if (!open && dataController()) {
    return (
      <div className="buy-form">
        <p className="button wide soon">La venta abre pronto</p>
        <NotifyForm id="aviso-precio" />
      </div>
    );
  }

  return (
    <form className="buy-form" onSubmit={buy} noValidate>
      <p className="own-email">
        <strong>Paga con tu propio correo.</strong> Es el mismo con el que crearás tu cuenta. Con otro correo no podrás
        entrar.
      </p>
      <button className="button wide" type="submit" disabled={loading || !open}>
        {!open ? "La venta abre pronto" : loading ? "Abriendo el pago…" : children}
      </button>
      {site.refundPolicy && <p className="refund">{site.refundPolicy}</p>}
      <p role="status" className="form-message">
        {message}
      </p>
    </form>
  );
}
