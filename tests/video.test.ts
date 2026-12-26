import { describe, expect, it } from "vitest";
import { serveVideo } from "../cloudflare/video.mjs";

const bytes = new Uint8Array(1000).map((_, i) => i % 251);
const file = { size: 1000, etag: "abc", httpEtag: '"abc"' };
const bucket = {
  head: async (key: string) => (key === "a.mp4" ? file : null),
  get: async (_key: string, { range }: { range: { offset: number; length: number } }) => ({
    ...file,
    body: bytes.slice(range.offset, range.offset + range.length),
  }),
};
const ask = (headers: Record<string, string> = {}, key = "a.mp4", method = "GET") =>
  serveVideo(new Request("https://x/video/a.mp4", { headers, method }), bucket, key);

describe("vídeos desde R2", () => {
  it("sirve el vídeo entero si no se pide un trozo", async () => {
    const response = await ask();
    expect(response.status).toBe(200);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });

  it.each([
    ["bytes=0-1", 0, 1],
    ["bytes=990-", 990, 999],
    ["bytes=-10", 990, 999],
    ["bytes=900-5000", 900, 999],
  ])("sirve el trozo %s, como lo pide Safari", async (range, from, to) => {
    const response = await ask({ range });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe(`bytes ${from}-${to}/1000`);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes.slice(from, to + 1));
  });

  it("rechaza lo que no existe", async () => {
    expect((await ask({ range: "bytes=1000-" })).status).toBe(416);
    expect((await ask({ range: "bytes=-0" })).status).toBe(416);
    expect((await ask({}, "b.mp4")).status).toBe(404);
    expect((await ask({}, "a.mp4", "POST")).status).toBe(405);
  });

  it("no mezcla trozos de dos versiones del vídeo", async () => {
    expect((await ask({ range: "bytes=0-1", "if-range": '"vieja"' })).status).toBe(200);
    expect((await ask({ "if-none-match": '"abc"' })).status).toBe(304);
  });
});
