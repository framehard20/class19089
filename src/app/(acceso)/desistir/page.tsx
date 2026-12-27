import type { Metadata } from "next";
import { WithdrawalForm } from "@/components/withdrawal-form";
import { site } from "@/content/site";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Desistir del contrato" };

export default async function WithdrawPage() {
  const user = await getSession();
  return (
    <>
      <h1>Pide tu reembolso</h1>
      <WithdrawalForm seller={site.name} initial={user && { name: user.name, email: user.email }}>
        <p>
          {site.refundPolicy} Si ya aceptaste ese aviso y empezaste una clase, no hay reembolso.
        </p>
      </WithdrawalForm>
    </>
  );
}
