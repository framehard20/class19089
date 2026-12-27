import { sql } from "drizzle-orm";
import { bigint, bigserial, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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
    /** Cuándo salió el correo con el enlace de registro */
    welcomeSentAt: timestamp("welcome_sent_at", { withTimezone: true }),
    /** Cuándo aceptó perder el reembolso para empezar las clases. Solo se guarda si salió el correo que lo confirma. */
    refundWaivedAt: timestamp("refund_waived_at", { withTimezone: true }),
    /** Texto exacto que aceptó, como prueba */
    refundWaiverText: text("refund_waiver_text"),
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

/** El derecho de acceso no se guarda aquí: se deduce de `purchases` con el mismo correo. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const challengePurpose = pgEnum("challenge_purpose", ["signup", "reset"]);

/** Registro o cambio de contraseña a la espera del código. Solo vale en el navegador que lo pidió. */
export const emailChallenges = pgTable("email_challenges", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  tokenHash: text("token_hash").notNull().unique(),
  purpose: challengePurpose("purpose").notNull(),
  email: text("email").notNull(),
  /** Solo en el registro */
  name: text("name"),
  passwordHash: text("password_hash"),
  codeHash: text("code_hash").notNull(),
  attempts: integer("attempts").notNull().default(0),
  codeExpiresAt: timestamp("code_expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    tokenHash: text("token_hash").notNull().unique(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    /** Cuándo pasó el doble factor en esta sesión */
    twoFactorAt: timestamp("two_factor_at", { withTimezone: true }),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Authy u otra aplicación de códigos. Solo protege el panel. */
export const twoFactor = pgTable("two_factor", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /** Cifrado con TWO_FACTOR_KEY */
  secret: text("secret").notNull(),
  /** Vacío hasta que se escribe el primer código */
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  /** Último intervalo usado, para que un código no valga dos veces */
  lastStep: bigint("last_step", { mode: "number" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Cada uno se borra al usarlo */
export const recoveryCodes = pgTable(
  "recovery_codes",
  {
    codeHash: text("code_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [index("recovery_codes_user_idx").on(t.userId)],
);

export const rateLimits = pgTable("rate_limits", {
  /** Hash de la acción y el correo o la IP */
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetsAt: timestamp("resets_at", { withTimezone: true }).notNull(),
});

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_user_created_idx").on(t.userId, t.createdAt)],
);

export const withdrawalOutcome = pgEnum("withdrawal_outcome", ["accepted", "waived", "expired", "not_found"]);

/** Declaraciones de desistimiento, tal como llegaron. Que sea `accepted` no devuelve el dinero: lo hace Mario en Stripe. */
export const withdrawals = pgTable(
  "withdrawals",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    purchaseId: uuid("purchase_id").references(() => purchases.id),
    name: text("name").notNull(),
    email: text("email").notNull(),
    outcome: withdrawalOutcome("outcome").notNull(),
    /** Cuándo salió el acuse de recibo */
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
    /** El alumno la retiró al empezar una clase */
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("withdrawals_purchase_idx").on(t.purchaseId)],
);
