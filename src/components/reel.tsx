"use client";

import { useEffect, useRef } from "react";

/** Reel de ejemplo: se reproduce solo, en bucle y sin sonido mientras se ve. No se puede abrir ni oír. */
export function Reel({ name, src, poster }: { name: string; src: string; poster: string }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!video.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(([{ isIntersecting, target }]) => {
      const reel = target as HTMLVideoElement;
      // Con ahorro de batería el navegador puede negarse a reproducir: se queda la imagen fija
      if (isIntersecting) reel.play().catch(() => {});
      else reel.pause();
    });
    watch.observe(video.current);
    return () => watch.disconnect();
  }, []);

  return (
    <video
      ref={video}
      className="media"
      src={src}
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
