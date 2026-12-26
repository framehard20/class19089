/** Donde `scripts/cloudflare-assets.mts` deja cada parte de un vídeo. */
export const partPath = (name, index) => `/video/partes/${name}.${index}`;

/** Sirve un vídeo guardado en partes, entero o solo el trozo que pida el navegador. */
export function serveVideo(request, assets, file) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
    "X-Content-Type-Options": "nosniff",
    ETag: file.etag,
  });
  if (request.headers.get("if-none-match") === file.etag) return new Response(null, { status: 304, headers });

  const range = parseRange(request, file);
  if (range === "invalid") {
    headers.set("Content-Range", `bytes */${file.size}`);
    return new Response(null, { status: 416, headers });
  }
  const { start, end } = range ?? { start: 0, end: file.size - 1 };
  const length = end - start + 1;
  headers.set("Content-Length", String(length));
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${file.size}`);

  const body = request.method === "HEAD" ? null : readParts(assets, file, start, end);
  return new Response(body, { status: range ? 206 : 200, headers });
}

/** `undefined` si se pide entero; `"invalid"` si el trozo no existe. */
function parseRange(request, file) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!match || (!match[1] && !match[2])) return undefined;
  const ifRange = request.headers.get("if-range");
  if (ifRange && ifRange !== file.etag) return undefined;

  const start = match[1] ? Number(match[1]) : Math.max(0, file.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), file.size - 1) : file.size - 1;
  return start >= file.size || end < start ? "invalid" : { start, end };
}

function readParts(assets, file, start, end) {
  // En Cloudflare, así la respuesta lleva Content-Length; en las pruebas no existe
  const { readable, writable } = globalThis.FixedLengthStream ? new FixedLengthStream(end - start + 1) : new TransformStream();
  // Si el visitante cierra la página a medias, la copia se corta y no hay nada que hacer
  copyParts(assets, file, start, end, writable).catch(() => {});
  return readable;
}

async function copyParts(assets, { name, partSize }, start, end, writable) {
  try {
    for (let index = Math.floor(start / partSize); index * partSize <= end; index++) {
      const part = await assets.fetch(new Request(`https://assets.local${partPath(name, index)}`));
      if (!part.ok) throw new Error(`Falta la parte ${index} de ${name}`);
      const from = Math.max(0, start - index * partSize);
      const to = Math.min(partSize, end + 1 - index * partSize);
      const whole = from === 0 && to === partSize;
      // Las partes enteras las copia Cloudflare sin gastar CPU
      await (whole ? part.body : part.body.pipeThrough(slice(from, to))).pipeTo(writable, { preventClose: true });
    }
    await writable.close();
  } catch (error) {
    await writable.abort(error);
    throw error;
  }
}

function slice(from, to) {
  let position = 0;
  return new TransformStream({
    transform(chunk, controller) {
      const piece = chunk.subarray(Math.max(0, from - position), Math.max(0, to - position));
      position += chunk.length;
      if (piece.length > 0) controller.enqueue(piece);
      if (position >= to) controller.terminate();
    },
  });
}
