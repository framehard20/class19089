import { NextResponse, type NextRequest } from "next/server";
import { siteUrl } from "@/lib/site-url";
import { contentSecurityPolicy } from "../security-headers";

/** `middleware` y no `proxy`: el adaptador de Cloudflare solo admite oficialmente el del entorno edge. */
export function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const isDev = process.env.NODE_ENV === "development";
  const csp =
    contentSecurityPolicy(
      `'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
      isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`,
    ) + (siteUrl().startsWith("https://") ? "; upgrade-insecure-requests" : "");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // La portada y los textos legales son estáticos: no llevan nonce, su CSP va por hash
  matcher: ["/((?!$|legal/|api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
