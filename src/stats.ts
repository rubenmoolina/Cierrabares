// Toda la lógica de estadísticas vive aquí, sin dependencias de React Native,
// para poder probarla con `npm test`.
import { DRINK_TYPES, beerServe, drinkTitle, statKind, isCarajillo } from './types';
import type { Drink, DrinkType, StatKind } from './types';
import { normalize } from './text';
import { totalsOf } from './nutrition';
import { isWater } from './drinkable';

export { normalize };

export interface Count {
  name: string;
  count: number;
  avgRating: number | null;
  /** Categoría más habitual de ese nombre (para colorear listas). */
  type?: DrinkType;
}

export interface Stats {
  total: number;
  activeDays: number;
  uniqueBrands: number;
  avgRating: number | null;
  alcohol: { grams: number; ube: number; kcal: number; ml: number };
  /** Reparto por categoría, de más a menos. El carajillo cuenta aparte del licor. */
  byType: { type: StatKind; count: number }[];
  topBrands: Count[];
  topVarieties: Count[];
  topProducts: Count[];
  topPlaces: Count[];
  topMixers: Count[];
  bestRated: Count[];
  byMonth: { month: string; count: number }[];
  busiestMonth: { month: string; count: number } | null;
  busiestDay: { date: string; count: number } | null;
  /** Bebidas por día de la semana, de lunes (0) a domingo (6). */
  byWeekday: number[];
  firstDate: string | null;
  lastDate: string | null;
}

function average(values: number[]): number | null {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

/** Cuenta ocurrencias por clave. Orden: más repetidas primero, luego alfabético. */
export function countBy(drinks: Drink[], keyFn: (d: Drink) => string | undefined): Count[] {
  const map = new Map<string, { name: string; count: number; sum: number; rated: number; types: Map<DrinkType, number> }>();
  for (const d of drinks) {
    const raw = keyFn(d);
    if (!raw || !raw.trim()) continue;
    const key = normalize(raw);
    let entry = map.get(key);
    if (!entry) {
      entry = { name: raw.trim(), count: 0, sum: 0, rated: 0, types: new Map() };
      map.set(key, entry);
    }
    entry.count += 1;
    entry.types.set(d.type, (entry.types.get(d.type) ?? 0) + 1);
    if (typeof d.rating === 'number') {
      entry.sum += d.rating;
      entry.rated += 1;
    }
  }
  return [...map.values()]
    .map((e) => ({ name: e.name, count: e.count, avgRating: e.rated ? e.sum / e.rated : null, type: [...e.types.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
}

/**
 * Lo que más se repite en cada categoría: marcas; en los cócteles, el nombre, y en los cubatas, la mezcla. Los carajillos van con
 * los licores, con su nombre completo. Sin la cerveza (tiene sus propias estadísticas) ni el agua.
 */
export function topByType(drinks: Drink[], n = 5): { type: DrinkType; total: number; top: Count[] }[] {
  const name = (d: Drink) => (isCarajillo(d) ? drinkTitle(d) : d.type === 'cubata' ? d.mixer : d.type === 'coctel' ? d.variety || d.brand : d.brand || d.variety);
  return DRINK_TYPES.filter((t) => t.key !== 'cerveza')
    .map(({ key }) => {
      const mine = drinks.filter((d) => (isCarajillo(d) ? 'licor' : d.type) === key && !isWater(d));
      return { type: key, total: mine.length, top: countBy(mine, name).slice(0, n) };
    })
    .filter((x) => x.top.length > 0)
    .sort((a, b) => b.total - a.total);
}

/** Día de la semana con lunes = 0. */
export function weekdayIndex(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return (new Date(y, m - 1, d).getDay() + 6) % 7;
}

export function computeStats(drinks: Drink[]): Stats {
  const topBrands = countBy(drinks, (d) => d.brand);

  const kinds: StatKind[] = DRINK_TYPES.flatMap((t) => (t.key === 'licor' ? ['licor' as const, 'carajillo' as const] : [t.key]));
  const kindCount = new Map<StatKind, number>();
  for (const d of drinks) kindCount.set(statKind(d), (kindCount.get(statKind(d)) ?? 0) + 1);
  const byType = kinds
    .map((k) => ({ type: k, count: kindCount.get(k) ?? 0 }))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count);

  const monthMap = new Map<string, number>();
  const dayMap = new Map<string, number>();
  const byWeekday = [0, 0, 0, 0, 0, 0, 0];
  for (const d of drinks) {
    const ym = d.date.slice(0, 7);
    monthMap.set(ym, (monthMap.get(ym) ?? 0) + 1);
    dayMap.set(d.date, (dayMap.get(d.date) ?? 0) + 1);
    byWeekday[weekdayIndex(d.date)] += 1;
  }
  const byMonth = [...monthMap.entries()].map(([month, count]) => ({ month, count })).sort((a, b) => a.month.localeCompare(b.month));
  const busiestMonth = byMonth.length ? byMonth.reduce((best, m) => (m.count > best.count ? m : best)) : null;
  const days = [...dayMap.entries()].map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date));
  const busiestDay = days.length ? days.reduce((best, d) => (d.count > best.count ? d : best)) : null;

  const dates = drinks.map((d) => d.date).sort();
  const bestRated = topBrands
    .filter((b) => b.avgRating !== null && b.count >= 2)
    .sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.count - a.count)
    .slice(0, 5);

  const t = totalsOf(drinks);

  return {
    total: drinks.length,
    activeDays: dayMap.size,
    uniqueBrands: topBrands.length,
    avgRating: average(drinks.flatMap((d) => (typeof d.rating === 'number' ? [d.rating] : []))),
    alcohol: { grams: t.grams, ube: t.ube, kcal: t.kcal, ml: t.ml },
    byType,
    topBrands,
    topVarieties: countBy(drinks, (d) => d.variety),
    // Mismo nombre que en el Diario: «Ron con Coca-Cola», «Pacharán», «Protos Crianza».
    topProducts: countBy(drinks, (d) => (d.brand.trim() || (d.type === 'coctel' && d.variety.trim()) ? drinkTitle(d) : undefined)),
    topPlaces: countBy(drinks, (d) => d.place),
    topMixers: countBy(drinks, (d) => (d.type === 'cubata' ? d.mixer : undefined)),
    bestRated,
    byMonth,
    busiestMonth,
    busiestDay,
    byWeekday,
    firstDate: dates[0] ?? null,
    lastDate: dates[dates.length - 1] ?? null,
  };
}

export interface BeerStats {
  total: number;
  ml: number;
  ube: number;
  kcal: number;
  /** Graduación media ponderada por cantidad. */
  avgAbv: number | null;
  serve: { key: 'grifo' | 'botella' | 'sin'; count: number; ml: number }[];
  byFormat: Count[];
  byStyle: Count[];
  byBrand: Count[];
  topProducts: Count[];
  /** Cervezas por día con cerveza. */
  perActiveDay: number;
  /** Día de la semana con más cervezas (lunes = 0). */
  topWeekday: { index: number; count: number } | null;
  /** Tamaño habitual: el formato más repetido. */
  favoriteFormat: Count | null;
}

/** Estadísticas detalladas solo de cervezas. Devuelve null si no hay ninguna. */
export function computeBeerStats(drinks: Drink[]): BeerStats | null {
  const beers = drinks.filter((d) => d.type === 'cerveza');
  if (beers.length === 0) return null;
  const t = totalsOf(beers);
  const serve = (['grifo', 'botella', 'sin'] as const)
    .map((key) => {
      const list = beers.filter((d) => beerServe(d) === key);
      return { key, count: list.length, ml: totalsOf(list).ml };
    })
    .filter((x) => x.count > 0);
  const weekdays = [0, 0, 0, 0, 0, 0, 0];
  const days = new Set<string>();
  for (const d of beers) {
    weekdays[weekdayIndex(d.date)] += 1;
    days.add(d.date);
  }
  const best = weekdays.reduce((bi, n, i) => (n > weekdays[bi] ? i : bi), 0);
  const byFormat = countBy(beers, (d) => d.format);
  return {
    total: beers.length,
    ml: t.ml,
    ube: t.ube,
    kcal: t.kcal,
    avgAbv: t.ml > 0 ? (t.grams / (t.ml * 0.789)) * 100 : null,
    serve,
    byFormat,
    byStyle: countBy(beers, (d) => d.variety),
    byBrand: countBy(beers, (d) => d.brand),
    topProducts: countBy(beers, (d) => {
      const second = d.product?.trim() || d.variety.trim();
      return d.brand.trim() && second ? `${d.brand.trim()} · ${second}` : undefined;
    }),
    perActiveDay: beers.length / days.size,
    topWeekday: weekdays[best] > 0 ? { index: best, count: weekdays[best] } : null,
    favoriteFormat: byFormat[0] ?? null,
  };
}

export { isCarajillo } from './types';
