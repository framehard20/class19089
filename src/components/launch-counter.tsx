"use client";

import { useEffect, useState } from "react";

const format = new Intl.NumberFormat("es-ES", { useGrouping: "always" });

/** Punto con onda y número real de correos guardados. Mientras son pocos, invita a ser de los primeros. */
export function LaunchCounter({ joined = false }: { joined?: boolean }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const request = new AbortController();
    fetch("/api/avisos", { signal: request.signal })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<{ count: number | null }>)
          : null,
      )
      .then((data) => setCount(data?.count ?? null))
      .catch(() => {});
    return () => request.abort();
  }, []);

  return (
    <p className="launch-count">
      <span className="live-dot" aria-hidden="true" />
      {count === null ? (
        joined ? (
          "Eres de los primeros en apuntarte"
        ) : (
          "Sé de los primeros en apuntarte"
        )
      ) : (
        <span>
          <strong>{format.format(count)}</strong> personas ya apuntadas
        </span>
      )}
    </p>
  );
}
