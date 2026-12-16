"use client";

import * as React from "react";

import { memoryToRestore, saveMemory } from "@/lib/catalog-memory";

/**
 * Guarda dónde estás en el catálogo y, al volver con la flecha "atrás" del
 * navegador, te devuelve a ese mismo lugar. El catálogo se carga y se despliega
 * por partes, así que no alcanza con la restauración automática del navegador:
 * se espera a que la página tenga de nuevo el alto necesario y recién ahí se baja.
 * No muestra nada en pantalla.
 */
export function CatalogScrollMemory() {
  React.useEffect(() => {
    let leaving = false;
    let frame = 0;
    let restoreFrame = 0;

    // 1) Volver al lugar donde estabas.
    const { y } = memoryToRestore();
    if (typeof y === "number" && y > 0) {
      const startedAt = performance.now();
      const tick = () => {
        const maxY = document.documentElement.scrollHeight - window.innerHeight;
        // Cuando la página ya es lo bastante alta (o se acabó el tiempo), bajar.
        if (maxY >= y - 2 || performance.now() - startedAt > 3500) {
          window.scrollTo({ top: Math.min(y, Math.max(maxY, 0)), behavior: "instant" });
          return;
        }
        restoreFrame = requestAnimationFrame(tick);
      };
      tick();
    }

    // 2) Ir guardando la posición mientras navegás.
    const onScroll = () => {
      if (leaving || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        saveMemory({ y: window.scrollY });
      });
    };
    // Al tocar un producto se guarda la posición justo antes de salir, porque al
    // abrir la otra página el navegador sube arriba y eso no debe pisar el dato.
    const onLeave = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (link) {
        saveMemory({ y: window.scrollY });
        leaving = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onLeave, true);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onLeave, true);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(restoreFrame);
    };
  }, []);

  return null;
}
