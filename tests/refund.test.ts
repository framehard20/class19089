import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, expect, it } from "vitest";
import { REFUND_WAIVER } from "@/content/refund";
import type { Db } from "@/db";
import * as schema from "@/db/schema";
import type { Email } from "@/lib/email";
import { lessonPath } from "@/lib/lesson-path";
import { refundStatus, waiveRefund } from "@/lib/refund";

const email = "maria@gmail.com";
const bought = new Date("2026-12-23T22:00:00Z");
const daysLater = (days: number) => new Date(bought.getTime() + days * 86_400_000);
let db: Db;
let sent: Email[];
const send = async (message: Email) => void sent.push(message);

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
  expect(await refundStatus(db, email, daysLater(15))).toEqual({ state: "expired" });
  expect(await refundStatus(db, "nadie@example.com")).toBeUndefined();
});

it("al aceptar envía la confirmación y guarda la fecha y el texto", async () => {
  const at = daysLater(1);
  expect(await waiveRefund(db, send, email, at)).toBe(true);
  expect(await refundStatus(db, email, daysLater(2))).toEqual({ state: "waived", at });
  const [purchase] = await db.select().from(schema.purchases);
  expect(purchase.refundWaiverText).toBe(REFUND_WAIVER);
  expect(sent[0]).toMatchObject({ to: email });
  expect(sent[0].text).toContain(REFUND_WAIVER);
  expect(sent[0].text).toContain("24 de diciembre de 2026");
});

it("aceptar otra vez no cambia la fecha ni repite el correo", async () => {
  await waiveRefund(db, send, email, daysLater(1));
  expect(await waiveRefund(db, send, email, daysLater(3))).toBe(false);
  expect(await refundStatus(db, email)).toEqual({ state: "waived", at: daysLater(1) });
  expect(sent).toHaveLength(1);
});

it("si la confirmación no sale, el reembolso sigue en pie", async () => {
  const fail = async () => {
    throw new Error("sin conexión");
  };
  await expect(waiveRefund(db, fail, email, daysLater(1))).rejects.toThrow("sin conexión");
  expect((await refundStatus(db, email, daysLater(1)))?.state).toBe("available");
});

it("una compra nueva después de un reembolso empieza con su propio plazo", async () => {
  await waiveRefund(db, send, email, daysLater(1));
  await db.update(schema.purchases).set({ status: "refunded" });
  await buy("2", daysLater(5));
  expect((await refundStatus(db, email, daysLater(6)))?.state).toBe("available");
});

it("tras aceptar solo se puede ir a una clase", () => {
  expect(lessonPath("mi-primera-clase")).toBe("/clases/mi-primera-clase");
  for (const bad of [undefined, "", "//malo.com", "../cuenta", "a/b"]) expect(lessonPath(bad)).toBe("/clases");
});
