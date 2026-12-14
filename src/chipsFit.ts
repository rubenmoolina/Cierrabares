// Cuántos chips caben en un número de filas, sin medir la pantalla: se simula cómo se reparten por filas
// con una anchura estimada por letra (algo generosa a propósito: si se equivoca, sobran chips fuera, nunca una fila de más).

export interface FitOptions {
  /** Ancho disponible para la fila de chips, en puntos. */
  width: number;
  /** Filas que debe ocupar como máximo. */
  rows: number;
  /** Ancho estimado por letra (13,5 px con trazo semigrueso). */
  charW?: number;
  /** Relleno horizontal de cada chip (izquierda + derecha). */
  pad?: number;
  /** Hueco entre chips. */
  gap?: number;
}

/** Devuelve, en el mismo orden, los primeros nombres que caben en `rows` filas (al menos uno). */
export function fitChips(names: string[], { width, rows, charW = 8, pad = 24, gap = 6 }: FitOptions): string[] {
  const out: string[] = [];
  let row = 1;
  let used = 0;
  for (const name of names) {
    const w = Math.min(width, name.length * charW + pad);
    const need = used === 0 ? w : used + gap + w;
    if (need <= width) {
      used = need;
    } else {
      if (row >= rows) break;
      row += 1;
      used = w;
    }
    out.push(name);
  }
  return out.length ? out : names.slice(0, 1);
}
