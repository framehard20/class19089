import { sql } from "drizzle-orm";
import { bigserial, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const purchaseStatus = pgEnum("purchase_status", ["paid", "refunded", "disputed"]);

export const purchases = pgTable(
  "purchases",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    stripeSessionId: text("stripe_session_id").notNull().unique(),
    stripePaymentIntentId: text("stripe_payment_intent_id").notNull().unique(),
    email: text("email").notNull(),
    amountTotal: integer("amount_total").notNull(),
    currency: text("currency").notNull(),
    status: purchaseStatus("status").notNull().default("paid"),
    /** Momento en que aceptó perder el desistimiento a cambio del acceso inmediato */
    withdrawalWaivedAt: timestamp("withdrawal_waived_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("purchases_email_idx").on(t.email)],
);

export const funnelEvents = pgTable(
  "funnel_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    /** Aleatorio por carga de página. No identifica a nadie ni se guarda en su navegador. */
    visitId: uuid("visit_id").notNull(),
    type: text("type").notNull(),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    referrerHost: text("referrer_host"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("funnel_events_visit_type_idx").on(t.visitId, t.type),
    index("funnel_events_type_created_idx").on(t.type, t.createdAt),
  ],
);
