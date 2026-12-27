"use client";

import { useActionState } from "react";
import { searchCustomers } from "@/app/panel/actions";
import type { Customer } from "@/lib/customers";

const date = new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeZone: "Europe/Madrid" });

export function CustomerList({ initial }: { initial: Customer[] }) {
  const [customers, search, pending] = useActionState(searchCustomers, initial);
  if (initial.length === 0) return <p>Todavía no ha comprado nadie. Aquí verás cada compra y si ya ha creado su cuenta.</p>;

  return (
    <>
      <form action={search} className="search" role="search">
        <input name="buscar" type="search" aria-label="Buscar por correo" placeholder="Buscar por correo" maxLength={254} autoCapitalize="none" />
        <button className="button" type="submit" disabled={pending}>
          Buscar
        </button>
      </form>
      <ul className="sessions" aria-busy={pending}>
        {customers.map((customer) => (
          <li key={customer.id}>
            <div>
              <strong>{customer.email}</strong>
              <small>
                {customer.name ?? "Sin cuenta todavía"} · {date.format(customer.boughtAt)}
              </small>
            </div>
            <span className={customer.withdrawing || customer.status !== "paid" ? "status alert" : "status"}>
              {statusLabel(customer)}
            </span>
          </li>
        ))}
      </ul>
      {customers.length === 0 && <p>Ninguna compra con ese correo.</p>}
    </>
  );
}

function statusLabel({ status, withdrawing, name }: Customer) {
  if (status === "refunded") return "Devuelto";
  if (status === "disputed") return "En disputa";
  if (withdrawing) return "Pide devolución";
  return name === null ? "Pagado" : "Dentro";
}
