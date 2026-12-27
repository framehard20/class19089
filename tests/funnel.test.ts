import { afterEach, expect, test, vi } from "vitest";
import { clientEventSchema } from "@/lib/funnel";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function attributionFor(search: string) {
  vi.stubGlobal("window", { location: { search, hostname: "yiltec.es" } });
  vi.stubGlobal("document", { referrer: "" });
  const { getAttribution } = await import("@/lib/client-funnel");
  return getAttribution();
}

test("el enlace corto ?v= dice de qué vídeo viene la visita", async () => {
  expect((await attributionFor("?v=urus")).utmContent).toBe("urus");
});

test("utm_content manda sobre ?v=", async () => {
  expect((await attributionFor("?v=urus&utm_content=bio")).utmContent).toBe("bio");
});

test("apuntarse se cuenta sin guardar el correo", async () => {
  const event = { type: "launch_signup", ...(await attributionFor("?v=urus")), email: "ana@example.com" };
  const parsed = clientEventSchema.parse(event);
  expect(parsed).toMatchObject({ type: "launch_signup", utmContent: "urus" });
  expect(parsed).not.toHaveProperty("email");
});
