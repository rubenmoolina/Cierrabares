// Cuándo recordar que hay bebidas sin copia. Todo vive en el dispositivo: si se borra la app sin copia, se pierde.
import { dateToStr, dayHeader } from './dates';
import type { Drink } from './types';

export interface BackupState {
  /** Momento de la última copia guardada. 0 si nunca. */
  at: number;
  /** Última vez que se avisó, para no insistir. */
  askedAt: number;
}

const DAY = 86400000;
/** Con estas bebidas sin copia se avisa siempre. */
export const MANY = 20;
/** Con pocas, solo si además ha pasado un mes. */
const FEW = 5;
const OLD_DAYS = 30;
/** Días de descanso entre un aviso y el siguiente. */
const REST_DAYS = 7;

/** Bebidas apuntadas después de la última copia. */
export const unsavedDrinks = (drinks: Drink[], b: BackupState): Drink[] => drinks.filter((d) => d.createdAt > b.at);

export function shouldAskBackup(drinks: Drink[], b: BackupState, now: number): boolean {
  if (now - b.askedAt < REST_DAYS * DAY) return false;
  const left = unsavedDrinks(drinks, b);
  if (left.length >= MANY) return true;
  if (left.length < FEW) return false;
  const since = b.at || left.reduce((m, d) => Math.min(m, d.createdAt), now);
  return now - since >= OLD_DAYS * DAY;
}

/** «Última copia: ayer · 3 bebidas sin guardar» */
export function backupLine(drinks: Drink[], b: BackupState): string {
  const n = unsavedDrinks(drinks, b).length;
  const left = n === 0 ? 'todo guardado' : n === 1 ? '1 bebida sin guardar' : `${n} bebidas sin guardar`;
  if (!b.at) return n ? `Nunca has guardado una copia · ${left}` : 'Todavía no hay nada que guardar';
  return `Última copia: ${dayHeader(dateToStr(new Date(b.at))).toLowerCase()} · ${left}`;
}
