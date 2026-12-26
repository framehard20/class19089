/** Sirve un vídeo de R2 por trozos: sin esto, Safari no lo reproduce y no se puede avanzar. */
export async function serveVideo(request, bucket, key) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const file = await bucket.head(key);
  if (!file) return new Response(null, { status: 404 });

  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
    "X-Content-Type-Options": "nosniff",
    ETag: file.httpEtag,
  });
  if (request.headers.get("if-none-match") === file.httpEtag) return new Response(null, { status: 304, headers });

  const range = parseRange(request, file);
  if (range === "invalid") {
    headers.set("Content-Range", `bytes */${file.size}`);
    return new Response(null, { status: 416, headers });
  }
  const { offset, length } = range ?? { offset: 0, length: file.size };
  headers.set("Content-Length", String(length));
  if (range) headers.set("Content-Range", `bytes ${offset}-${offset + length - 1}/${file.size}`);

  if (request.method === "HEAD") return new Response(null, { status: range ? 206 : 200, headers });
  const object = await bucket.get(key, { range: { offset, length }, onlyIf: { etagMatches: file.etag } });
  if (!object || !("body" in object)) return new Response(null, { status: 503 });
  return new Response(object.body, { status: range ? 206 : 200, headers });
}

/** `undefined` si se pide entero; `"invalid"` si el trozo no existe. */
export function parseRange(request, file) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!match || (!match[1] && !match[2])) return undefined;
  const ifRange = request.headers.get("if-range");
  if (ifRange && ifRange !== file.httpEtag) return undefined;

  const offset = match[1] ? Number(match[1]) : Math.max(0, file.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), file.size - 1) : file.size - 1;
  if (offset >= file.size || end < offset) return "invalid";
  return { offset, length: end - offset + 1 };
}
