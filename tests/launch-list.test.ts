import { DatabaseSync } from "node:sqlite";
import { expect, test } from "vitest";
import { LAUNCH_CONSENT } from "@/content/launch";
import {
  addToLaunchList,
  launchCount,
  LAUNCH_COUNT_FROM,
  signupSchema,
  type LaunchDb,
} from "@/lib/launch-list";

function memoryDb() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(
    "CREATE TABLE launch_list (email TEXT PRIMARY KEY, consent TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)",
  );
  const db: LaunchDb = {
    prepare: (sql) => ({
      bind: (...values) => ({
        run: async () => {
          sqlite.prepare(sql).run(...values);
          return { success: true };
        },
      }),
      first: async <T>(column: string) =>
        (sqlite.prepare(sql).get()?.[column] ?? null) as T | null,
    }),
  };
  return { sqlite, db };
}

test("guarda cada correo una sola vez, con el texto aceptado", async () => {
  const { sqlite, db } = memoryDb();
  await addToLaunchList(db, "ana@example.com");
  await addToLaunchList(db, "ana@example.com");
  const rows = sqlite
    .prepare("SELECT email, consent, created_at FROM launch_list")
    .all();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    email: "ana@example.com",
    consent: LAUNCH_CONSENT,
  });
  expect(rows[0].created_at).toBeTruthy();
});

test("falla si la base de datos no confirma que se ha guardado", async () => {
  const db: LaunchDb = {
    prepare: () => ({
      bind: () => ({ run: async () => ({ success: false }) }),
      first: async () => null,
    }),
  };
  await expect(addToLaunchList(db, "ana@example.com")).rejects.toThrow();
});

test("el contador enseña los correos reales, y nada mientras son pocos", async () => {
  const { db } = memoryDb();
  expect(await launchCount(db)).toBeNull();
  for (let i = 1; i < LAUNCH_COUNT_FROM; i++)
    await addToLaunchList(db, `persona${i}@example.com`);
  expect(await launchCount(db)).toBeNull();
  await addToLaunchList(db, "otra@example.com");
  await addToLaunchList(db, "otra@example.com");
  expect(await launchCount(db)).toBe(LAUNCH_COUNT_FROM);
});

test("limpia el correo y rechaza los que no lo son", () => {
  expect(signupSchema.parse({ email: "  Ana@Example.com " }).email).toBe(
    "ana@example.com",
  );
  for (const email of ["", "ana", "ana@", "a b@example.com"])
    expect(signupSchema.safeParse({ email }).success).toBe(false);
});
