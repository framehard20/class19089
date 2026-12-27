import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { encode } from "uqr";
import { StudentShell } from "@/components/student-shell";
import { CopyButton, EnableForm, VerifyForm } from "@/components/two-factor-forms";
import { site } from "@/content/site";
import { getDb } from "@/db";
import { requireOwner } from "@/lib/session";
import { otpauthUrl, toBase32 } from "@/lib/totp";
import { hasTwoFactor, isVerified, pendingSecret } from "@/lib/two-factor";

export const metadata: Metadata = { title: "Doble factor", robots: { index: false } };

export default async function VerifyAdminPage() {
  const user = await requireOwner();
  if (isVerified(user)) redirect("/panel");

  if (await hasTwoFactor(getDb(), user.userId)) {
    return (
      <StudentShell>
        <div className="wrap narrow account">
          <h1>Panel de administrador</h1>
          <section className="panel">
            <p>Abre Authy y escribe el código de {site.name}.</p>
            <VerifyForm />
          </section>
        </div>
      </StudentShell>
    );
  }

  const secret = await pendingSecret(getDb(), user.userId);
  // Se ha activado entre las dos consultas, desde otra pestaña
  if (!secret) redirect("/panel/verificar");
  const key = toBase32(secret);

  return (
    <StudentShell>
      <div className="wrap narrow account">
        <h1>Protege tu panel</h1>
        <p className="lead">Solo se hace una vez. Después, para entrar te pedirá el código de Authy.</p>
        <section className="panel">
          <h2>1. Añade {site.name} a Authy</h2>
          <p>
            Copia la clave. En Authy pulsa <strong>Add Account</strong>, elige <strong>escribir la clave a mano</strong> y
            pégala. Ponle de nombre {site.name}.
          </p>
          <code className="secret">{key.match(/.{4}/g)!.join(" ")}</code>
          <CopyButton text={key}>Copiar la clave</CopyButton>
          <details>
            <summary>Estoy en el ordenador: escanear un QR</summary>
            <Qr text={otpauthUrl(secret, site.name, user.email)} />
          </details>
          <p className="fine">No enseñes esta clave a nadie ni la grabes en un vídeo.</p>
        </section>
        <section className="panel">
          <EnableForm />
        </section>
      </div>
    </StudentShell>
  );
}

function Qr({ text }: { text: string }) {
  const { data, size } = encode(text, { border: 4 });
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Código QR para Authy" shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
