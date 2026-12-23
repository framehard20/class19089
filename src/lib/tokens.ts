import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

export const newToken = () => randomBytes(32).toString("base64url");
export const newCode = () => randomInt(1_000_000).toString().padStart(6, "0");

/** Sirve para secretos aleatorios largos. Las contraseñas van con Argon2id. */
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Mezcla el código con el token del navegador: con solo la base de datos no se puede averiguar. */
export const hashCode = (token: string, code: string) => sha256(`${token}:${code}`);

export const sameHash = (a: string, b: string) => timingSafeEqual(Buffer.from(a), Buffer.from(b));
