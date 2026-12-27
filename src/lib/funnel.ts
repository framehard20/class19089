import { z } from "zod";
import type { Db } from "@/db";
import { funnelEvents } from "@/db/schema";

const tag = z.string().trim().min(1).max(100).optional();

export const attributionSchema = z.object({
  visitId: z.uuid(),
  utmSource: tag,
  utmMedium: tag,
  utmCampaign: tag,
  utmContent: tag,
  referrerHost: tag,
});
export type Attribution = z.infer<typeof attributionSchema>;

/** Eventos que puede enviar el navegador. Los de checkout y pago los escribe solo el servidor. */
export const clientEventSchema = attributionSchema.extend({
  type: z.enum(["visit", "video_25", "video_50", "video_75", "video_100", "buy_click", "launch_signup"]),
});
export type ClientEventType = z.infer<typeof clientEventSchema>["type"];
export type EventType = ClientEventType | "checkout_started" | "payment_completed";

/** Cada evento cuenta una vez por visita. */
export async function recordEvent(db: Pick<Db, "insert">, type: EventType, attribution: Attribution) {
  await db
    .insert(funnelEvents)
    .values({ ...attribution, type })
    .onConflictDoNothing();
}
