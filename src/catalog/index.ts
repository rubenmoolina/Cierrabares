// Búsqueda en el catálogo incluido en la app (funciona sin conexión).
import type { Drink, DrinkType } from '../types';
import { normalize } from '../text';
import type { CatalogItem } from './types';
import { BEERS } from './beers';
import { CIDERS, WINES, WINE_REGIONS } from './wines';
import { COCKTAILS, CUBATA_BASES, MIXERS, SHOTS, SPIRITS } from './spirits';

export { CUBATA_BASES, MIXERS, WINE_REGIONS };

/** Campos que rellena una sugerencia del catálogo. */
export interface Fill {
  brand?: string;
  product?: string;
  variety?: string;
  region?: string;
  abv?: number;
  ml?: number;
}

export interface Suggestion {
  key: string;
  title: string;
  subtitle?: string;
  fill: Fill;
}

function fromItem(i: CatalogItem): Suggestion {
  const title = [i.brand, i.product].filter(Boolean).join(' ');
  return {
    key: [i.brand, i.product, i.variety, i.region].join('|'),
    title,
    subtitle: [i.variety, i.region].filter(Boolean).join(' · ') || undefined,
    fill: { brand: i.brand, product: i.product ?? '', variety: i.variety ?? '', region: i.region ?? '', abv: i.abv },
  };
}

const CARAJILLOS: Suggestion[] = [
  { key: 'carajillo|licor43', title: 'Licor 43 · Carajillo', subtitle: 'Carajillo', fill: { brand: 'Licor 43', product: 'Carajillo', variety: 'Carajillo' } },
  { key: 'carajillo|brandy', title: 'Brandy · Carajillo', subtitle: 'Carajillo', fill: { brand: 'Brandy', product: 'Carajillo', variety: 'Carajillo' } },
  { key: 'carajillo|ron', title: 'Ron · Carajillo', subtitle: 'Carajillo', fill: { brand: 'Ron', product: 'Carajillo', variety: 'Carajillo' } },
  { key: 'carajillo|whisky', title: 'Whisky · Carajillo', subtitle: 'Carajillo', fill: { brand: 'Whisky', product: 'Carajillo', variety: 'Carajillo' } },
];

const POOLS: Record<Exclude<DrinkType, 'coctel'>, Suggestion[]> = {
  cerveza: BEERS.map(fromItem),
  vino: WINES.map(fromItem),
  sidra: CIDERS.map(fromItem),
  otros: [],
  chupito: [...SHOTS, ...SPIRITS].map(fromItem),
  cubata: SPIRITS.filter((s) => s.variety !== 'Crema').map(fromItem),
  licor: [...[...SPIRITS, ...SHOTS].map(fromItem), ...CARAJILLOS],
};

const COCKTAIL_POOL: Suggestion[] = COCKTAILS.map((c) => ({
  key: c.name,
  title: c.name,
  subtitle: c.abv !== undefined ? `≈ ${c.abv} %` : undefined,
  fill: { variety: c.name, abv: c.abv, ml: c.ml },
}));

function pool(type: DrinkType): Suggestion[] {
  return type === 'coctel' ? COCKTAIL_POOL : POOLS[type];
}

/** Puntúa una palabra buscada contra el texto: 3 palabra completa, 2 inicio de palabra, 1 contenida, 0 nada. */
function tokenScore(hay: string, words: string[], t: string): number {
  if (words.includes(t)) return 3;
  if (words.some((w) => w.startsWith(t))) return 2;
  return hay.includes(t) ? 1 : 0;
}

/**
 * Busca por marca, referencia, variedad o región. Tolera palabras de más:
 * con 3 palabras o más basta con que coincidan todas menos una.
 */
export function searchCatalog(type: DrinkType, query: string, limit = 6): Suggestion[] {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return [];
  const need = tokens.length >= 3 ? tokens.length - 1 : tokens.length;
  const seen = new Set<string>();
  const hits: { s: Suggestion; score: number }[] = [];
  for (const s of pool(type)) {
    if (seen.has(s.key)) continue;
    const hay = normalize(`${s.title} ${s.subtitle ?? ''} ${s.fill.region ?? ''}`);
    const words = hay.split(/[^a-z0-9]+/).filter(Boolean);
    const scores = tokens.map((t) => tokenScore(hay, words, t));
    const matched = scores.filter((x) => x > 0).length;
    if (matched < need) continue;
    seen.add(s.key);
    hits.push({ s, score: matched * 10 + scores.reduce((a, b) => a + b, 0) + (hay.startsWith(tokens[0]) ? 2 : 0) });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit).map((h) => h.s);
}

/**
 * Marcas (o nombres de cóctel) para las sugerencias iniciales: primero las que
 * más repites tú (si hay historial de esa categoría), luego las populares.
 */
export function popularNames(type: DrinkType, n = 8, history: Drink[] = []): string[] {
  const names: string[] = [];
  const add = (name: string) => {
    if (name && !names.some((x) => normalize(x) === normalize(name))) names.push(name);
  };
  const counts = new Map<string, { name: string; n: number }>();
  for (const d of history) {
    if (d.type !== type) continue;
    const name = (type === 'coctel' ? d.variety : d.brand).trim();
    if (!name) continue;
    const k = normalize(name);
    const e = counts.get(k) ?? { name, n: 0 };
    e.n += 1;
    counts.set(k, e);
  }
  [...counts.values()]
    .filter((e) => e.n >= 2)
    .sort((a, b) => b.n - a.n)
    .slice(0, 4)
    .forEach((e) => add(e.name));
  for (const s of pool(type)) {
    add(type === 'coctel' ? s.title : s.fill.brand ?? s.title);
    if (names.length >= n) break;
  }
  return names.slice(0, n);
}

/** Cantidades y graduación que sugiere un cóctel del catálogo, por nombre. */
export function cocktailDefaults(name: string): { abv?: number; ml?: number } | undefined {
  const n = normalize(name);
  const c = COCKTAILS.find((x) => normalize(x.name) === n);
  return c ? { abv: c.abv, ml: c.ml } : undefined;
}

export type { Drink };
