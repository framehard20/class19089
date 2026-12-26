// Entrada de la web en Cloudflare. Los vídeos de más de 25 MB no caben como archivos estáticos: salen de R2.
import app from "../.open-next/worker.js";
import { serveVideo } from "./video.mjs";

const worker = {
  fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (/^\/video\/[\w-]+\.mp4$/.test(pathname)) return serveVideo(request, env.VIDEOS, pathname.slice("/video/".length));
    return app.fetch(request, env, ctx);
  },
};

export default worker;
