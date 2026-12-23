import "server-only";

/** Solo se aceptan peticiones JSON hechas desde la propia web. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Lee un JSON pequeño. Devuelve `undefined` si es demasiado grande o no es válido. */
export async function readSmallJson(request: Request, maxBytes = 4096): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return undefined;
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) return undefined;
  const body = await request.text();
  if (body.length > maxBytes) return undefined;
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

export function siteUrl(): string {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
