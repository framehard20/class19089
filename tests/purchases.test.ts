import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type Stripe from "stripe";
import { beforeEach, expect, it } from "vitest";
import type { Db } from "@/db";
import * as schema from "@/db/schema";
import { APP_TAG } from "@/lib/checkout";
import { recordEvent } from "@/lib/funnel";
import { handleStripeEvent } from "@/lib/purchases";

const visitId = "4f6c3a52-6d0b-4d0e-9a35-0e6f4c1d2b3a";
let db: Db;

beforeEach(async () => {
  const pg = drizzle(new PGlite(), { schema });
  await migrate(pg, { migrationsFolder: "drizzle" });
  db = pg;
});

const send = (type: string, object: object, ours = true) =>
  handleStripeEvent(db, { type, data: { object } } as unknown as Stripe.Event, async () => ours);

const session = (extra: object = {}) => ({
  id: "cs_test_1",
  payment_status: "paid",
  payment_intent: "pi_1",
  amount_total: 2000,
  currency: "eur",
  customer_details: { email: " Maria@Gmail.com " },
  metadata: { app: APP_TAG, withdrawal_waived_at: "2026-12-23T10:00:00.000Z", visitId, utmSource: "instagram" },
  ...extra,
});

const all = () => db.select().from(schema.purchases);
const status = async () => (await all())[0]?.status;
const refund = { refunded: true, payment_intent: "pi_1" };

it("guarda la compra una sola vez aunque Stripe repita el aviso", async () => {
  await send("checkout.session.completed", session());
  await send("checkout.session.completed", session());
  const rows = await all();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ email: "maria@gmail.com", amountTotal: 2000, status: "paid" });
  const events = await db.select().from(schema.funnelEvents);
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({ type: "payment_completed", visitId, utmSource: "instagram" });
});

it("espera al cobro real en los métodos de pago lentos", async () => {
  await send("checkout.session.completed", session({ payment_status: "unpaid" }));
  expect(await all()).toHaveLength(0);
  await send("checkout.session.async_payment_succeeded", session());
  expect(await status()).toBe("paid");
});

it("ignora pagos de otros productos de la misma cuenta", async () => {
  await send("checkout.session.completed", session({ metadata: {} }));
  await send("charge.refunded", refund, false);
  expect(await all()).toHaveLength(0);
});

it("retira la compra con un reembolso total, no con uno parcial", async () => {
  await send("checkout.session.completed", session());
  await send("charge.refunded", { ...refund, refunded: false });
  expect(await status()).toBe("paid");
  await send("charge.refunded", refund);
  expect(await status()).toBe("refunded");
});

it("un aviso de pago repetido no deshace un reembolso", async () => {
  await send("checkout.session.completed", session());
  await send("charge.refunded", refund);
  await send("checkout.session.completed", session());
  expect(await status()).toBe("refunded");
});

it("suspende con una disputa y restaura solo si se gana", async () => {
  await send("checkout.session.completed", session());
  await send("charge.dispute.created", { payment_intent: "pi_1" });
  await send("charge.dispute.closed", { payment_intent: "pi_1", status: "lost" });
  expect(await status()).toBe("disputed");
  await send("charge.dispute.closed", { payment_intent: "pi_1", status: "won" });
  expect(await status()).toBe("paid");
});

it("pide a Stripe que reintente si el reembolso llega antes que la compra", async () => {
  await expect(send("charge.refunded", refund)).rejects.toThrow("aún no está registrado");
});

it("cuenta cada evento una vez por visita", async () => {
  await recordEvent(db, "visit", { visitId });
  await recordEvent(db, "visit", { visitId });
  expect(await db.select().from(schema.funnelEvents)).toHaveLength(1);
});
