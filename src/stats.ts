// Toda la lógica de estadísticas vive aquí, sin dependencias de React Native,
// para poder probarla con `npm test`.
import { DRINK_TYPES } from './types';
import type { Drink, DrinkType } from './types';

export type Period = 'all' | 'year' | 'month';

export interface Count {
  name: string;
  count: number;
  avgRating: number | null;
}

export interface Stats {
  total: number;
  uniqueBrands: number;
  avgRating: number | null;
  avgAbv: number | null;
  byType: { type: DrinkType; count: number }[];
  topBrands: Count[];
  topVarieties: Count[];
  topProducts: Count[];
  topPlaces: Count[];
  bestRated: Count[];
  byMonth: { month: string; count: number }[];
  busiestMonth: { month: string; count: number } | null;
  firstDate: string | null;
  lastDate: string | null;
}

/** Agrupa ignorando mayúsculas, tildes y espacios repetidos. */
export function normalize(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ');
}

export function filterByPeriod(drinks: Drink[], period: Period, now: Date = new Date()): Drink[] {
  if (period === 'all') return drinks;
  const y = String(now.getFullYear());
  const prefix = period === 'year' ? `${y}-` : `${y}-${String(now.getMonth() + 1).padStart(2, '0')}-`;
  return drinks.filter((d) => d.date.startsWith(prefix));
}

function average(values: number[]): number | null {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

/** Cuenta ocurrencias por clave. Orden: más repetidas primero, luego alfabético. */
export function countBy(drinks: Drink[], keyFn: (d: Drink) => string | undefined): Count[] {
  const map = new Map<string, { name: string; count: number; sum: number; rated: number }>();
  for (const d of drinks) {
    const raw = keyFn(d);
    if (!raw || !raw.trim()) continue;
    const key = normalize(raw);
    let entry = map.get(key);
    if (!entry) {
      entry = { name: raw.trim(), count: 0, sum: 0, rated: 0 };
      map.set(key, entry);
    }
    entry.count += 1;
    if (typeof d.rating === 'number') {
      entry.sum += d.rating;
      entry.rated += 1;
    }
  }
  return [...map.values()]
    .map((e) => ({ name: e.name, count: e.count, avgRating: e.rated ? e.sum / e.rated : null }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
}

export function computeStats(drinks: Drink[]): Stats {
  const topBrands = countBy(drinks, (d) => d.brand);

  const byType = DRINK_TYPES.map((t) => ({
    type: t.key,
    count: drinks.filter((d) => d.type === t.key).length,
  }))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count);

  const monthMap = new Map<string, number>();
  for (const d of drinks) {
    const ym = d.date.slice(0, 7);
    monthMap.set(ym, (monthMap.get(ym) ?? 0) + 1);
  }
  const byMonth = [...monthMap.entries()]
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const busiestMonth = byMonth.length
    ? byMonth.reduce((best, m) => (m.count > best.count ? m : best))
    : null;

  const dates = drinks.map((d) => d.date).sort();

  const bestRated = topBrands
    .filter((b) => b.avgRating !== null && b.count >= 2)
    .sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.count - a.count)
    .slice(0, 5);

  return {
    total: drinks.length,
    uniqueBrands: topBrands.length,
    avgRating: average(drinks.flatMap((d) => (typeof d.rating === 'number' ? [d.rating] : []))),
    avgAbv: average(drinks.flatMap((d) => (typeof d.abv === 'number' ? [d.abv] : []))),
    byType,
    topBrands,
    topVarieties: countBy(drinks, (d) => d.variety),
    topProducts: countBy(drinks, (d) =>
      d.brand.trim() && d.variety.trim() ? `${d.brand.trim()} · ${d.variety.trim()}` : undefined,
    ),
    topPlaces: countBy(drinks, (d) => d.place),
    bestRated,
    byMonth,
    busiestMonth,
    firstDate: dates[0] ?? null,
    lastDate: dates[dates.length - 1] ?? null,
  };
}
