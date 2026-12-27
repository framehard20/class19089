import { userAgentFromString } from "next/server";

export function deviceName(userAgent: string | null): string {
  const { browser, os } = userAgentFromString(userAgent ?? undefined);
  return [browser.name, os.name].filter(Boolean).join(" en ") || "Dispositivo desconocido";
}
