/** Dirección pública. En Vercel se deduce sola mientras no haya dominio propio en SITE_URL. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const vercelHost = env.VERCEL_ENV === "production" ? env.VERCEL_PROJECT_PRODUCTION_URL : env.VERCEL_URL;
  const url = env.SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");
  return url.replace(/\/$/, "");
}
