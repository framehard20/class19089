import { and, count, desc, eq, gt, inArray, lt, lte, ne, sql } from "drizzle-orm";
import { alreadyRegisteredEmail, codeEmail, welcomeEmail } from "@/content/emails";
import type { Db } from "@/db";
import { auditLog, emailChallenges, rateLimits, sessions, users } from "@/db/schema";
import { hasAccess } from "./access";
import type { Email } from "./email";
import { hashPassword, verifyPassword } from "./passwords";
import { withinLimits } from "./rate-limit";
import { hashCode, newCode, newToken, sameHash, sha256 } from "./tokens";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
export const CODE_MINUTES = 10;
export const MAX_CODE_ATTEMPTS = 5;
export const CHALLENGE_MINUTES = 60;
export const SESSION_DAYS = 30;
const AUDIT_DAYS = 365;

/** Quién hace la petición, para los límites y el registro de actividad */
export type Client = { ip: string; userAgent: string | null };
type AuditType =
  | "signup"
  | "login"
  | "login_failed"
  | "password_reset"
  | "password_changed"
  | "logout"
  | "session_closed"
  | "refund_waived"
  | "two_factor_enabled"
  | "two_factor_ok"
  | "two_factor_failed"
  | "two_factor_removed"
  | "recovery_code_used"
  | "recovery_codes_renewed";
type Purpose = (typeof emailChallenges.$inferSelect)["purpose"];

const inMinutes = (minutes: number) => new Date(Date.now() + minutes * MINUTE);

export async function audit(db: Db, type: AuditType, userId: string | null, client: Client) {
  await db.insert(auditLog).values({ type, userId, ...client });
}

/**
 * Empieza un registro o un cambio de contraseña. Responde igual tenga o no compra ese correo;
 * la diferencia está solo en `email`, el mensaje que hay que enviar a su dueño.
 */
export async function startChallenge(
  db: Db,
  input: { purpose: Purpose; email: string; name?: string; password?: string },
  client: Client,
  siteUrl: string,
): Promise<{ token: string; email: Email | null } | "limited"> {
  if (!(await canSendCode(db, input.email, client))) return "limited";

  const token = newToken();
  const code = newCode();
  await db.insert(emailChallenges).values({
    tokenHash: sha256(token),
    purpose: input.purpose,
    email: input.email,
    name: input.name,
    passwordHash: input.password ? await hashPassword(input.password) : null,
    codeHash: hashCode(token, code),
    codeExpiresAt: inMinutes(CODE_MINUTES),
  });
  return { token, email: await challengeEmail(db, input.purpose, input.email, code, siteUrl) };
}

export async function resendCode(db: Db, token: string, client: Client, siteUrl: string) {
  const challenge = await findChallenge(db, token);
  if (!challenge) return "expired";
  if (!(await canSendCode(db, challenge.email, client))) return "limited";

  const code = newCode();
  await db
    .update(emailChallenges)
    .set({ codeHash: hashCode(token, code), codeExpiresAt: inMinutes(CODE_MINUTES), attempts: 0 })
    .where(eq(emailChallenges.id, challenge.id));
  return { email: await challengeEmail(db, challenge.purpose, challenge.email, code, siteUrl) };
}

export async function findChallenge(db: Db, token: string) {
  const [challenge] = await db
    .select({ id: emailChallenges.id, purpose: emailChallenges.purpose, email: emailChallenges.email })
    .from(emailChallenges)
    .where(
      and(
        eq(emailChallenges.tokenHash, sha256(token)),
        gt(emailChallenges.createdAt, inMinutes(-CHALLENGE_MINUTES)),
      ),
    );
  return challenge;
}

/** Comprueba el código y crea la cuenta o cambia la contraseña. Devuelve la sesión nueva. */
export async function completeChallenge(
  db: Db,
  input: { token: string; code: string; newPassword?: string },
  client: Client,
  deviceLimit: number | null,
): Promise<{ sessionToken: string; userId: string } | "invalid"> {
  // Se cuenta el intento antes de comparar, para que las peticiones simultáneas no ganen intentos
  const [challenge] = await db
    .update(emailChallenges)
    .set({ attempts: sql`${emailChallenges.attempts} + 1` })
    .where(
      and(
        eq(emailChallenges.tokenHash, sha256(input.token)),
        lt(emailChallenges.attempts, MAX_CODE_ATTEMPTS),
        gt(emailChallenges.codeExpiresAt, new Date()),
      ),
    )
    .returning();
  if (!challenge || !sameHash(challenge.codeHash, hashCode(input.token, input.code))) return "invalid";

  const newPasswordHash = input.newPassword ? await hashPassword(input.newPassword) : null;

  const userId = await db.transaction(async (tx) => {
    const used = await tx
      .delete(emailChallenges)
      .where(eq(emailChallenges.id, challenge.id))
      .returning({ id: emailChallenges.id });
    if (used.length === 0) return undefined;

    if (challenge.purpose === "signup") {
      const { email, name, passwordHash } = challenge;
      if (!name || !passwordHash || !(await hasAccess(tx, email))) return undefined;
      const [user] = await tx
        .insert(users)
        .values({ email, name, passwordHash })
        .onConflictDoNothing()
        .returning({ id: users.id });
      return user?.id;
    }

    if (!newPasswordHash) return undefined;
    const [user] = await tx
      .update(users)
      .set({ passwordHash: newPasswordHash })
      .where(eq(users.email, challenge.email))
      .returning({ id: users.id });
    if (user) await tx.delete(sessions).where(eq(sessions.userId, user.id));
    return user?.id;
  });
  if (!userId) return "invalid";

  await audit(db, challenge.purpose === "signup" ? "signup" : "password_reset", userId, client);
  return { sessionToken: await createSession(db, userId, client, deviceLimit), userId };
}

export async function logIn(
  db: Db,
  input: { email: string; password: string },
  client: Client,
  deviceLimit: number | null,
): Promise<{ sessionToken: string; userId: string } | "invalid" | "limited"> {
  const pairKey = `login:${input.email}:${client.ip}`;
  const allowed = await withinLimits(db, [
    { key: pairKey, max: 5, minutes: 15 },
    { key: `login:${input.email}`, max: 30, minutes: 60 },
    { key: `login-ip:${client.ip}`, max: 40, minutes: 15 },
  ]);
  if (!allowed) return "limited";

  const [user] = await db.select().from(users).where(eq(users.email, input.email));
  if (!(await verifyPassword(user?.passwordHash, input.password))) {
    await audit(db, "login_failed", user?.id ?? null, client);
    return "invalid";
  }

  await db.delete(rateLimits).where(eq(rateLimits.key, sha256(pairKey)));
  await audit(db, "login", user.id, client);
  return { sessionToken: await createSession(db, user.id, client, deviceLimit), userId: user.id };
}

/** Cambia la contraseña y cierra el resto de sesiones. */
export async function changePassword(
  db: Db,
  input: { userId: string; sessionId: string; current: string; next: string },
  client: Client,
): Promise<"ok" | "invalid" | "limited"> {
  if (!(await withinLimits(db, [{ key: `password:${input.userId}`, max: 5, minutes: 15 }]))) return "limited";
  const [user] = await db.select().from(users).where(eq(users.id, input.userId));
  if (!(await verifyPassword(user?.passwordHash, input.current))) return "invalid";

  const passwordHash = await hashPassword(input.next);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, input.userId));
    await tx.delete(sessions).where(and(eq(sessions.userId, input.userId), ne(sessions.id, input.sessionId)));
  });
  await audit(db, "password_changed", input.userId, client);
  return "ok";
}

/** Con límite de dispositivos, la sesión nueva cierra las que lleven más tiempo sin usarse. */
async function createSession(db: Db, userId: string, client: Client, deviceLimit: number | null): Promise<string> {
  const token = newToken();
  await db.transaction(async (tx) => {
    // Bloquea al usuario para que dos entradas simultáneas no se salten el límite
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    if (deviceLimit) {
      const surplus = tx
        .select({ id: sessions.id })
        .from(sessions)
        .where(eq(sessions.userId, userId))
        .orderBy(desc(sessions.lastSeenAt))
        .offset(deviceLimit - 1);
      await tx.delete(sessions).where(inArray(sessions.id, surplus));
    }
    await tx.insert(sessions).values({
      tokenHash: sha256(token),
      userId,
      userAgent: client.userAgent,
      expiresAt: inMinutes(SESSION_DAYS * 24 * 60),
    });
  });
  return token;
}

export async function findSession(db: Db, token: string) {
  const [session] = await db
    .select({
      id: sessions.id,
      lastSeenAt: sessions.lastSeenAt,
      twoFactorAt: sessions.twoFactorAt,
      userId: users.id,
      email: users.email,
      name: users.name,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())));
  if (!session) return undefined;

  if (session.lastSeenAt < inMinutes(-5)) {
    await db.update(sessions).set({ lastSeenAt: new Date() }).where(eq(sessions.id, session.id));
  }
  return session;
}

/** Borra lo caducado y los registros de actividad con más de un año. */
export async function purgeExpired(db: Db) {
  const now = new Date();
  await db.delete(emailChallenges).where(lte(emailChallenges.createdAt, inMinutes(-CHALLENGE_MINUTES)));
  await db.delete(rateLimits).where(lte(rateLimits.resetsAt, now));
  await db.delete(sessions).where(lte(sessions.expiresAt, now));
  await db.delete(auditLog).where(lte(auditLog.createdAt, new Date(now.getTime() - AUDIT_DAYS * DAY)));
}

const canSendCode = (db: Db, email: string, client: Client) =>
  withinLimits(db, [
    { key: `code:${email}`, max: 5, minutes: 60 },
    { key: `code-day:${email}`, max: 10, minutes: 24 * 60 },
    { key: `code-ip:${client.ip}`, max: 20, minutes: 60 },
  ]);

async function challengeEmail(
  db: Db,
  purpose: Purpose,
  email: string,
  code: string,
  siteUrl: string,
): Promise<Email | null> {
  const [paid, [{ accounts }]] = await Promise.all([
    hasAccess(db, email),
    db.select({ accounts: count() }).from(users).where(eq(users.email, email)),
  ]);
  const hasAccount = accounts > 0;

  if (purpose === "signup" && hasAccount) return { to: email, ...alreadyRegisteredEmail(siteUrl, email) };
  if (purpose === "reset" && !hasAccount) return paid ? { to: email, ...welcomeEmail(siteUrl, email) } : null;
  return hasAccount || paid ? { to: email, ...codeEmail(code, purpose) } : null;
}
