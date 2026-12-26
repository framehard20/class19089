"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { videoSource } from "@/lib/video-source";

const WIDE = "(min-width: 900px)";
const STILL = "(prefers-reduced-motion: reduce)";

type Props = {
  /** Fichero en public/3d, sin extensión: hay un .webp (imagen fija) y un .mp4 (bucle) */
  name: string;
  /** Otra versión para pantallas anchas */
  wide?: string;
  className?: string;
  alt: string;
  /** Imagen visible al abrir la página */
  priority?: boolean;
  children?: ReactNode;
};

/** Escena 3D en bucle. Primero se ve la imagen fija; el vídeo se descarga al acercarse y solo se mueve en pantalla. */
export function Loop({ name, wide, className = "", alt, priority, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState("");
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!box.current || window.matchMedia(STILL).matches) return;
    const query = window.matchMedia(WIDE);
    let near = false;
    let wanted = "";
    const choose = () => {
      if (!near) return;
      const file = `/3d/${wide && query.matches ? wide : name}.mp4`;
      wanted = file;
      setReady(false);
      // Si no se puede descargar, se queda la imagen fija
      videoSource(file).then((url) => wanted === file && setSrc(url), () => {});
    };
    const load = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near = true;
        choose();
        load.disconnect();
      },
      { rootMargin: "300px" },
    );
    const watch = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    load.observe(box.current);
    watch.observe(box.current);
    if (wide) query.addEventListener("change", choose);
    return () => {
      wanted = "";
      load.disconnect();
      watch.disconnect();
      query.removeEventListener("change", choose);
    };
  }, [name, wide]);

  useEffect(() => {
    if (!video.current) return;
    // Con ahorro de batería el navegador puede negarse a reproducir: se queda la imagen fija
    if (visible) video.current.play().catch(() => {});
    else video.current.pause();
  }, [src, visible]);

  return (
    <div ref={box} className={`loop ${className}`}>
      <picture>
        {wide && <source media={WIDE} srcSet={`/3d/${wide}.webp`} />}
        <img src={`/3d/${name}.webp`} alt={alt} {...(priority ? { fetchPriority: "high" } : { loading: "lazy" })} />
      </picture>
      {src && (
        <video
          key={src}
          ref={video}
          className={ready ? "on" : undefined}
          src={src}
          muted
          loop
          playsInline
          aria-hidden="true"
          onPlaying={() => setReady(true)}
        />
      )}
      {children}
    </div>
  );
}
