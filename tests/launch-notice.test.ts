import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { purgeLaunchList, sendLaunchNotices, type NoticeEnv } from "@/lib/launch-notice";

type Sent = { key: string; to: string[] };
let sqlite: DatabaseSync;
let sent: Sent[];
let env: NoticeEnv;
let answer: () => Response;

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  sqlite.exec(readFileSync("cloudflare/launch-list.sql", "utf8"));
  sent = [];
  answer = () => Response.json({ data: [] });
  env = {
    LAUNCH_DB: {
      prepare: (sql) => ({
        bind: (...values) => ({
          run: async () => sqlite.prepare(sql).run(...values),
          all: async <T>() => ({ results: sqlite.prepare(sql).all(...values) as T[] }),
        }),
      }),
    },
    SITE_URL: "https://yiltec.es",
    EMAIL_FROM: "Mario <hola@example.com>",
    RESEND_API_KEY: "clave",
    LAUNCH_NOTICES_PER_DAY: "2",
  };
  vi.stubGlobal("fetch", async (_: string, init: { headers: Record<string, string>; body: string }) => {
    const emails = JSON.parse(init.body) as { to: string }[];
    sent.push({ key: init.headers["Idempotency-Key"], to: emails.map(({ to }) => to) });
    return answer();
  });
});
afterEach(() => vi.unstubAllGlobals());

function join(...names: string[]) {
  names.forEach((name, i) =>
    sqlite
      .prepare("INSERT INTO launch_list (email, consent, created_at) VALUES (?, 'sí', datetime('now', ?))")
      .run(`${name}@example.com`, `-${names.length - i} hours`),
  );
}
const nextDay = () =>
  sqlite.exec(
    "UPDATE launch_list SET notice_at = datetime(notice_at, '-1 day'), notified_at = datetime(notified_at, '-1 day')",
  );

test("no envía nada apagado ni con la venta cerrada", async () => {
  join("ana");
  expect(await sendLaunchNotices({ ...env, LAUNCH_NOTICES_PER_DAY: "0" }, [])).toBe(0);
  expect(await sendLaunchNotices({ ...env, LAUNCH_NOTICES_PER_DAY: undefined }, [])).toBe(0);
  await expect(sendLaunchNotices(env, ["Primera clase subida"])).rejects.toThrow("Primera clase subida");
  expect(sent).toEqual([]);
});

test("avisa por orden de llegada, una vez a cada uno y sin pasar del tope diario", async () => {
  join("zoe", "ana", "leo");
  expect(await sendLaunchNotices(env, [])).toBe(2);
  expect(await sendLaunchNotices(env, [])).toBe(0);
  nextDay();
  expect(await sendLaunchNotices(env, [])).toBe(1);
  nextDay();
  expect(await sendLaunchNotices(env, [])).toBe(0);
  expect(sent.map(({ to }) => to)).toEqual([["ana@example.com", "zoe@example.com"], ["leo@example.com"]]);
});

test("si no se sabe si salió, repite el mismo envío con la misma clave", async () => {
  join("ana");
  answer = () => new Response(null, { status: 500 });
  await expect(sendLaunchNotices(env, [])).rejects.toThrow("500");
  join("nueva");
  answer = () => Response.json({ data: [] });
  expect(await sendLaunchNotices(env, [])).toBe(1);
  expect(sent[1]).toEqual(sent[0]);
});

test("pasado un día sin saber si salió, no lo repite", async () => {
  join("ana");
  answer = () => new Response(null, { status: 500 });
  await expect(sendLaunchNotices(env, [])).rejects.toThrow();
  nextDay();
  await expect(sendLaunchNotices(env, [])).rejects.toThrow("mirarlo en Resend");
  expect(sent).toHaveLength(1);
});

test("si Resend lo rechaza por el límite, quedan para la siguiente vez", async () => {
  join("ana");
  answer = () => new Response(null, { status: 429 });
  await expect(sendLaunchNotices(env, [])).rejects.toThrow("429");
  answer = () => Response.json({ data: [] });
  expect(await sendLaunchNotices(env, [])).toBe(1);
});

test("borra los correos un mes después de avisar, no los que esperan", async () => {
  join("avisada", "esperando", "antigua");
  sqlite.exec(`UPDATE launch_list SET notified_at = datetime('now', '-29 days', '-1 hour') WHERE email = 'avisada@example.com';
    UPDATE launch_list SET created_at = datetime('now', '-1 year') WHERE email = 'antigua@example.com'`);
  await purgeLaunchList(env.LAUNCH_DB);
  expect(sqlite.prepare("SELECT email FROM launch_list").all()).toEqual([{ email: "esperando@example.com" }]);
});
