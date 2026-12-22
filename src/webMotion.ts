/** Movimiento de las hojas en la web: lo comparten la hoja y la lista de dentro para ir a la vez. */

/** Curva de las hojas de iOS: arranca decidida y frena suave. */
export const CURVE = 'cubic-bezier(0.32, 0.72, 0, 1)';
/** Lo que tarda la hoja en cambiar de tamaño o de sitio. */
export const SHEET_MOVE = 340;
/** Cuándo llega la lupa a su sitio tras un toque, según las opciones que recorra. */
export const lensMs = (steps: number) => 150 + 18 * Math.min(3, Math.abs(steps));
export const SHEET_ID = 'cc-sheet';

/** Lo que falta por recorrer de una animación de `translate` en marcha, para encadenar otra sin saltos. */
export function shiftOf(el: Element | null | undefined): number {
  const t = el ? ((getComputedStyle(el) as any).translate as string | undefined) : undefined;
  return !t || t === 'none' ? 0 : parseFloat(t.split(' ')[1] ?? '0') || 0;
}
