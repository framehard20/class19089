import { userAgent } from "next/server";
import { databaseUrl, getDb } from "@/db";
import { clientEventSchema, recordEvent } from "@/lib/funnel";
import { isSameOrigin, readSmallJson } from "@/lib/http";
import { isOwner } from "@/lib/owner";
import { getSession } from "@/lib/session";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const parsed = clientEventSchema.safeParse(await readSmallJson(request));
  if (!parsed.success) return new Response(null, { status: 400 });

  if (userAgent(request).isBot || !databaseUrl()) return new Response(null, { status: 204 });

  // Las visitas del dueño falsearían su propio panel
  const session = await getSession();
  if (session && isOwner(session.userId)) return new Response(null, { status: 204 });

  const { type, ...attribution } = parsed.data;
  await recordEvent(getDb(), type, attribution);
  return new Response(null, { status: 204 });
}
