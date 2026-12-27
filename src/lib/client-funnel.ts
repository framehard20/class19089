import type { Attribution, ClientEventType } from "./funnel";

let attribution: Attribution | undefined;

/** Vive solo en memoria: ni cookies ni almacenamiento en el navegador. */
export function getAttribution(): Attribution {
  if (!attribution) {
    const params = new URLSearchParams(window.location.search);
    const utm = (name: string) => params.get(name)?.trim().slice(0, 100) || undefined;
    attribution = {
      visitId: crypto.randomUUID(),
      utmSource: utm("utm_source"),
      utmMedium: utm("utm_medium"),
      utmCampaign: utm("utm_campaign"),
      // `?v=` es la forma corta, para enlaces que se ven en un mensaje
      utmContent: (utm("utm_content") ?? utm("v"))?.toLowerCase(),
      referrerHost: externalReferrer(),
    };
  }
  return attribution;
}

function externalReferrer(): string | undefined {
  if (!document.referrer) return undefined;
  const { hostname } = new URL(document.referrer);
  return hostname && hostname !== window.location.hostname ? hostname.slice(0, 100) : undefined;
}

export function track(type: ClientEventType) {
  const body = new Blob([JSON.stringify({ type, ...getAttribution() })], { type: "application/json" });
  navigator.sendBeacon("/api/events", body);
}
