"use client";

import { useRef } from "react";
import { track } from "@/lib/client-funnel";

const MARKS = [25, 50, 75, 100] as const;

export function IntroVideo({ src, poster, captions }: { src: string; poster: string; captions: string }) {
  const reached = useRef(0);

  function reach(percent: number) {
    for (const mark of MARKS) {
      if (mark > reached.current && percent >= mark) {
        reached.current = mark;
        track(`video_${mark}`);
      }
    }
  }

  return (
    <video
      className="media"
      controls
      playsInline
      preload="none"
      poster={poster}
      aria-label="Vídeo de presentación de Mario"
      onTimeUpdate={({ currentTarget: v }) => {
        // El 100 % lo marca `onEnded`: el último timeupdate no siempre llega al final
        if (v.duration) reach(Math.min(99, (v.currentTime / v.duration) * 100));
      }}
      onEnded={() => reach(100)}
    >
      <source src={src} type="video/mp4" />
      <track kind="captions" src={captions} srcLang="es" label="Español" default />
    </video>
  );
}
