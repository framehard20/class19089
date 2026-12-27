"use client";

import { useEffect } from "react";

const FIELD = "input, textarea, select";

/**
 * Frena copiar el texto, el menú del botón derecho y arrastrar imágenes en la portada. En los campos todo sigue igual, y
 * los enlaces de texto conservan su menú. Va con `.no-copy`, que quita la selección. No impide las capturas.
 */
export function NoCopy() {
  useEffect(() => {
    const block = (event: Event) => {
      const target = event.target instanceof Element ? event.target : null;
      const allowed = event.type === "contextmenu" ? `${FIELD}, a` : FIELD;
      if (!target?.closest(allowed)) event.preventDefault();
    };
    const events = ["copy", "cut", "contextmenu", "dragstart"] as const;
    for (const name of events) document.addEventListener(name, block);
    return () => {
      for (const name of events) document.removeEventListener(name, block);
    };
  }, []);

  return null;
}
