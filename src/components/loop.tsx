"use client";

import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";

const WIDE = "(min-width: 900px)";
const STILL = "(prefers-reduced-motion: reduce)";

// Un solo interruptor para todos los bucles: si alguien pausa uno, se paran todos
let paused = false;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
function togglePaused() {
  paused = !paused;
  listeners.forEach((listener) => listener());
}

/** Dice si alguien ha pausado las animaciones de la página */
export const useStopped = () => useSyncExternalStore(subscribe, () => paused, () => false);

type Props = {
  /** Fichero en public/3d, sin extensión: hay un .webp (imagen fija) y un .mp4 (bucle) */
  name: string;
  /** Otra versión para pantallas anchas */
  wide?: string;
  className?: string;
  alt: string;
  /** Imagen visible al abrir la página */
  priority?: boolean;
  toggle?: boolean;
  children?: ReactNode;
};

/** Escena 3D en bucle. Primero se ve la imagen fija; el vídeo se descarga al acercarse y solo se mueve en pantalla. */
export function Loop({ name, wide, className = "", alt, priority, toggle, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState("");
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const stopped = useStopped();

  useEffect(() => {
    if (!box.current || window.matchMedia(STILL).matches) return;
    const query = window.matchMedia(WIDE);
    let near = false;
    const choose = () => {
      if (!near) return;
      setReady(false);
      setSrc(`/3d/${wide && query.matches ? wide : name}.mp4`);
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
      load.disconnect();
      watch.disconnect();
      query.removeEventListener("change", choose);
    };
  }, [name, wide]);

  useEffect(() => {
    if (!video.current) return;
    // Con ahorro de batería el navegador puede negarse a reproducir: se queda la imagen fija
    if (visible && !stopped) video.current.play().catch(() => {});
    else video.current.pause();
  }, [src, visible, stopped]);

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
      {toggle && ready && (
        <button
          type="button"
          className="loop-toggle"
          onClick={togglePaused}
          aria-label={stopped ? "Reanudar animaciones" : "Pausar animaciones"}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d={stopped ? "M8 5v14l11-7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"} />
          </svg>
        </button>
      )}
    </div>
  );
}
