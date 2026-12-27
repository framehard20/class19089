import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { recordEvent, type EventType } from "@/lib/funnel";
import { linkStats, signupRate } from "@/lib/link-stats";
import { isOwner } from "@/lib/owner";

let db: ReturnType<typeof drizzle<typeof schema>>;

beforeEach(async () => {
  db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
});

async function visit(link: string | undefined, ...types: EventType[]) {
  const visitId = randomUUID();
  for (const type of types) await recordEvent(db, type, { visitId, utmContent: link });
}

it("cuenta visitas, apuntados y ventas de cada enlace, primero el que más correos trae", async () => {
  await visit("bio", "visit", "video_25");
  await visit("bio", "visit");
  await visit("urus", "visit", "launch_signup", "payment_completed");
  await visit(undefined, "visit");
  await visit("prueba", "launch_signup");
  expect(await linkStats(db)).toEqual([
    { link: "urus", visits: 1, signups: 1, sales: 1 },
    { link: "bio", visits: 2, signups: 0, sales: 0 },
    { link: null, visits: 1, signups: 0, sales: 0 },
  ]);
});

it("respeta el periodo", async () => {
  await visit("bio", "visit");
  expect(await linkStats(db, new Date(Date.now() - 60_000))).toHaveLength(1);
  expect(await linkStats(db, new Date(Date.now() + 60_000))).toEqual([]);
});

it("calcula el porcentaje sin dividir entre cero", () => {
  expect(signupRate({ visits: 3, signups: 1 })).toBe(33.3);
  expect(signupRate({ visits: 0, signups: 0 })).toBe(0);
});

it("solo reconoce al dueño, y a nadie si falta configurarlo", () => {
  expect(isOwner("a", "a")).toBe(true);
  expect(isOwner("b", "a")).toBe(false);
  expect(isOwner("", "")).toBe(false);
  expect(isOwner("a", undefined)).toBe(false);
});
