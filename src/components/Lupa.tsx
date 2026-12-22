import type React from 'react';

/** La lupa de cristal solo existe en la web (Lupa.web.tsx). En el móvil estas piezas no hacen nada. */
export const lensAllowed = (): boolean => false;

export interface LensOptions {
  /** La fila de opciones: de ella se miden sitio y tamaño. */
  row: React.RefObject<any>;
  count: number;
  /** Las opciones miden cada una lo suyo: se miden sus botones. Si no, la fila se reparte por igual. */
  fit?: boolean;
  /** Relleno de la fila a cada lado. */
  pad?: number;
  /** Lo que la lupa sobresale por arriba y por abajo, y lo que es más ancha que una opción. */
  out: number;
  extra: number;
  /** Color de la marca normal de la fila: la lupa sale de ella y vuelve a ella. */
  tint: string;
  /** Cómo se ve cada opción dentro de la lupa. `dragging`: la lleva el dedo; si no, es el viaje de un toque. */
  render: (i: number, dragging: boolean) => React.ReactNode;
}

export interface Lens {
  /** Se dibuja en cualquier sitio: sale en una capa por encima de la app. */
  node: React.ReactNode;
  /** Mientras es true, la fila esconde su propia marca. */
  busy: boolean;
  /** Viaja de una opción a otra y se deshace. `stay` la retiene al llegar mientras el dedo siga puesto. */
  tap: (from: number, to: number, stay?: () => boolean) => boolean;
  /** Arrastre: empieza, sigue al dedo y termina en una opción. */
  start: (p: number) => boolean;
  move: (p: number) => void;
  end: (to: number) => void;
}

const NONE: Lens = { node: null, busy: false, tap: () => false, start: () => false, move: () => {}, end: () => {} };
export const useLens = (_: LensOptions): Lens => NONE;
