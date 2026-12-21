// Lectura de números y límites razonables de una bebida. Sin dependencias de React Native.
import { formatMl } from './types';
import type { Drink, DrinkType } from './types';
import { normalize } from './text';

/** Graduación máxima creíble por categoría. */
export const MAX_ABV: Record<DrinkType, number> = { cerveza: 20, vino: 25, sidra: 15, coctel: 60, chupito: 80, cubata: 80, licor: 80, otros: 80 };
/** Cantidad máxima de una sola bebida, en ml (en un cubata, de licor). */
export const MAX_ML: Record<DrinkType, number> = { cerveza: 5000, vino: 5000, sidra: 5000, coctel: 2000, chupito: 250, cubata: 700, licor: 5000, otros: 5000 };
export const MIN_DATE = '2000-01-01';
const NAME: Record<DrinkType, string> = { cerveza: 'una cerveza', vino: 'un vino', sidra: 'una sidra', coctel: 'un cóctel', chupito: 'un chupito', cubata: 'el licor de un cubata', licor: 'un licor', otros: 'una bebida' };

/** «12,5» o «12.5» → 12.5. Vacío → undefined. Cualquier otra cosa («5abc», «5-6») → NaN. */
export function parseNumber(s: string): number | undefined {
  const t = s.trim();
  if (!t) return undefined;
  return /^\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : NaN;
}

/** Igual, para mililitros: «1.000» y «1 000» son mil, no uno. */
export function parseMl(s: string): number | undefined {
  const t = s.trim();
  return /^\d{1,3}([. ]\d{3})+$/.test(t) ? Number(t.replace(/[. ]/g, '')) : parseNumber(t);
}

const isFree = (variety: string) => normalize(variety).includes('sin alcohol');

type Checked = Pick<Drink, 'type' | 'variety' | 'abv' | 'ml' | 'date'>;

/** Mensaje de error si algún dato es imposible, o null. Lo que ya estaba guardado así y no se cambia (`before`) no molesta. */
export function checkDrink(d: Checked, today: string, before?: Checked | null): string | null {
  const same = !!before && before.type === d.type;
  if (d.date !== before?.date) {
    if (d.date > today) return 'Esa fecha todavía no ha llegado. Pon la de hoy o una anterior.';
    if (d.date < MIN_DATE) return 'La fecha es demasiado antigua: tiene que ser del año 2000 en adelante.';
  }
  if (d.abv !== undefined) {
    if (Number.isNaN(d.abv)) return 'La graduación debe ser un número, por ejemplo 5 o 12,5.';
    if (!(same && before!.abv === d.abv && before!.variety === d.variety)) {
      const max = MAX_ABV[d.type];
      if (d.abv < 0 || d.abv > max) return `La graduación de ${NAME[d.type]} debe estar entre 0 y ${max} %.`;
      if (isFree(d.variety) && d.abv > 1) return 'Has elegido «Sin alcohol»: la graduación no puede pasar de 1 %.';
    }
  }
  if (d.ml !== undefined) {
    if (Number.isNaN(d.ml)) return 'La cantidad debe ser un número de mililitros, por ejemplo 330.';
    const max = MAX_ML[d.type];
    if (!(same && before!.ml === d.ml) && (d.ml < 1 || d.ml > max)) return `La cantidad de ${NAME[d.type]} debe estar entre 1 y ${max} ml.`;
  }
  return null;
}

/** El formato solo se guarda si cuadra con la cantidad: una caña de 250 ml vale; un «Tercio» de un litro, no. */
export function matchingFormat(type: DrinkType, format: string | undefined, ml: number | undefined): string | undefined {
  const std = formatMl(type, format);
  if (!format || ml === undefined || std === undefined) return format || undefined;
  return ml >= std * 0.5 && ml <= std * 1.5 ? format : undefined;
}
