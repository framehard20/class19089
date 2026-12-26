/**
 * Se ejecuta tras compilar para Cloudflare. Saca las páginas estáticas a los archivos públicos: así se sirven gratis,
 * sin límite de visitas y sin gastar CPU. Cada una lleva una CSP con los hashes de sus scripts.
 */
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { contentSecurityPolicy, securityHeaders } from "../security-headers.ts";

const built = ".next/server/app";
const assets = ".open-next/assets";

const pages = ["index.html", ...readdirSync(join(built, "legal")).filter((f) => f.endsWith(".html")).map((f) => `legal/${f}`)];
const files = readdirSync(built).filter((f) => f.endsWith(".body"));

const rules = [`/*\n${lines(securityHeaders)}`, "/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable"];
for (const page of pages) {
  const html = readFileSync(join(built, page), "utf8");
  if (/<style|<[^>]+ style="|<[^>]+ on[a-z]+="/.test(html)) throw new Error(`${page} tiene estilos o eventos en línea: la CSP los bloquearía`);
  const hashes = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
  );
  const path = `/${page.replace(/(index)?\.html$/, "")}`;
  const csp = `  Content-Security-Policy: ${contentSecurityPolicy([...new Set(hashes)].join(" "))}`;
  if (csp.length > 2000) throw new Error(`La CSP de ${page} pasa del límite de 2.000 caracteres de Cloudflare`);
  rules.push(`${path}\n${csp}`);
  copy(page, page);
}
for (const file of files) copy(file, file.replace(/\.body$/, ""));

writeFileSync(join(assets, "_headers"), rules.join("\n\n") + "\n");
console.log(`${pages.length} páginas y ${files.length} archivos listos para servirse gratis.`);

function copy(from: string, to: string) {
  mkdirSync(dirname(join(assets, to)), { recursive: true });
  copyFileSync(join(built, from), join(assets, to));
}

function lines(headers: Record<string, string>) {
  return Object.entries(headers).map(([key, value]) => `  ${key}: ${value}`).join("\n");
}
