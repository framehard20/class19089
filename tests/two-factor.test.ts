import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Db } from "@/db";
import * as schema from "@/db/schema";
import { completeChallenge, findSession, logIn, startChallenge } from "@/lib/accounts";
import { findCustomers } from "@/lib/customers";
import { hashPassword } from "@/lib/passwords";
import { currentStep, otpauthUrl, toBase32, totp } from "@/lib/totp";
import {
  enableTwoFactor,
  hasTwoFactor,
  isVerified,
  passTwoFactor,
  pendingSecret,
  recoveryCodesLeft,
  removeTwoFactor,
  renewRecoveryCodes,
} from "@/lib/two-factor";

const client = { ip: "1.2.3.4", userAgent: "test" };
const email = "admin@example.com";
const password = "una-clave-larga";
let db: Db;
let userId: string;

beforeEach(async () => {
  vi.stubEnv("TWO_FACTOR_KEY", Buffer.alloc(32, 7).toString("base64"));
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-01T10:00:00Z") });
  const pg = drizzle(new PGlite(), { schema });
  await migrate(pg, { migrationsFolder: "drizzle" });
  db = pg;
  const passwordHash = await hashPassword(password);
  [{ id: userId }] = await db.insert(schema.users).values({ email, name: "Admin", passwordHash }).returning();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const later = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000);

async function enter() {
  const result = await logIn(db, { email, password }, client, null);
  if (typeof result === "string") throw new Error(result);
  return session(result.sessionToken);
}
async function session(token: string) {
  const found = (await findSession(db, token))!;
  return { token, account: { userId, sessionId: found.id }, verified: isVerified(found) };
}
async function enabled() {
  const current = await enter();
  const secret = (await pendingSecret(db, userId))!;
  const result = await enableTwoFactor(db, current.account, totp(secret, currentStep()), client);
  if (typeof result === "string") throw new Error(result);
  later(30);
  return { ...current, secret, codes: result.codes };
}
const wrong = (secret: Buffer) => {
  const near = [-1, 0, 1].map((offset) => totp(secret, currentStep() + offset));
  return ["000000", "000001", "000002", "000003"].find((code) => !near.includes(code))!;
};

it("genera los códigos de los ejemplos del estándar", () => {
  const secret = Buffer.from("12345678901234567890");
  expect(toBase32(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  expect(totp(secret, currentStep(59_000))).toBe("287082");
  expect(totp(secret, currentStep(1_111_111_109_000))).toBe("081804");
  expect(totp(secret, currentStep(20_000_000_000_000))).toBe("353130");
  expect(otpauthUrl(secret, "YILTEC", "a@b.com")).toBe(
    "otpauth://totp/YILTEC:a%40b.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=YILTEC",
  );
});

it("la clave no cambia al volver a la página y deja de enseñarse al activarla", async () => {
  const current = await enter();
  const secret = (await pendingSecret(db, userId))!;
  expect(await pendingSecret(db, userId)).toEqual(secret);
  const [row] = await db.select().from(schema.twoFactor);
  expect(row.secret).not.toContain(secret.toString("base64"));
  expect(await hasTwoFactor(db, userId)).toBe(false);

  expect(await enableTwoFactor(db, current.account, wrong(secret), client)).toBe("invalid");
  expect(await passTwoFactor(db, current.account, totp(secret, currentStep()), client)).toBe("invalid");
  expect((await session(current.token)).verified).toBe(false);

  expect(await enableTwoFactor(db, current.account, totp(secret, currentStep()), client)).toHaveProperty("codes");
  expect(await hasTwoFactor(db, userId)).toBe(true);
  expect(await pendingSecret(db, userId)).toBeUndefined();
  expect((await session(current.token)).verified).toBe(true);
});

it("solo vale en la sesión que lo pasó, y durante 4 horas", async () => {
  const first = await enabled();
  const second = await enter();
  expect(second.verified).toBe(false);
  expect(await passTwoFactor(db, second.account, totp(first.secret, currentStep()), client)).toBe("ok");
  expect((await session(second.token)).verified).toBe(true);
  later(4 * 60 * 60);
  expect((await session(second.token)).verified).toBe(false);
});

it("cada código vale una vez, también si llegan dos a la vez", async () => {
  const { account, secret } = await enabled();
  const code = totp(secret, currentStep());
  const results = await Promise.all([1, 2].map(() => passTwoFactor(db, account, code, client)));
  expect(results.sort()).toEqual(["ok", "used"]);
});

it("admite 30 segundos de desvío, no más", async () => {
  const { account, secret } = await enabled();
  expect(await passTwoFactor(db, account, totp(secret, currentStep() + 2), client)).toBe("invalid");
  expect(await passTwoFactor(db, account, totp(secret, currentStep() + 1), client)).toBe("ok");
});

it("al sexto intento bloquea, aunque el código sea bueno", async () => {
  const { account, secret } = await enabled();
  for (let i = 0; i < 5; i++) expect(await passTwoFactor(db, account, wrong(secret), client)).toBe("invalid");
  expect(await passTwoFactor(db, account, totp(secret, currentStep()), client)).toBe("limited");
});

it("un código de recuperación entra una sola vez, escrito de cualquier forma", async () => {
  const { codes } = await enabled();
  expect(new Set(codes).size).toBe(8);
  const { account } = await enter();
  expect(await passTwoFactor(db, account, codes[0].toLowerCase().replaceAll("-", " "), client)).toBe("recovered");
  expect(await passTwoFactor(db, account, codes[0], client)).toBe("invalid");
  expect(await recoveryCodesLeft(db, userId)).toBe(7);
});

it("los códigos nuevos anulan los anteriores", async () => {
  const { account, secret, codes } = await enabled();
  expect(await renewRecoveryCodes(db, userId, wrong(secret), client)).toBe("invalid");
  expect(await renewRecoveryCodes(db, userId, totp(secret, currentStep()), client)).toHaveProperty("codes");
  expect(await passTwoFactor(db, account, codes[0], client)).toBe("invalid");
  expect(await recoveryCodesLeft(db, userId)).toBe(8);
});

it("cambiar de móvil exige un código y obliga a configurarlo otra vez", async () => {
  const { token, secret, codes } = await enabled();
  expect(await removeTwoFactor(db, userId, wrong(secret), client)).toBe("invalid");
  expect(await removeTwoFactor(db, userId, codes[3], client)).toBe("ok");
  expect((await session(token)).verified).toBe(false);
  expect(await recoveryCodesLeft(db, userId)).toBe(0);
  expect(await pendingSecret(db, userId)).not.toEqual(secret);
});

it("recuperar la contraseña por correo no quita el doble factor", async () => {
  const old = await enabled();
  const challenge = await startChallenge(db, { purpose: "reset", email }, client, "https://example.com");
  if (typeof challenge === "string") throw new Error(challenge);
  const code = challenge.email!.subject.slice(0, 6);
  const result = await completeChallenge(db, { token: challenge.token, code, newPassword: "otra-clave-larga" }, client, null);
  if (typeof result === "string") throw new Error(result);
  expect((await session(result.sessionToken)).verified).toBe(false);
  expect(await hasTwoFactor(db, userId)).toBe(true);
  expect(await findSession(db, old.token)).toBeUndefined();
});

it("sin la clave de cifrado no se abre", async () => {
  const { account, secret } = await enabled();
  vi.stubEnv("TWO_FACTOR_KEY", "");
  await expect(passTwoFactor(db, account, totp(secret, currentStep()), client)).rejects.toThrow("TWO_FACTOR_KEY");
});

it("la lista de compras dice quién tiene cuenta y quién pide la devolución", async () => {
  const buy = (n: number, buyer: string) =>
    db
      .insert(schema.purchases)
      .values({ stripeSessionId: `cs_${n}`, stripePaymentIntentId: `pi_${n}`, email: buyer, amountTotal: 2000, currency: "eur" })
      .returning();
  await buy(1, email);
  const [{ id }] = await buy(2, "a_b@example.com");
  await db.insert(schema.withdrawals).values({ purchaseId: id, name: "A", email: "a_b@example.com", outcome: "accepted" });

  expect(await findCustomers(db, "ADMIN@")).toMatchObject([{ email, name: "Admin", withdrawing: false }]);
  expect(await findCustomers(db, "_")).toMatchObject([{ email: "a_b@example.com", name: null, withdrawing: true }]);
  await db.update(schema.purchases).set({ status: "refunded" }).where(eq(schema.purchases.id, id));
  expect(await findCustomers(db, "a_b")).toMatchObject([{ status: "refunded", withdrawing: false }]);
});
