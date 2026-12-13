// Una «noche» va de las 6:00 de un día a las 6:00 del siguiente: lo que bebes a las 2 de la madrugada
// del domingo cuenta en la noche del sábado. Sin dependencias de React Native.
import type { Drink } from './types';
import { dateToStr } from './dates';

export const NIGHT_CUT_HOUR = 6;

/** Hora (0-23) a la que se apuntó la bebida, solo si se apuntó el mismo día que indica su fecha. Si se añadió con retraso, no se sabe. */
export function timedHour(d: Pick<Drink, 'date' | 'createdAt'>): number | null {
  if (!d.createdAt) return null;
  const at = new Date(d.createdAt);
  return dateToStr(at) === d.date ? at.getHours() : null;
}

function prevDay(date: string): string {
  const [y, m, day] = date.split('-').map(Number);
  return dateToStr(new Date(y, m - 1, day - 1));
}

/** Noche a la que pertenece la bebida (la fecha del día en que empezó). */
export function nightOf(d: Pick<Drink, 'date' | 'createdAt'>): string {
  const h = timedHour(d);
  return h !== null && h < NIGHT_CUT_HOUR ? prevDay(d.date) : d.date;
}

/** Noche en curso ahora mismo. */
export function currentNight(now: Date): string {
  const t = dateToStr(now);
  return now.getHours() < NIGHT_CUT_HOUR ? prevDay(t) : t;
}

export function groupNights(drinks: Drink[]): Map<string, Drink[]> {
  const m = new Map<string, Drink[]>();
  for (const d of drinks) {
    const k = nightOf(d);
    const l = m.get(k);
    if (l) l.push(d);
    else m.set(k, [d]);
  }
  return m;
}
