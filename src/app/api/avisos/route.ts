import { dataController } from "@/content/site";
import { isSameOrigin, readSmallJson } from "@/lib/http";
import { addToLaunchList, launchBindings, signupSchema } from "@/lib/launch-list";

const reply = (status: number) => new Response(null, { status });

/** Apunta un correo para el aviso del lanzamiento. Solo responde 204 si está guardado de verdad. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reply(403);
  const parsed = signupSchema.safeParse(await readSmallJson(request));
  if (!parsed.success) return reply(400);
  if (parsed.data.web) return reply(400);

  const { db, limit } = launchBindings();
  if (!db || !dataController()) return reply(503);
  const ip = request.headers.get("cf-connecting-ip") ?? "";
  if (limit && !(await limit.limit({ key: ip })).success) return reply(429);

  try {
    await addToLaunchList(db, parsed.data.email);
  } catch (error) {
    console.error("Lista del lanzamiento:", error instanceof Error ? error.message : "error");
    return reply(503);
  }
  return reply(204);
}
