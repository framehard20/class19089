"use client";

import { useEffect, useRef, useState } from "react";

const WIDE = "(min-width: 900px)";
const STILL = "(prefers-reduced-motion: reduce)";

/** Bucle 3D de la portada. La imagen fija se ve primero y el vídeo solo se descarga si se va a reproducir. */
export function HeroLoop() {
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState("");
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (window.matchMedia(STILL).matches) return;
    const wide = window.matchMedia(WIDE);
    const choose = () => {
      setReady(false);
      setSrc(wide.matches ? "/3d/portada-ancha.mp4" : "/3d/portada-movil.mp4");
    };
    choose();
    wide.addEventListener("change", choose);
    return () => wide.removeEventListener("change", choose);
  }, []);

  function toggle() {
    if (!video.current) return;
    if (video.current.paused) void video.current.play();
    else video.current.pause();
  }

  return (
    <div className="hero-media">
      <picture>
        <source media={WIDE} srcSet="/3d/portada-ancha.webp" />
        <img
          src="/3d/portada-movil.webp"
          alt="Yiltec, un robot con sudadera y capucha, sale de un móvil gigante y saluda"
          fetchPriority="high"
        />
      </picture>
      {src && (
        <video
          key={src}
          ref={video}
          className={ready ? "on" : undefined}
          src={src}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          onPlaying={() => setReady(true)}
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
        />
      )}
      {ready && (
        <button type="button" className="loop-toggle" onClick={toggle} aria-label={paused ? "Reanudar animación" : "Pausar animación"}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d={paused ? "M8 5v14l11-7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"} />
          </svg>
        </button>
      )}
    </div>
  );
}
