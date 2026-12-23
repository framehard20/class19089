import { hash, verify, type Options } from "@node-rs/argon2";
import { newToken } from "./tokens";

/** Argon2id (el algoritmo por defecto) con los parámetros mínimos que recomienda OWASP */
const options: Options = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

export const hashPassword = (password: string) => hash(password, options);

let decoy: Promise<string> | undefined;

/** Sin cuenta tarda lo mismo que con ella, para no revelar qué correos están registrados. */
export async function verifyPassword(stored: string | undefined, password: string): Promise<boolean> {
  decoy ??= hashPassword(newToken());
  const matches = await verify(stored ?? (await decoy), password);
  return stored !== undefined && matches;
}
