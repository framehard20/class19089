import { z } from "zod";

export type FormState = { error?: string; notice?: string; values?: { name?: string; email?: string } };

export const PASSWORD_MIN = 10;

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email("Escribe un correo válido."));
export const newPassword = z
  .string()
  .min(PASSWORD_MIN, `La contraseña necesita al menos ${PASSWORD_MIN} caracteres.`)
  .max(128, "La contraseña es demasiado larga.");
const code = z
  .string()
  .transform((value) => value.replace(/\D/g, ""))
  .pipe(z.string().length(6, "El código tiene 6 números."));

/** De Authy, o uno de los de recuperación. */
export const twoFactorSchema = z.object({
  code: z
    .string()
    .trim()
    .max(40)
    .transform((value) => (/^[\d\s-]+$/.test(value) ? value.replace(/\D/g, "") : value))
    .pipe(z.string().min(6, "El código de Authy tiene 6 números.")),
});

export const signupSchema = z
  .object({
    name: z.string().trim().min(1, "Escribe tu nombre.").max(80, "El nombre es demasiado largo."),
    email,
    password: newPassword,
  })
  .refine((data) => data.password.toLowerCase() !== data.email, "La contraseña no puede ser tu correo.");
export const loginSchema = z.object({ email, password: z.string().min(1, "Escribe tu contraseña.").max(128) });
export const resetSchema = z.object({ email });
export const codeSchema = z.object({ code });
export const resetCodeSchema = z.object({ code, newPassword });
export const withdrawalSchema = z.object({
  // Llega tal cual al correo indicado, así que no admite enlaces
  name: z.string().trim().min(1, "Escribe tu nombre.").max(80).regex(/^[^/:@<>]+$/, "Escribe solo tu nombre."),
  email,
});
export const changePasswordSchema = z.object({
  current: z.string().min(1, "Escribe tu contraseña actual.").max(128),
  next: newPassword,
});

/** Lee un formulario. Si algo falla, devuelve el primer error y lo escrito, menos las contraseñas. */
export function parseForm<T>(schema: z.ZodType<T>, form: FormData): { data: T } | { state: FormState } {
  const result = schema.safeParse(Object.fromEntries(form));
  if (result.success) return { data: result.data };
  return { state: { error: result.error.issues[0].message, values: typedValues(form) } };
}

export function typedValues(form: FormData): FormState["values"] {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value : undefined;
  };
  return { name: text("name"), email: text("email") };
}
