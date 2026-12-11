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

const POOLS: Record<Exclude<DrinkType, 'coctel'>, Suggestion[]> = {
  cerveza: BEERS.map(fromItem),
  vino: WINES.map(fromItem),
  sidra: CIDERS.map(fromItem),
  otros: [],
  chupito: [...SHOTS, ...SPIRITS].map(fromItem),
  cubata: SPIRITS.filter((s) => s.variety !== 'Crema').map(fromItem),
  licor: [...SPIRITS, ...SHOTS].map(fromItem),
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

/** Busca por marca, referencia, variedad o región. Todas las palabras deben coincidir. */
export function searchCatalog(type: DrinkType, query: string, limit = 6): Suggestion[] {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return [];
  const seen = new Set<string>();
  const hits: { s: Suggestion; rank: number }[] = [];
  for (const s of pool(type)) {
    if (seen.has(s.key)) continue;
    const hay = normalize(`${s.title} ${s.subtitle ?? ''} ${s.fill.region ?? ''}`);
    if (!tokens.every((t) => hay.includes(t))) continue;
    seen.add(s.key);
    hits.push({ s, rank: hay.startsWith(tokens[0]) ? 0 : 1 });
  }
  return hits.sort((a, b) => a.rank - b.rank).slice(0, limit).map((h) => h.s);
}

/** Marcas (o nombres de cóctel) más populares, para las sugerencias iniciales. */
export function popularNames(type: DrinkType, n = 8): string[] {
  const names: string[] = [];
  for (const s of pool(type)) {
    const name = type === 'coctel' ? s.title : s.fill.brand ?? s.title;
    if (!names.includes(name)) names.push(name);
    if (names.length >= n) break;
  }
  return names;
}

/** Cantidades y graduación que sugiere un cóctel del catálogo, por nombre. */
export function cocktailDefaults(name: string): { abv?: number; ml?: number } | undefined {
  const n = normalize(name);
  const c = COCKTAILS.find((x) => normalize(x.name) === n);
  return c ? { abv: c.abv, ml: c.ml } : undefined;
}

export type { Drink };
