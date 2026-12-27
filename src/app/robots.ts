import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/http";

/** Rastreadores que recogen contenido para entrenar IA. Es disuasorio: el bloqueo real va en Cloudflare. */
const aiCrawlers = ["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "Applebot-Extended", "Bytespider", "meta-externalagent"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/gracias", "/clases", "/cuenta", "/panel", "/entrar", "/registro", "/recuperar", "/verificar"] },
      { userAgent: aiCrawlers, disallow: "/" },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
