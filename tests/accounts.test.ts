import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, expect, it } from "vitest";
import type { Db } from "@/db";
import * as schema from "@/db/schema";
import { hasAccess } from "@/lib/access";
import {
  changePassword,
  completeChallenge,
  findSession,
  logIn,
  purgeExpired,
  resendCode,
  startChallenge,
} from "@/lib/accounts";
import type { Email } from "@/lib/email";
import { sendWelcome } from "@/lib/welcome";

const URL = "https://example.com";
const client = { ip: "1.2.3.4", userAgent: "test" };
const maria = { email: "maria@gmail.com", name: "María", password: "una-clave-larga" };
let db: Db;

beforeEach(async () => {
  const pg = drizzle(new PGlite(), { schema });
  await migrate(pg, { migrationsFolder: "drizzle" });
  db = pg;
});

async function buy(email = maria.email, id = "1") {
  await db.insert(schema.purchases).values({
    stripeSessionId: `cs_${id}`,
    stripePaymentIntentId: `pi_${id}`,
    email,
    amountTotal: 2000,
    currency: "eur",
  });
}

async function start(input: Parameters<typeof startChallenge>[1], from = client) {
  const result = await startChallenge(db, input, from, URL);
  if (result === "limited") throw new Error("limitado");
  return result;
}
const signup = (email = maria.email) => start({ purpose: "signup", ...maria, email });
const reset = (email = maria.email) => start({ purpose: "reset", email });
const codeIn = (email: Email | null) => email!.subject.slice(0, 6);
const complete = (token: string, code: string, newPassword?: string) =>
  completeChallenge(db, { token, code, newPassword }, client, null);
const wrong = (code: string) => (code === "000000" ? "000001" : "000000");

async function register() {
  await buy();
  const { token, email } = await signup();
  const result = await complete(token, codeIn(email));
  if (result === "invalid") throw new Error("código inválido");
  return result.sessionToken;
}
const enter = (password = maria.password, deviceLimit: number | null = null) =>
  logIn(db, { email: maria.email, password }, client, deviceLimit);

it("quien ha comprado crea su cuenta con el código y queda dentro", async () => {
  const session = await findSession(db, await register());
  expect(session).toMatchObject({ email: maria.email, name: "María" });
  const [user] = await db.select().from(schema.users);
  expect(user.passwordHash).toMatch(/^scrypt\$16384\$8\$5\$/);
});

it("sin compra responde igual, pero no envía nada ni deja crear la cuenta", async () => {
  const { token, email } = await signup();
  expect(token).toBeTruthy();
  expect(email).toBeNull();
  expect(await db.select().from(schema.users)).toHaveLength(0);
});

it("si la compra se devuelve antes de verificar, el código ya no sirve", async () => {
  await buy();
  const { token, email } = await signup();
  await db.update(schema.purchases).set({ status: "refunded" });
  expect(await complete(token, codeIn(email))).toBe("invalid");
});

it("un código solo vale en el navegador que lo pidió", async () => {
  await buy();
  const victim = await signup();
  const attacker = await signup();
  if (codeIn(attacker.email) !== codeIn(victim.email)) {
    expect(await complete(victim.token, codeIn(attacker.email))).toBe("invalid");
  }
  expect(await complete(victim.token, codeIn(victim.email))).not.toBe("invalid");
  expect(await complete(attacker.token, codeIn(attacker.email))).toBe("invalid");
});

it("al quinto fallo el código deja de valer, y uno nuevo funciona", async () => {
  await buy();
  const { token, email } = await signup();
  const code = codeIn(email);
  for (let i = 0; i < 5; i++) expect(await complete(token, wrong(code))).toBe("invalid");
  expect(await complete(token, code)).toBe("invalid");

  const again = await resendCode(db, token, client, URL);
  if (typeof again === "string") throw new Error(again);
  expect(await complete(token, codeIn(again.email))).not.toBe("invalid");
});

it("el código caduca", async () => {
  await buy();
  const { token, email } = await signup();
  await db.update(schema.emailChallenges).set({ codeExpiresAt: new Date(Date.now() - 1) });
  expect(await complete(token, codeIn(email))).toBe("invalid");
});

it("limita los códigos por correo, tenga compra o no", async () => {
  for (const email of ["a@example.com", "b@example.com"]) {
    if (email.startsWith("a")) await buy(email);
    for (let i = 0; i < 5; i++) await signup(email);
    expect(await startChallenge(db, { purpose: "signup", ...maria, email }, client, URL)).toBe("limited");
  }
});

it("registrarse con una cuenta que ya existe avisa a su dueño y no la cambia", async () => {
  await register();
  const { email } = await signup();
  expect(email?.subject).toBe("Ya tienes una cuenta");
  expect(await enter()).toHaveProperty("sessionToken");
});

it("inicia sesión solo con la contraseña correcta y limita los intentos", async () => {
  await register();
  expect(await enter()).toHaveProperty("sessionToken");
  for (let i = 0; i < 5; i++) expect(await enter("otra-clave-larga")).toBe("invalid");
  expect(await enter()).toBe("limited");
  const events = await db.select().from(schema.auditLog).where(eq(schema.auditLog.type, "login_failed"));
  expect(events).toHaveLength(5);
});

it("recuperar la contraseña la cambia y cierra las sesiones abiertas", async () => {
  const old = await register();
  const { token, email } = await reset();
  expect(await complete(token, codeIn(email), "otra-clave-larga")).toHaveProperty("sessionToken");
  expect(await findSession(db, old)).toBeUndefined();
  expect(await enter()).toBe("invalid");
  expect(await enter("otra-clave-larga")).toHaveProperty("sessionToken");
});

it("recuperar sin cuenta manda a registrarse a quien ha comprado, y nada al resto", async () => {
  await buy();
  expect((await reset()).email?.text).toContain(`${URL}/registro`);
  expect((await reset("nadie@example.com")).email).toBeNull();
});

it("cambiar la contraseña pide la actual y cierra las demás sesiones", async () => {
  const other = await register();
  const login = await enter();
  if (typeof login === "string") throw new Error(login);
  const session = (await findSession(db, login.sessionToken))!;
  const input = { userId: session.userId, sessionId: session.id, next: "otra-clave-larga" };
  expect(await changePassword(db, { ...input, current: "no-es-esta" }, client)).toBe("invalid");
  expect(await changePassword(db, { ...input, current: maria.password }, client)).toBe("ok");
  expect(await findSession(db, other)).toBeUndefined();
  expect(await findSession(db, login.sessionToken)).toBeDefined();
});

it("con límite de dispositivos cierra la sesión que lleva más sin usarse", async () => {
  const first = await register();
  await enter(maria.password, 2);
  expect(await findSession(db, first)).toBeDefined();
  await enter(maria.password, 2);
  expect(await findSession(db, first)).toBeUndefined();
  expect(await db.select().from(schema.sessions)).toHaveLength(2);
});

it("un reembolso o una disputa quitan el acceso, y otra compra lo devuelve", async () => {
  await buy();
  expect(await hasAccess(db, maria.email)).toBe(true);
  for (const status of ["refunded", "disputed"] as const) {
    await db.update(schema.purchases).set({ status });
    expect(await hasAccess(db, maria.email)).toBe(false);
  }
  await buy(maria.email, "2");
  expect(await hasAccess(db, maria.email)).toBe(true);
});

it("envía la bienvenida una vez, y la repite si el envío falló", async () => {
  await buy();
  const sent: Email[] = [];
  const fail = async () => {
    throw new Error("sin conexión");
  };
  const send = async (email: Email) => void sent.push(email);
  await expect(sendWelcome(db, fail, "cs_1", URL)).rejects.toThrow("sin conexión");
  await sendWelcome(db, send, "cs_1", URL);
  await sendWelcome(db, send, "cs_1", URL);
  expect(sent).toHaveLength(1);
  expect(sent[0].text).toContain(`${URL}/registro#correo=maria%40gmail.com`);
});

it("la limpieza borra lo caducado y conserva lo vigente", async () => {
  const token = await register();
  await signup("b@example.com");
  await purgeExpired(db);
  expect(await findSession(db, token)).toBeDefined();
  expect(await db.select().from(schema.emailChallenges)).toHaveLength(1);

  const past = new Date(0);
  await db.update(schema.sessions).set({ expiresAt: past });
  await db.update(schema.emailChallenges).set({ createdAt: past });
  await db.update(schema.auditLog).set({ createdAt: past });
  await purgeExpired(db);
  for (const table of [schema.sessions, schema.emailChallenges, schema.auditLog]) {
    expect(await db.select().from(table)).toHaveLength(0);
  }
});
