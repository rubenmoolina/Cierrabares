// Lectura de números y límites razonables de una bebida. Sin dependencias de React Native.
import { FORMATS, formatMl, packLabel, parsePack } from './types';
import type { Drink, DrinkType } from './types';
import { notHere } from './drinkable';
import { normalize } from './text';

export { ONLY_ALCOHOL } from './drinkable';

/** Graduación máxima creíble por categoría. */
export const MAX_ABV: Record<DrinkType, number> = { cerveza: 20, vino: 25, sidra: 15, coctel: 60, chupito: 80, cubata: 80, licor: 80, otros: 80 };
/** Cantidad máxima de una sola bebida, en ml (en un cubata, de licor). */
export const MAX_ML: Record<DrinkType, number> = { cerveza: 5000, vino: 5000, sidra: 5000, coctel: 2000, chupito: 250, cubata: 700, licor: 5000, otros: 5000 };
export const MIN_DATE = '2000-01-01';
const NAME: Record<DrinkType, string> = { cerveza: 'una cerveza', vino: 'un vino', sidra: 'una sidra', coctel: 'un cóctel', chupito: 'un chupito', cubata: 'el licor de un cubata', licor: 'un licor', otros: 'una bebida' };
const of = (t: DrinkType) => `de ${NAME[t]}`.replace(/^de el /, 'del ');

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

type Checked = Pick<Drink, 'type' | 'variety' | 'abv' | 'ml' | 'date'> & Partial<Pick<Drink, 'brand' | 'product'>>;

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
      if (d.abv < 0 || d.abv > max) return `La graduación ${of(d.type)} debe estar entre 0 y ${max} %.`;
      if (isFree(d.variety) && d.abv > 1) return 'Has elegido «Sin alcohol»: la graduación no puede pasar de 1 %.';
    }
  }
  const renamed = !same || before!.abv !== d.abv || before!.variety !== d.variety || (before!.brand ?? '') !== (d.brand ?? '') || (before!.product ?? '') !== (d.product ?? '');
  const no = renamed ? notHere(d) : null;
  if (no) return no;
  if (d.ml !== undefined) {
    if (Number.isNaN(d.ml)) return 'La cantidad debe ser un número de mililitros, por ejemplo 330.';
    const max = MAX_ML[d.type];
    if (!(same && before!.ml === d.ml) && (d.ml < 1 || d.ml > max)) return `La cantidad ${of(d.type)} debe estar entre 1 y ${max} ml.`;
  }
  return null;
}

/**
 * Cantidad que se propone al escanear. En vino y licores el código es el de la botella entera, pero lo que uno
 * se bebe es una copa: se propone esa y se avisa. Los benjamines y miniaturas se dejan tal cual.
 */
export function servingMl(type: DrinkType, ml: number | undefined): { ml: number | undefined; note: string } {
  if (type === 'vino' && ml !== undefined && ml > 250) return { ml: 150, note: ' Es una botella: te propongo una copa. Si te la bebiste entera, elige «Botella».' };
  if (type === 'licor' && ml !== undefined && ml > 100) return { ml: 50, note: ' Es una botella: te propongo una copa. Si cayó entera, elige la botella en «Formato».' };
  if (type === 'chupito' && ml !== undefined && ml > 100) return { ml: 40, note: ' Es una botella: te propongo un chupito.' };
  return { ml, note: '' };
}

/** Formato que corresponde a un envase: 330 ml de cerveza con código de barras son una lata o un tercio, no una copa de grifo. */
export function packagedFormat(type: DrinkType, ml: number | undefined, can?: boolean): string | undefined {
  const same = FORMATS[type].filter((x) => x.ml === ml);
  const packed = same.filter((x) => x.group === 'botella');
  const isLata = (label: string) => /lata/i.test(label);
  // Tamaño poco habitual con envase conocido: se guardan las dos cosas, «Lata 44 cl».
  // 440 y 473 ml son tamaños de lata (artesanas y americanas): si la ficha no dice el envase, se da por hecho.
  const pack = can ?? (ml === 440 || ml === 473 ? true : undefined);
  if (type === 'cerveza' && ml !== undefined && pack !== undefined && !packed.length) return packLabel(pack ? 'Lata' : 'Botella', ml);
  return (packed.find((x) => isLata(x.label) === !!can) ?? packed[0] ?? same[0])?.label;
}

/** El formato solo se guarda si cuadra con la cantidad: una caña de 250 ml vale; un «Tercio» de un litro, no. */
export function matchingFormat(type: DrinkType, format: string | undefined, ml: number | undefined): string | undefined {
  const std = formatMl(type, format);
  if (!format || ml === undefined || std === undefined) return format || undefined;
  const pack = type === 'cerveza' ? parsePack(format) : null;
  if (pack) return packLabel(pack.pack, ml); // «Lata 44 cl» sigue a la cantidad si la corriges
  return ml >= std * 0.5 && ml <= std * 1.5 ? format : undefined;
}
