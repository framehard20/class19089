import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/http";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: siteUrl() }];
}
