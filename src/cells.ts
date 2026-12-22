// Casillas de un selector, una detrás de otra y no siempre del mismo ancho. Una posición intermedia (1,5) va entre dos casillas.
export interface Cell {
  x: number;
  w: number;
}

export const equalCells = (n: number, w: number): Cell[] => Array.from({ length: n }, (_, i) => ({ x: i * w, w }));

/** Centro y ancho en la posición `p`. Fuera de los extremos sigue recto. */
export function cellAt(cells: Cell[], p: number): { mid: number; w: number } {
  const mid = (i: number) => cells[i].x + cells[i].w / 2;
  if (cells.length < 2) return { mid: mid(0), w: cells[0].w };
  const i = Math.max(0, Math.min(cells.length - 2, Math.floor(p)));
  const t = p - i;
  const k = Math.max(0, Math.min(1, t));
  return { mid: mid(i) + (mid(i + 1) - mid(i)) * t, w: cells[i].w + (cells[i + 1].w - cells[i].w) * k };
}

/** Al revés: qué posición tiene su centro en `x`. */
export function cellFrom(cells: Cell[], x: number): number {
  const mid = (i: number) => cells[i].x + cells[i].w / 2;
  if (cells.length < 2) return 0;
  let i = 0;
  while (i < cells.length - 2 && x > mid(i + 1)) i++;
  return i + (x - mid(i)) / (mid(i + 1) - mid(i));
}
