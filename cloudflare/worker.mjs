// Entrada de la web en Cloudflare. Los vídeos van aparte: en los archivos estáticos no caben enteros (25 MB como
// máximo) ni se pueden pedir por trozos, y sin eso Safari no los reproduce.
import app from "../.open-next/worker.js";
import videos from "../.open-next/videos.json";
import { purgeLaunchList, sendLaunchNotices } from "../src/lib/launch-notice.ts";
import { serveVideo } from "./video.mjs";

const worker = {
  fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const name = /^\/video\/([\w-]+\.mp4)$/.exec(pathname)?.[1];
    if (name && Object.hasOwn(videos, name)) return serveVideo(request, env.ASSETS, { name, ...videos[name] });
    return app.fetch(request, env, ctx);
  },

  /** Cada hora, según `triggers` en wrangler.jsonc */
  async scheduled(_event, env) {
    await purgeLaunchList(env.LAUNCH_DB);
    const sent = await sendLaunchNotices(env);
    if (sent > 0) console.info(`Aviso del lanzamiento enviado a ${sent} personas`);
  },
};

export default worker;
