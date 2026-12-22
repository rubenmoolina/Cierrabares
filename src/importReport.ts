// Qué contar después de importar una copia, en frases que se entiendan. Sin dependencias de React Native.
import { mergeImported, parseCsv } from './csv';
import { dayLabel } from './dates';
import type { Drink } from './types';

export interface ImportReport {
  /** ok: han entrado bebidas · same: ya estaban todas · bad: no ha entrado nada. */
  kind: 'ok' | 'same' | 'bad';
  title: string;
  text: string;
  /** Detalles que conviene saber (repetidas, líneas que no se entienden…). */
  notes: string[];
  fresh: Drink[];
}

export function importReport(existing: Drink[], input: string, at = new Date()): ImportReport {
  const { drinks, errors, blanked } = parseCsv(input, at);
  const lines = errors.filter((e) => e.startsWith('Línea'));
  const notes: string[] = [];
  const unread = () => {
    if (!lines.length) return;
    notes.push(`${lines.length === 1 ? '1 línea no se ha podido leer' : `${lines.length} líneas no se han podido leer`}. ${lines.slice(0, 2).join(' ')}${lines.length > 2 ? '…' : ''}`);
  };
  if (!drinks.length) {
    if (!input.trim()) return { kind: 'bad', title: 'Está vacío', text: 'Ahí no hay ninguna bebida. Prueba con otra copia.', notes, fresh: [] };
    unread();
    if (lines.length) return { kind: 'bad', title: 'No he podido leer ninguna bebida', text: 'La copia parece dañada o cambiada. No se ha tocado nada de lo que tenías.', notes, fresh: [] };
    return errors.length
      ? { kind: 'bad', title: 'Eso no es una copia de Cierrabares', text: 'Busca el archivo que guardaste con «Exportar copia»: se llama «cierrabares-», la fecha y «.csv».', notes, fresh: [] }
      : { kind: 'bad', title: 'La copia no tiene bebidas', text: 'Se hizo cuando aún no habías apuntado nada. Prueba con otra.', notes, fresh: [] };
  }
  const { fresh, skipped } = mergeImported(existing, drinks);
  if (fresh.length && skipped) notes.push(skipped === 1 ? '1 ya la tenías y no se ha repetido.' : `${skipped} ya las tenías y no se han repetido.`);
  unread();
  if (blanked) notes.push(blanked === 1 ? '1 dato imposible se ha quedado en blanco.' : `${blanked} datos imposibles se han quedado en blanco.`);
  if (!fresh.length) return { kind: 'same', title: 'Ya lo tenías todo', text: skipped === 1 ? 'La bebida de esa copia ya está en la app.' : `Las ${skipped} bebidas de esa copia ya están en la app.`, notes, fresh };
  const days = fresh.map((d) => d.date).sort();
  const [a, b] = [days[0], days[days.length - 1]];
  const total = existing.length + fresh.length;
  return {
    kind: 'ok',
    title: fresh.length === 1 ? '1 bebida recuperada' : `${fresh.length} bebidas recuperadas`,
    text: `${a === b ? `Del ${dayLabel(a)}` : `Del ${dayLabel(a)} al ${dayLabel(b)}`}. Ahora tienes ${total}.`,
    notes,
    fresh,
  };
}
