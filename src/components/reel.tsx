"use client";

import { useEffect, useRef, useState } from "react";
import { useStopped } from "@/components/loop";

/**
 * Reel en marcha y sin sonido mientras se ve. Al tocarlo se abre en grande y con sonido.
 * El que se mueve en la página es una copia ligera y muda: `<nombre>-mudo.mp4`.
 */
export function Reel({ name, src, poster }: { name: string; src: string; poster: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const loop = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const stopped = useStopped();

  useEffect(() => {
    if (!loop.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    watch.observe(loop.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    // Con ahorro de batería el navegador puede negarse a reproducir: se queda la imagen fija
    if (visible && !open && !stopped) loop.current?.play().catch(() => {});
    else loop.current?.pause();
  }, [visible, open, stopped]);

  return (
    <>
      <button
        type="button"
        className="reel"
        aria-label={`Ver el vídeo: ${name}`}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        <video
          ref={loop}
          className="media"
          src={src.replace(".mp4", "-mudo.mp4")}
          poster={poster}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
        />
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#1c0302" fillOpacity="0.72" />
          <path d="M6.5 10v4h2.6l3.4 2.8V7.2L9.1 10ZM14.6 9.4l3.6 5.2m0-5.2-3.6 5.2" fill="#f6eddd" stroke="#f6eddd" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        className="reel-dialog"
        aria-label={name}
        onClose={() => setOpen(false)}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
      >
        {open && <video controls autoPlay playsInline poster={poster} src={src} />}
        <button type="button" className="reel-close" onClick={() => dialog.current?.close()}>
          Cerrar
        </button>
      </dialog>
    </>
  );
}
