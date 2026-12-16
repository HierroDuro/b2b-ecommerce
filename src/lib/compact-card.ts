/**
 * Medidas compartidas de las casillas compactas de producto. Viven en un archivo
 * común (sin "use client") para poder usarlas tanto desde componentes del
 * navegador como desde páginas del servidor.
 *
 * Cuando una grilla de casillas compactas ocupa el ancho completo en pantallas
 * grandes, cada casilla mide exactamente lo mismo que las de "Lo más barato de
 * la tienda" del hero (203 px de ancho). En teléfono y tablet son 3 por fila.
 */
export const COMPACT_GRID_CLASS =
  "grid grid-cols-3 gap-2 sm:gap-3 lg:[grid-template-columns:repeat(auto-fill,203px)]";

/** Alto de las casillas de carga (skeleton): igual al de una casilla real en escritorio. */
export const COMPACT_CARD_SKELETON_CLASS = "h-[247px] w-full rounded-xl";
