import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { and, count, eq, isNotNull, isNull, lt, or } from "drizzle-orm";
import type { Db } from "@/db";
import { rateLimits, recoveryCodes, sessions, twoFactor } from "@/db/schema";
import { audit, type Client } from "./accounts";
import { withinLimits } from "./rate-limit";
import { currentStep, toBase32, totp } from "./totp";
import { sameHash, sha256 } from "./tokens";

/** Cuánto vale el doble factor en una sesión antes de volver a pedirlo */
export const TWO_FACTOR_HOURS = 4;
const RECOVERY_CODES = 8;

type Account = { userId: string; sessionId: string };
export type CodeError = "invalid" | "used" | "limited";

export const isVerified = (session: { twoFactorAt: Date | null }) =>
  session.twoFactorAt !== null && session.twoFactorAt.getTime() > Date.now() - TWO_FACTOR_HOURS * 60 * 60_000;

/** La clave que hay que copiar en Authy. Es la misma hasta que se confirma; después no se vuelve a enseñar. */
export async function pendingSecret(db: Db, userId: string): Promise<Buffer | undefined> {
  await db
    .insert(twoFactor)
    .values({ userId, secret: encrypt(randomBytes(20), userId) })
    .onConflictDoNothing();
  const [row] = await db
    .select({ secret: twoFactor.secret })
    .from(twoFactor)
    .where(and(eq(twoFactor.userId, userId), isNull(twoFactor.confirmedAt)));
  return row && decrypt(row.secret, userId);
}

export async function hasTwoFactor(db: Db, userId: string): Promise<boolean> {
  const rows = await db
    .select({ userId: twoFactor.userId })
    .from(twoFactor)
    .where(and(eq(twoFactor.userId, userId), isNotNull(twoFactor.confirmedAt)));
  return rows.length > 0;
}

/** Primer código de Authy: activa el doble factor y devuelve los códigos de recuperación, que no se pueden volver a ver. */
export async function enableTwoFactor(
  db: Db,
  account: Account,
  code: string,
  client: Client,
): Promise<{ codes: string[] } | CodeError> {
  if (!(await canTry(db, account.userId))) return "limited";
  const result = await spendTotp(db, account.userId, code, false);
  if (result !== "ok") return fail(db, account.userId, result, client);

  const codes = await db.transaction(async (tx) => {
    const confirmed = await tx
      .update(twoFactor)
      .set({ confirmedAt: new Date() })
      .where(and(eq(twoFactor.userId, account.userId), isNull(twoFactor.confirmedAt)))
      .returning({ userId: twoFactor.userId });
    if (confirmed.length === 0) return undefined;
    // Las demás sesiones abiertas antes de proteger la cuenta tienen que volver a entrar
    await tx.update(sessions).set({ twoFactorAt: null }).where(eq(sessions.userId, account.userId));
    await trust(tx, account);
    return replaceRecoveryCodes(tx, account.userId);
  });
  if (!codes) return "invalid";
  await succeed(db, account.userId, "two_factor_enabled", client);
  return { codes };
}

/** Código de Authy, o uno de recuperación, para abrir el panel en esta sesión. */
export async function passTwoFactor(
  db: Db,
  account: Account,
  code: string,
  client: Client,
): Promise<"ok" | "recovered" | CodeError> {
  const result = await checkCode(db, account.userId, code, client);
  if (result !== "ok" && result !== "recovered") return result;
  await trust(db, account);
  await succeed(db, account.userId, result === "ok" ? "two_factor_ok" : "recovery_code_used", client);
  return result;
}

/** Cambia todos los códigos de recuperación. Pide otro código aunque la sesión ya haya pasado el doble factor. */
export async function renewRecoveryCodes(
  db: Db,
  userId: string,
  code: string,
  client: Client,
): Promise<{ codes: string[] } | CodeError> {
  const result = await checkCode(db, userId, code, client);
  if (result !== "ok" && result !== "recovered") return result;
  const codes = await db.transaction((tx) => replaceRecoveryCodes(tx, userId));
  await succeed(db, userId, "recovery_codes_renewed", client);
  return { codes };
}

/** Para pasar Authy a otro móvil: lo quita y la próxima visita al panel empieza de cero. */
export async function removeTwoFactor(db: Db, userId: string, code: string, client: Client): Promise<"ok" | CodeError> {
  const result = await checkCode(db, userId, code, client);
  if (result !== "ok" && result !== "recovered") return result;
  await db.transaction(async (tx) => {
    await tx.delete(recoveryCodes).where(eq(recoveryCodes.userId, userId));
    await tx.delete(twoFactor).where(eq(twoFactor.userId, userId));
    await tx.update(sessions).set({ twoFactorAt: null }).where(eq(sessions.userId, userId));
  });
  await succeed(db, userId, "two_factor_removed", client);
  return "ok";
}

export async function recoveryCodesLeft(db: Db, userId: string): Promise<number> {
  const [{ left }] = await db.select({ left: count() }).from(recoveryCodes).where(eq(recoveryCodes.userId, userId));
  return left;
}

const limitKey = (userId: string) => `two-factor:${userId}`;
const canTry = (db: Db, userId: string) =>
  withinLimits(db, [
    { key: limitKey(userId), max: 5, minutes: 15 },
    { key: `two-factor-day:${userId}`, max: 40, minutes: 24 * 60 },
  ]);

async function checkCode(db: Db, userId: string, code: string, client: Client): Promise<"ok" | "recovered" | CodeError> {
  if (!(await canTry(db, userId))) return "limited";
  if (/^\d{6}$/.test(code)) {
    const result = await spendTotp(db, userId, code, true);
    return result === "ok" ? "ok" : fail(db, userId, result, client);
  }
  const used = await db
    .delete(recoveryCodes)
    .where(and(eq(recoveryCodes.userId, userId), eq(recoveryCodes.codeHash, hashRecovery(userId, code))))
    .returning({ codeHash: recoveryCodes.codeHash });
  return used.length > 0 ? "recovered" : fail(db, userId, "invalid", client);
}

/** Admite el código anterior y el siguiente, por si el reloj del móvil va algo desviado. Cada uno vale una sola vez. */
async function spendTotp(db: Db, userId: string, code: string, confirmed: boolean): Promise<"ok" | "invalid" | "used"> {
  const [row] = await db.select().from(twoFactor).where(eq(twoFactor.userId, userId));
  if (!row || (row.confirmedAt !== null) !== confirmed) return "invalid";
  const secret = decrypt(row.secret, userId);
  const now = currentStep();
  const step = [now, now - 1, now + 1].find((candidate) => sameHash(sha256(totp(secret, candidate)), sha256(code)));
  if (step === undefined) return "invalid";

  const accepted = await db
    .update(twoFactor)
    .set({ lastStep: step })
    .where(and(eq(twoFactor.userId, userId), or(isNull(twoFactor.lastStep), lt(twoFactor.lastStep, step))))
    .returning({ userId: twoFactor.userId });
  return accepted.length > 0 ? "ok" : "used";
}

async function fail(db: Db, userId: string, result: "invalid" | "used", client: Client) {
  await audit(db, "two_factor_failed", userId, client);
  return result;
}

async function succeed(db: Db, userId: string, type: Parameters<typeof audit>[1], client: Client) {
  await db.delete(rateLimits).where(eq(rateLimits.key, sha256(limitKey(userId))));
  await audit(db, type, userId, client);
}

const trust = (db: Pick<Db, "update">, { userId, sessionId }: Account) =>
  db
    .update(sessions)
    .set({ twoFactorAt: new Date() })
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)));

async function replaceRecoveryCodes(db: Pick<Db, "delete" | "insert">, userId: string): Promise<string[]> {
  const codes = Array.from({ length: RECOVERY_CODES }, () => toBase32(randomBytes(10)).match(/.{4}/g)!.join("-"));
  await db.delete(recoveryCodes).where(eq(recoveryCodes.userId, userId));
  await db.insert(recoveryCodes).values(codes.map((code) => ({ userId, codeHash: hashRecovery(userId, code) })));
  return codes;
}

const hashRecovery = (userId: string, code: string) =>
  createHmac("sha256", key())
    .update(`${userId}:${code.toUpperCase().replace(/[^A-Z2-7]/g, "")}`)
    .digest("hex");

/** 32 bytes en base64. Vive solo en los secretos del Worker: con una copia de la base de datos no se saca ningún código. */
function key(): Buffer {
  const value = Buffer.from(process.env.TWO_FACTOR_KEY ?? "", "base64");
  if (value.length !== 32) throw new Error("Falta TWO_FACTOR_KEY o no son 32 bytes en base64");
  return value;
}

function encrypt(secret: Buffer, userId: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv).setAAD(Buffer.from(userId));
  const data = Buffer.concat([cipher.update(secret), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

function decrypt(stored: string, userId: string): Buffer {
  const bytes = Buffer.from(stored, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12), { authTagLength: 16 })
    .setAAD(Buffer.from(userId))
    .setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
}
