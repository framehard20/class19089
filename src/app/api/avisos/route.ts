import { dataController } from "@/content/site";
import { isSameOrigin, readSmallJson } from "@/lib/http";
import {
  addToLaunchList,
  launchBindings,
  launchCount,
  signupSchema,
} from "@/lib/launch-list";

const reply = (status: number) => new Response(null, { status });

/** Cuánta gente se ha apuntado, para el contador público. Nunca devuelve correos. */
export async function GET() {
  const { db } = launchBindings();
  if (!db || !dataController()) return reply(503);
  try {
    return Response.json(
      { count: await launchCount(db) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      "Contador del lanzamiento:",
      error instanceof Error ? error.message : "error",
    );
    return reply(503);
  }
}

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
    console.error(
      "Lista del lanzamiento:",
      error instanceof Error ? error.message : "error",
    );
    return reply(503);
  }
  return reply(204);
}
