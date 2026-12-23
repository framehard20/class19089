import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, expect, it } from "vitest";
import { waiverText } from "@/content/refund";
import type { Db } from "@/db";
import * as schema from "@/db/schema";
import type { Email } from "@/lib/email";
import { lessonPath } from "@/lib/lesson-path";
import { pendingWithdrawal, refundStatus, waiveRefund } from "@/lib/refund";
import { withdraw } from "@/lib/withdrawals";

const email = "maria@gmail.com";
const bought = new Date("2026-12-23T22:00:00Z");
const daysLater = (days: number) => new Date(bought.getTime() + days * 86_400_000);
let db: Db;
let sent: Email[];
const send = async (message: Email): Promise<void> => void sent.push(message);

async function buy(id: string, createdAt = bought) {
  await db.insert(schema.purchases).values({
    stripeSessionId: `cs_${id}`,
    stripePaymentIntentId: `pi_${id}`,
    email,
    amountTotal: 2000,
    currency: "eur",
    createdAt,
  });
}

beforeEach(async () => {
  const pg = drizzle(new PGlite(), { schema });
  await migrate(pg, { migrationsFolder: "drizzle" });
  db = pg;
  sent = [];
  await buy("1");
});

it("conserva el reembolso 14 días si no empieza ninguna clase", async () => {
  expect(await refundStatus(db, email, daysLater(14))).toEqual({ state: "available", until: daysLater(14) });
  expect(await refundStatus(db, email, daysLater(15))).toEqual({ state: "expired", at: daysLater(14) });
  expect(await refundStatus(db, "nadie@example.com")).toBeUndefined();
});

it("al aceptar envía la confirmación y guarda la fecha y el texto", async () => {
  const at = daysLater(1);
  expect(await waiveRefund(db, send, email, { now: at })).toBe(true);
  expect(await refundStatus(db, email, daysLater(2))).toEqual({ state: "waived", at });
  const [purchase] = await db.select().from(schema.purchases);
  expect(purchase.refundWaiverText).toBe(waiverText(false));
  expect(sent[0]).toMatchObject({ to: email });
  expect(sent[0].text).toContain(waiverText(false));
  expect(sent[0].text).toContain("24 de diciembre de 2026");
});

it("aceptar otra vez no cambia la fecha ni repite el correo", async () => {
  await waiveRefund(db, send, email, { now: daysLater(1) });
  expect(await waiveRefund(db, send, email, { now: daysLater(3) })).toBe(false);
  expect(await refundStatus(db, email)).toEqual({ state: "waived", at: daysLater(1) });
  expect(sent).toHaveLength(1);
});

it("si la confirmación no sale, el reembolso sigue en pie", async () => {
  const fail = async () => {
    throw new Error("sin conexión");
  };
  await expect(waiveRefund(db, fail, email, { now: daysLater(1) })).rejects.toThrow("sin conexión");
  expect((await refundStatus(db, email, daysLater(1)))?.state).toBe("available");
});

it("una compra nueva después de un reembolso empieza con su propio plazo", async () => {
  await waiveRefund(db, send, email, { now: daysLater(1) });
  await db.update(schema.purchases).set({ status: "refunded" });
  await buy("2", daysLater(5));
  expect((await refundStatus(db, email, daysLater(6)))?.state).toBe("available");
});

it("tras aceptar solo se puede ir a una clase", () => {
  expect(lessonPath("mi-primera-clase")).toBe("/clases/mi-primera-clase");
  for (const bad of [undefined, "", "//malo.com", "../cuenta", "a/b"]) expect(lessonPath(bad)).toBe("/clases");
});

const mario = "mario@example.com";
const declare = (now = daysLater(1), from = email, sender = send) =>
  withdraw(db, sender, { name: "María", email: from }, { ip: "1.2.3.4", userAgent: null }, { notify: mario, now });
const outcomes = async () => (await db.select().from(schema.withdrawals)).map((row) => row.outcome);

it("desistir en plazo envía el acuse con fecha y hora, y avisa a Mario con el pago", async () => {
  expect(await declare()).toEqual({ at: daysLater(1), acknowledged: true });
  expect(sent.map((message) => message.to)).toEqual([email, mario]);
  expect(sent[0].text).toMatch(/24 de diciembre de 2026.*23:00/);
  expect(sent[0].text).toContain("20,00");
  expect(sent[1].text).toContain("pi_1");
  const [row] = await db.select().from(schema.withdrawals);
  expect(row).toMatchObject({ outcome: "accepted", email });
  expect(row.acknowledgedAt).not.toBeNull();
  expect(await pendingWithdrawal(db, email)).toEqual(daysLater(1));
});

it("quien ya empezó una clase, llega tarde o no ha comprado recibe el acuse, pero no hay devolución", async () => {
  await declare(daysLater(20));
  await waiveRefund(db, send, email, { now: daysLater(1) });
  sent = [];
  await declare(daysLater(2));
  await declare(daysLater(2), "nadie@example.com");
  expect(await outcomes()).toEqual(["expired", "waived", "not_found"]);
  expect(sent.map((message) => message.to)).toEqual([email, "nadie@example.com"]);
  expect(sent[0].text).toContain("No hay reembolso");
  expect(await pendingWithdrawal(db, email)).toBeUndefined();
});

it("si el acuse falla, la declaración queda guardada y se avisa a Mario", async () => {
  const onlyMario = async (message: Email) => {
    if (message.to !== mario) throw new Error("sin conexión");
    sent.push(message);
  };
  expect(await declare(daysLater(1), email, onlyMario)).toMatchObject({ acknowledged: false });
  expect(await outcomes()).toEqual(["accepted"]);
  expect(sent[0].text).toContain("El acuse de recibo no se pudo enviar");
});

it("empezar una clase después de desistir retira la petición", async () => {
  await declare();
  sent = [];
  expect(await waiveRefund(db, send, email, { notify: mario, now: daysLater(2) })).toBe(true);
  expect(await pendingWithdrawal(db, email)).toBeUndefined();
  expect(sent.map((message) => message.to)).toEqual([email, mario]);
  expect(sent[0].text).toContain("También retiro la devolución");
});

it("en un pago duplicado devuelve el que aún tiene reembolso", async () => {
  await buy("2", daysLater(1));
  await waiveRefund(db, send, email, { now: daysLater(2) });
  await declare(daysLater(3));
  expect(sent.at(-1)?.text).toContain("pi_2");
});

it("limita las peticiones por correo", async () => {
  for (let i = 0; i < 3; i++) expect(await declare()).not.toBe("limited");
  expect(await declare()).toBe("limited");
});
