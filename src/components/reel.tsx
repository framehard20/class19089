"use client";

import { useEffect, useRef } from "react";
import { videoSource } from "@/lib/video-source";

/** Reel de ejemplo: se reproduce solo, en bucle y sin sonido mientras se ve. No se puede abrir ni oír. */
export function Reel({ name, src, poster }: { name: string; src: string; poster: string }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const reel = video.current;
    if (!reel || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const watch = new IntersectionObserver(async ([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) return reel.pause();
      try {
        if (!reel.src) {
          const url = await videoSource(src);
          reel.src ||= url;
        }
        if (visible) await reel.play();
      } catch {
        // Sin conexión o con ahorro de batería: se queda la imagen fija
      }
    });
    watch.observe(reel);
    return () => watch.disconnect();
  }, [src]);

  return (
    <video
      ref={video}
      className="media"
      poster={poster}
      muted
      loop
      playsInline
      disablePictureInPicture
      disableRemotePlayback
      preload="none"
      aria-label={name}
    />
  );
}
