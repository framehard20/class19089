/**
 * Se ejecuta tras compilar para Cloudflare. Saca las páginas estáticas a los archivos públicos: así se sirven gratis,
 * sin límite de visitas y sin gastar CPU. Cada una lleva una CSP con los hashes de sus scripts.
 * También parte los vídeos, que `cloudflare/video.mjs` vuelve a juntar al servirlos.
 */
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { partPath } from "../cloudflare/video.mjs";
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
  // En la portada ningún vídeo puede ponerse a pantalla completa. Cloudflare lo suma al Permissions-Policy general
  const noFullscreen = path === "/" ? "\n  Permissions-Policy: fullscreen=(), picture-in-picture=()" : "";
  rules.push(`${path}\n${csp}${noFullscreen}`);
  copy(page, page);
}
for (const file of files) copy(file, file.replace(/\.body$/, ""));

writeFileSync(join(assets, "_headers"), rules.join("\n\n") + "\n");
const partSize = 4 * 1024 * 1024;
const videos: Record<string, { size: number; partSize: number; etag: string }> = {};
for (const name of readdirSync("public/video").filter((file) => file.endsWith(".mp4"))) {
  const video = readFileSync(join("public/video", name));
  mkdirSync(dirname(join(assets, partPath(name, 0))), { recursive: true });
  for (let index = 0; index * partSize < video.length; index++) {
    writeFileSync(join(assets, partPath(name, index)), video.subarray(index * partSize, (index + 1) * partSize));
  }
  videos[name] = { size: video.length, partSize, etag: `"${createHash("sha256").update(video).digest("hex").slice(0, 32)}"` };
}
writeFileSync(".open-next/videos.json", JSON.stringify(videos));

console.log(`${pages.length} páginas y ${files.length} archivos listos para servirse gratis.`);

function copy(from: string, to: string) {
  mkdirSync(dirname(join(assets, to)), { recursive: true });
  copyFileSync(join(built, from), join(assets, to));
}

function lines(headers: Record<string, string>) {
  return Object.entries(headers).map(([key, value]) => `  ${key}: ${value}`).join("\n");
}
