/**
 * Memoria del catálogo de la portada: dónde estabas (scroll), cuántas secciones
 * del feed ya habías desplegado y si mirabas en grilla o en lista. Sirve para
 * que, al entrar a un producto y volver con la flecha del navegador, aparezcas
 * en el mismo lugar y no arriba de todo.
 *
 * Vive en sessionStorage (se borra al cerrar la pestaña) y solo se restaura
 * cuando se llega al inicio con el botón "atrás"/"adelante"; si entrás al inicio
 * haciendo clic en el logo, empezás de cero como siempre.
 */

const KEY = "fitotecno-catalog-memory-v1";
const BACK_WINDOW_MS = 4000;

export interface CatalogMemory {
  /** Posición vertical de la página. */
  y: number;
  /** Secciones del feed por categorías que ya estaban desplegadas. */
  sections: number;
  view: "grid" | "list";
}

let backAt = 0;
if (typeof window !== "undefined") {
  // "popstate" salta con atrás/adelante del navegador (y con router.back()).
  window.addEventListener("popstate", () => {
    backAt = Date.now();
  });
}

/** ¿Acabamos de llegar a esta pantalla con el botón atrás/adelante? */
export function cameBackRecently(): boolean {
  return backAt > 0 && Date.now() - backAt < BACK_WINDOW_MS;
}

export function readMemory(): Partial<CatalogMemory> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Partial<CatalogMemory>) : {};
  } catch {
    return {};
  }
}

export function saveMemory(patch: Partial<CatalogMemory>): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...readMemory(), ...patch }));
  } catch {
    // Sin almacenamiento (modo privado, etc.): simplemente no se recuerda nada.
  }
}

/** Lo guardado, solo si estamos volviendo con atrás/adelante; si no, nada. */
export function memoryToRestore(): Partial<CatalogMemory> {
  return cameBackRecently() ? readMemory() : {};
}
