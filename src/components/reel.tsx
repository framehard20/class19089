"use client";

import { useRef, useState } from "react";

/** Miniatura que abre el vídeo en grande y con sonido. El vídeo no se descarga hasta que se toca. */
export function Reel({ name, src, poster }: { name: string; src: string; poster: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="media" src={poster} alt="" width="540" height="960" loading="lazy" />
        <svg viewBox="0 0 72 72" aria-hidden="true">
          <circle cx="36" cy="36" r="36" fill="#f6eddd" />
          <path d="M29 22 52 36 29 50Z" fill="#d9300f" />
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
