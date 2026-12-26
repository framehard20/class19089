"use client";

import { useRef, useState } from "react";
import { track } from "@/lib/client-funnel";

const MARKS = [25, 50, 75, 100] as const;

type Props = {
  src: string;
  /** La misma imagen en AV1: pesa menos. La usa el navegador que sepa leerla */
  av1?: string;
  poster: string;
  captions?: string;
};

export function IntroVideo({ src, av1, poster, captions }: Props) {
  const reached = useRef(0);
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  function reach(percent: number) {
    for (const mark of MARKS) {
      if (mark > reached.current && percent >= mark) {
        reached.current = mark;
        track(`video_${mark}`);
      }
    }
  }

  return (
    <div className="intro-player">
      <video
        ref={video}
        className="media"
        controls={started}
        tabIndex={-1}
        playsInline
        preload="none"
        poster={poster}
        aria-label="Vídeo de presentación de Mario"
        onPlay={() => setStarted(true)}
        onTimeUpdate={({ currentTarget: v }) => {
          // El 100 % lo marca `onEnded`: el último timeupdate no siempre llega al final
          if (v.duration) reach(Math.min(99, (v.currentTime / v.duration) * 100));
        }}
        onEnded={() => reach(100)}
      >
        {av1 && <source src={av1} type='video/mp4; codecs="av01.0.08M.08, mp4a.40.2"' />}
        <source src={src} type="video/mp4" />
        {captions && <track kind="captions" src={captions} srcLang="es" label="Español" default />}
      </video>
      {!started && (
        <button
          type="button"
          className="intro-play"
          aria-label="Reproducir el vídeo de presentación"
          onClick={() => {
            setStarted(true);
            video.current?.play().catch(() => {});
            video.current?.focus();
          }}
        >
          <svg viewBox="0 0 72 72" aria-hidden="true">
            <circle cx="36" cy="36" r="36" fill="#f6eddd" />
            <path d="M29 22 52 36 29 50Z" fill="#d9300f" />
          </svg>
        </button>
      )}
    </div>
  );
}
