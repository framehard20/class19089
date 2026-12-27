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

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** Vídeo de presentación con mandos propios: los del navegador llevan un botón de pantalla completa que no se quiere. */
export function IntroVideo({ src, av1, poster, captions }: Props) {
  const reached = useRef(0);
  const video = useRef<HTMLVideoElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  function reach(percent: number) {
    for (const mark of MARKS) {
      if (mark > reached.current && percent >= mark) {
        reached.current = mark;
        track(`video_${mark}`);
      }
    }
  }

  function playOrPause() {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  return (
    <div className="intro-player">
      <div className="intro-screen">
        <video
          ref={video}
          className="media"
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload="none"
          poster={poster}
          aria-label="Vídeo de presentación de Mario"
          onPlay={() => {
            setStarted(true);
            setPlaying(true);
          }}
          onPause={() => setPlaying(false)}
          onVolumeChange={({ currentTarget: v }) => setMuted(v.muted)}
          onDurationChange={({ currentTarget: v }) => setDuration(Number.isFinite(v.duration) ? v.duration : 0)}
          onTimeUpdate={({ currentTarget: v }) => {
            setTime(v.currentTime);
            // El 100 % lo marca `onEnded`: el último timeupdate no siempre llega al final
            if (v.duration) reach(Math.min(99, (v.currentTime / v.duration) * 100));
          }}
          onEnded={() => reach(100)}
        >
          {av1 && <source src={av1} type='video/mp4; codecs="av01.0.08M.08, mp4a.40.2"' />}
          <source src={src} type="video/mp4" />
          {captions && <track kind="captions" src={captions} srcLang="es" label="Español" default />}
        </video>
        {started ? (
          // Atajo para ratón y dedo. Con teclado y lector de pantalla está el botón de abajo
          <div className="intro-play" aria-hidden="true" onClick={playOrPause}>
            {!playing && <PlayIcon />}
          </div>
        ) : (
          <button
            type="button"
            className="intro-play"
            aria-label="Reproducir el vídeo de presentación"
            onClick={() => {
              setStarted(true);
              playOrPause();
              requestAnimationFrame(() => toggle.current?.focus({ preventScroll: true }));
            }}
          >
            <PlayIcon />
          </button>
        )}
      </div>
      {started && (
        <div className="intro-controls" role="group" aria-label="Mandos del vídeo">
          <button ref={toggle} type="button" aria-label={playing ? "Pausar" : "Reproducir"} onClick={playOrPause}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4 20 12 7 20Z"} fill="currentColor" />
            </svg>
          </button>
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={Math.min(time, duration || 1)}
            aria-label="Momento del vídeo"
            aria-valuetext={`${clock(time)} de ${clock(duration)}`}
            onChange={({ currentTarget }) => {
              if (!video.current) return;
              video.current.currentTime = currentTarget.valueAsNumber;
              setTime(currentTarget.valueAsNumber);
            }}
          />
          <span className="intro-time" aria-hidden="true">
            {clock(time)} / {clock(duration)}
          </span>
          <button
            type="button"
            aria-label={muted ? "Activar el sonido" : "Quitar el sonido"}
            onClick={() => {
              if (video.current) video.current.muted = !video.current.muted;
            }}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" strokeLinejoin="round" />
              <path d={muted ? "m16 9.5 5 5m0-5-5 5" : "M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"} />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 72 72" aria-hidden="true">
      <circle cx="36" cy="36" r="36" fill="#f6eddd" />
      <path d="M29 22 52 36 29 50Z" fill="#d9300f" />
    </svg>
  );
}
