// Estimaciones orientativas de alcohol y calorías. No son datos médicos.
import { FORMATS, formatMl, isCarajillo } from './types';
import type { Drink } from './types';
import { isWater } from './drinkable';
import { normalize } from './text';

/** Graduación típica por categoría, usada solo cuando el usuario no la ha indicado. */
const TYPICAL_ABV: Record<string, number> = {
  ron: 37.5,
  ginebra: 40,
  whisky: 40,
  vodka: 40,
  tequila: 38,
  brandy: 36,
  pacharan: 25,
  anis: 40,
  orujo: 40,
  vermut: 15,
  licor: 28,
  crema: 17,
  carajillo: 33,
  tinto: 13,
  blanco: 12,
  rosado: 12,
  espumoso: 11.5,
  cava: 11.5,
  dulce: 15,
  generoso: 17,
  sidra: 5,
};

/** Mezclas sin azúcar apreciable. El resto se considera azucarado. */
const SUGAR_FREE = ['zero', 'light', 'sin azucar', 'soda', 'sin mezcla', 'agua'];
/** «Limón» a secas es fruta exprimida; «Fanta Limón» o «Kas Limón» son refrescos con azúcar. */
const isSugarFree = (mixer: string) => mixer.trim() === 'limon' || SUGAR_FREE.some((s) => mixer.includes(s));
/** «Sin mezcla (solo)»: no lleva refresco, así que no suma volumen. */
const isNeat = (d: Pick<Drink, 'mixer'>) => !!d.mixer && normalize(d.mixer).startsWith('sin mezcla');

export interface Metrics {
  ml: number;
  abv: number;
  /** Gramos de alcohol puro. */
  grams: number;
  /** Unidades de bebida estándar (1 UBE = 10 g de alcohol en España). */
  ube: number;
  kcal: number;
  /** Verdadero si algún dato (graduación, cantidad) se ha estimado. */
  estimated: boolean;
}

export function defaultAbv(d: Pick<Drink, 'type' | 'variety'> & Partial<Pick<Drink, 'format' | 'product' | 'brand'>>): number {
  if (isWater(d)) return 0;
  const v = normalize(d.variety);
  // Mismo criterio de carajillo que en el resto de la app, aunque la variedad no lo diga.
  if (d.type === 'licor' && isCarajillo({ type: d.type, variety: d.variety, format: d.format, product: d.product, brand: d.brand ?? '' })) return v === 'crema' || /\b(baileys|crema|amarula)\b/.test(normalize(`${d.brand ?? ''} ${d.product ?? ''}`)) ? TYPICAL_ABV.crema : TYPICAL_ABV.carajillo;
  if (d.type === 'cerveza') return v.includes('sin alcohol') ? 0.0 : 5;
  if (d.type === 'coctel') return 12;
  if (d.type === 'sidra') return v.includes('sin alcohol') ? 0 : 5.5;
  if (d.type === 'otros') return 10;
  // Orujos apuntados como «Licor» a secas: son orujo igual (la crema, no).
  const name = normalize(`${d.brand ?? ''} ${d.product ?? ''}`);
  if (v !== 'crema' && /\borujo\b/.test(name) && !/\bcrema\b/.test(name)) return TYPICAL_ABV.orujo;
  return TYPICAL_ABV[v] ?? (d.type === 'vino' ? 12.5 : 35);
}

/** Formato que se supone cuando el usuario no elige ninguno. */
const TYPICAL_FORMAT: Record<Drink['type'], string> = {
  cerveza: 'Tercio',
  vino: 'Copa',
  chupito: 'Chupito',
  cubata: 'Normal',
  coctel: 'Copa',
  licor: 'Copa 50',
  sidra: 'Culín',
  otros: 'Normal',
};

export function defaultMl(d: Pick<Drink, 'type' | 'format'>): number {
  const old = formatMl(d.type, d.format);
  if (old !== undefined) return old;
  const list = FORMATS[d.type];
  return (list.find((f) => f.label === d.format) ?? list.find((f) => f.label === TYPICAL_FORMAT[d.type]) ?? list[0]).ml;
}

export function drinkMetrics(d: Drink): Metrics {
  const ml = d.ml ?? defaultMl(d);
  const abv = d.abv ?? defaultAbv(d);
  const grams = ml * (abv / 100) * 0.789;
  let kcal = grams * 7;
  // Azúcares y carbohidratos aproximados por tipo.
  if (d.type === 'cerveza') kcal += (ml / 100) * 3.3 * 4;
  if (d.type === 'cubata' && d.mixer) {
    const m = normalize(d.mixer);
    if (!isSugarFree(m)) kcal += 150 * 0.1 * 4; // ~150 ml de mezcla con ~10 g de azúcar cada 100 ml
  }
  if (d.type === 'coctel') kcal += 50;
  if (d.type === 'vino' && normalize(d.variety) === 'dulce') kcal += (ml / 100) * 8 * 4;
  return {
    ml,
    abv,
    grams,
    ube: grams / 10,
    kcal,
    // La cantidad se conoce si hay ml o un formato elegido (tercio, copa...).
    estimated: d.abv === undefined || (d.ml === undefined && formatMl(d.type, d.format) === undefined),
  };
}

/** Menos de 1 % vol.: no cuenta para el Ascómetro. */
export const hasAlcohol = (d: Drink) => (d.abv ?? defaultAbv(d)) >= 1;

export function totalsOf(drinks: Drink[]) {
  let grams = 0;
  let kcal = 0;
  let ml = 0;
  for (const d of drinks) {
    const m = drinkMetrics(d);
    grams += m.grams;
    kcal += m.kcal;
    // Los ml de un cubata son de licor; añadimos la mezcla (150 ml) para el volumen total.
    ml += d.type === 'cubata' && !isNeat(d) ? m.ml + 150 : m.ml;
  }
  return { grams, ube: grams / 10, kcal, ml };
}
