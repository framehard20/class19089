import { describe, expect, it } from "vitest";
import { partPath, serveVideo } from "../cloudflare/video.mjs";

const bytes = new Uint8Array(1000).map((_, i) => i % 251);
const file = { name: "a.mp4", size: 1000, partSize: 300, etag: '"abc"' };
const assets = {
  fetch: async (request: Request) => {
    const index = [0, 1, 2, 3].find((i) => new URL(request.url).pathname === partPath("a.mp4", i));
    if (index === undefined) return new Response(null, { status: 404 });
    return new Response(bytes.slice(index * 300, (index + 1) * 300));
  },
};
const ask = (headers: Record<string, string> = {}, method = "GET", video = file) =>
  serveVideo(new Request("https://x/video/a.mp4", { headers, method }), assets, video);

describe("vídeos en partes", () => {
  it("sirve el vídeo entero si no se pide un trozo", async () => {
    const response = ask();
    expect(response.status).toBe(200);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
  });

  it.each([
    ["bytes=0-1", 0, 1],
    ["bytes=250-350", 250, 350],
    ["bytes=300-599", 300, 599],
    ["bytes=299-900", 299, 900],
    ["bytes=990-", 990, 999],
    ["bytes=-10", 990, 999],
    ["bytes=900-5000", 900, 999],
  ])("sirve el trozo %s, como lo pide Safari", async (range, from, to) => {
    const response = ask({ range });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe(`bytes ${from}-${to}/1000`);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes.slice(from, to + 1));
  });

  it("rechaza lo que no existe", () => {
    expect(ask({ range: "bytes=1000-" }).status).toBe(416);
    expect(ask({ range: "bytes=-0" }).status).toBe(416);
    expect(ask({}, "POST").status).toBe(405);
  });

  it("corta la descarga si falta una parte, en vez de dar un vídeo roto por bueno", async () => {
    await expect(ask({}, "GET", { ...file, size: 1300 }).arrayBuffer()).rejects.toThrow();
  });

  it("no mezcla trozos de dos versiones del vídeo", () => {
    expect(ask({ range: "bytes=0-1", "if-range": '"vieja"' }).status).toBe(200);
    expect(ask({ "if-none-match": '"abc"' }).status).toBe(304);
  });
});
