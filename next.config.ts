import type { NextConfig } from "next";
import { securityHeaders } from "./security-headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // En Cloudflare hay que usar la versión de `postgres` para Workers
  serverExternalPackages: ["postgres"],
  async headers() {
    return [
      { source: "/:path*", headers: Object.entries(securityHeaders).map(([key, value]) => ({ key, value })) },
    ];
  },
};

export default nextConfig;
