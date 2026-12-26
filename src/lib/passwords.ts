import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * scrypt con parámetros de OWASP (16 MB por contraseña). Argon2id sería la primera opción, pero su módulo nativo no
 * funciona en Cloudflare, y con más memoria varias entradas a la vez se acercarían a su límite de 128 MB.
 */
const params = { N: 2 ** 14, r: 8, p: 5 };
const KEY_BYTES = 32;
const SALT_BYTES = 16;
const prefix = `scrypt$${params.N}$${params.r}$${params.p}$`;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await derive(password, salt);
  return `${prefix}${salt.toString("base64")}$${key.toString("base64")}`;
}

/** Sin cuenta tarda lo mismo que con ella, para no revelar qué correos están registrados. */
export async function verifyPassword(stored: string | undefined, password: string): Promise<boolean> {
  if (stored !== undefined && !stored.startsWith(prefix)) throw new Error("Contraseña guardada con otro formato");
  const [salt, expected] = stored
    ? stored.slice(prefix.length).split("$").map((part) => Buffer.from(part, "base64"))
    : [Buffer.alloc(SALT_BYTES), Buffer.alloc(KEY_BYTES)];
  const matches = timingSafeEqual(await derive(password, salt), expected);
  return stored !== undefined && matches;
}

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_BYTES, params, (error, key) => (error ? reject(error) : resolve(key))),
  );
}
