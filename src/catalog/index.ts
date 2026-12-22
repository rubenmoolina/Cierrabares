// Búsqueda en el catálogo incluido en la app (funciona sin conexión).
import type { Drink, DrinkType } from '../types';
import { isCarajillo } from '../types';
import { countBy } from '../stats';
import { normalize } from '../text';
import type { CatalogItem } from './types';
import { BEERS } from './beers';
import { CIDERS, WINES, WINE_REGIONS } from './wines';
import { COCKTAILS, CUBATA_BASES, MIXERS, SHOTS, SHOT_FIRST, SPIRITS } from './spirits';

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

/** De qué puede ser un carajillo, de lo más pedido a lo menos. */
const CARAJILLO_BASES = ['Licor 43', 'Baileys', 'Brandy', 'Ron', 'Whisky', 'Anís', 'Orujo', 'Crema de orujo', 'Coñac', 'Amaretto'];
const CARAJILLOS: Suggestion[] = CARAJILLO_BASES.map((b) => ({ key: `carajillo|${b}`, title: `Carajillo de ${b}`, subtitle: 'Carajillo', fill: { brand: b, product: '', variety: 'Carajillo' } }));

/** Los tuyos primero, de más a menos, y luego los de siempre. */
export function carajilloBases(history: Drink[]): string[] {
  const mine = countBy(history.filter(isCarajillo), (d) => (/carajillo/i.test(d.brand) ? '' : d.brand)).map((x) => x.name);
  return [...mine, ...CARAJILLO_BASES].filter((b, i, all) => all.findIndex((x) => normalize(x) === normalize(b)) === i);
}

/** Chupitos: primero las marcas más pedidas (en su orden), luego el resto sin repetir. */
function chupitoPool(): Suggestion[] {
  const all = [...SHOTS, ...SPIRITS];
  const rank = (b: string) => {
    const i = SHOT_FIRST.indexOf(b);
    return i < 0 ? SHOT_FIRST.length : i;
  };
  return all
    .map((x, n) => ({ x, n }))
    .sort((a, b) => rank(a.x.brand) - rank(b.x.brand) || a.n - b.n)
    .map((e) => fromItem(e.x));
}

/**
 * Destacadas en los campos rápidos: lo que más se pide en España (pacharán, whisky, vermut, aperol…),
 * por categoría y no por marca, para que salgan arriba aunque aún no haya historial.
 */
const generic = (title: string, variety: string, abv?: number): Suggestion => ({ key: `generic|${title}`, title, subtitle: 'Categoría', fill: { brand: title, product: '', variety, abv } });
const FEATURED: Partial<Record<DrinkType, Suggestion[]>> = {
  licor: [generic('Pacharán', 'Pacharán'), generic('Whisky', 'Whisky'), generic('Vermut', 'Vermut'), generic('Aperol', 'Licor', 11), generic('Orujo', 'Orujo'), generic('Anís', 'Anís')],
  chupito: [generic('Pacharán', 'Pacharán'), generic('Orujo', 'Orujo'), generic('Whisky', 'Whisky'), generic('Tequila', 'Tequila')],
  cubata: [generic('Whisky', 'Whisky'), generic('Ginebra', 'Ginebra'), generic('Ron', 'Ron'), generic('Vodka', 'Vodka')],
};

/** Pone primero las marcas de la lista, en ese orden; el resto sigue como estaba. */
function sortFirst<T extends { brand: string }>(items: T[], first: string[]): T[] {
  const rank = (b: string) => { const i = first.indexOf(b); return i < 0 ? first.length : i; };
  return items.map((it, i) => ({ it, i })).sort((a, b) => rank(a.it.brand) - rank(b.it.brand) || a.i - b.i).map((x) => x.it);
}

const POOLS: Record<Exclude<DrinkType, 'coctel'>, Suggestion[]> = {
  // Primeras en el menú rápido: Ámbar (Zaragoza) la primera y Steinburg (la blanca de Mercadona).
  cerveza: sortFirst(BEERS, ['Ámbar', 'Mahou', 'Estrella Galicia', 'Cruzcampo', 'San Miguel', 'Estrella Damm', 'Amstel', 'Heineken', 'Alhambra', 'Steinburg']).map(fromItem),
  vino: WINES.map(fromItem),
  sidra: CIDERS.map(fromItem),
  otros: [],
  chupito: chupitoPool(),
  cubata: SPIRITS.filter((s) => s.variety !== 'Crema').map(fromItem),
  licor: [...[...SPIRITS, ...SHOTS].map(fromItem), ...CARAJILLOS],
};

const COCKTAIL_POOL: Suggestion[] = COCKTAILS.map((c) => ({
  key: c.name,
  title: c.name,
  subtitle: c.abv !== undefined ? `≈ ${c.abv} %` : undefined,
  fill: { variety: c.name, abv: c.abv, ml: c.ml },
}));

/** Entradas añadidas desde el archivo remoto (catalog-extra.json); se rellenan con setExtraCatalog. */
let EXTRA: Partial<Record<DrinkType, Suggestion[]>> = {};

/** Entrada del catálogo remoto. Para cócteles se usa `name`. */
export interface ExtraItem {
  type: DrinkType;
  brand?: string;
  product?: string;
  variety?: string;
  region?: string;
  abv?: number;
  ml?: number;
  name?: string;
}

/** Sustituye las entradas extra (catálogo remoto ya validado). */
export function setExtraCatalog(items: ExtraItem[]): void {
  const next: Partial<Record<DrinkType, Suggestion[]>> = {};
  for (const i of items) {
    const sug =
      i.type === 'coctel'
        ? i.name
          ? ({ key: i.name, title: i.name, subtitle: i.abv !== undefined ? `≈ ${i.abv} %` : undefined, fill: { variety: i.name, abv: i.abv, ml: i.ml } } as Suggestion)
          : null
        : i.brand
          ? fromItem({ brand: i.brand, product: i.product, variety: i.variety, region: i.region, abv: i.abv })
          : null;
    if (sug) (next[i.type] ??= []).push(sug);
  }
  EXTRA = next;
}

function pool(type: DrinkType): Suggestion[] {
  const base = type === 'coctel' ? COCKTAIL_POOL : [...(FEATURED[type] ?? []), ...POOLS[type]];
  const extra = EXTRA[type];
  return extra?.length ? [...base, ...extra] : base;
}

/** Lo que has tomado tú antes en esa categoría, como sugerencias (tu catálogo personal). */
function personalPool(type: DrinkType, history: Drink[]): Suggestion[] {
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  for (const d of history) {
    if (d.type !== type) continue;
    let s: Suggestion;
    if (type === 'coctel') {
      const name = d.variety.trim();
      if (!name) continue;
      s = { key: name, title: name, subtitle: 'Lo has tomado antes', fill: { variety: name, abv: d.abv, ml: d.ml } };
    } else {
      if (!d.brand.trim()) continue;
      s = {
        key: [d.brand, d.product, d.variety, d.region].join('|'),
        title: [d.brand, d.product].filter(Boolean).join(' '),
        subtitle: [d.variety, d.region].filter(Boolean).join(' · ') || 'Lo has tomado antes',
        fill: { brand: d.brand, product: d.product ?? '', variety: d.variety, region: d.region ?? '', abv: d.abv },
      };
    }
    const k = fold(s.key);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s);
    if (out.length >= 300) break;
  }
  return out;
}

/** Como normalize, y además ignora apóstrofos, guiones y signos: «Jack Daniel's» = «jack daniels», «Voll-Damm» = «voll damm». */
export function fold(s: string): string {
  return normalize(s)
    .replace(/['’`´]/g, '')
    .replace(/[^a-z0-9ñ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Palabras que se escriben de varias formas (palabra completa → forma del catálogo). */
const ALIASES: Record<string, string> = {
  kalimotxo: 'calimocho',
  kalimocho: 'calimocho',
  calimotxo: 'calimocho',
  patxaran: 'pacharan',
  whiskey: 'whisky',
  wiskey: 'whisky',
  wisky: 'whisky',
  jager: 'jagermeister',
  yager: 'jagermeister',
  tequifresa: 'tequifresi',
  gintonic: 'gin tonic',
  cocacola: 'coca cola',
  cubalibre: 'cuba libre',
  gluhwein: 'vino caliente',
  mahoú: 'mahou',
};

function levenshtein(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < best) best = v;
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Puntúa una palabra buscada contra el texto: 3 palabra completa, 2 inicio de palabra, 1 contenida o con una errata, 0 nada. */
function tokenScore(hay: string, words: string[], t: string): number {
  if (words.includes(t)) return 3;
  if (words.some((w) => w.startsWith(t))) return 2;
  if (hay.includes(t)) return 1;
  if (t.length >= 5) {
    const max = t.length >= 9 ? 2 : 1;
    if (words.some((w) => w.length >= 4 && levenshtein(t, w.slice(0, Math.min(w.length, t.length + 1)), max) <= max || levenshtein(t, w, max) <= max)) return 1;
  }
  return 0;
}

function queryTokens(query: string): string[] {
  return fold(query)
    .replace(/^irish (c|co|cof|coff|coffe|coffee)$/, 'cafe irlandes') // solo la frase: «Irish Stout» es una cerveza
    .split(' ')
    .filter(Boolean)
    .flatMap((t) => (ALIASES[t] ?? t).split(' '));
}

/**
 * Busca por marca, referencia, variedad o región. Tolera palabras de más:
 * con 3 palabras o más basta con que coincidan todas menos una. Ignora apóstrofos y
 * guiones, perdona una errata y también busca en lo que ya has tomado tú (`history`).
 */
export function searchCatalog(type: DrinkType, query: string, limit = 6, history: Drink[] = []): Suggestion[] {
  const tokens = queryTokens(query);
  if (tokens.length === 0) return [];
  const need = tokens.length >= 3 ? tokens.length - 1 : tokens.length;
  const seen = new Set<string>();
  const hits: { s: Suggestion; score: number }[] = [];
  const consider = (s: Suggestion, bonus: number) => {
    const k = fold(s.key);
    if (seen.has(k)) return;
    const hay = fold(`${s.title} ${s.subtitle ?? ''} ${s.fill.region ?? ''}`);
    const words = hay.split(' ').filter(Boolean);
    const scores = tokens.map((t) => tokenScore(hay, words, t));
    const matched = scores.filter((x) => x > 0).length;
    if (matched < need) return;
    seen.add(k);
    hits.push({ s, score: matched * 10 + scores.reduce((a, b) => a + b, 0) + (hay.startsWith(tokens[0]) ? 2 : 0) + bonus });
  };
  if (history.length) for (const s of personalPool(type, history)) consider(s, 4);
  for (const s of pool(type)) consider(s, 0);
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
  // Easter egg: en cerveza, Ámbar es siempre la primera marca rápida, sea cual sea tu historial.
  if (type === 'cerveza') add('Ámbar');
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
    .slice(0, 6)
    .forEach((e) => add(e.name));
  for (const s of pool(type)) {
    add(type === 'coctel' ? s.title : s.fill.brand ?? s.title);
    if (names.length >= n) break;
  }
  return names.slice(0, n);
}

/** Marcas de cubata de una base (Ron, Ginebra…): primero las que más pides tú y luego las del catálogo. */
export function brandsOfBase(base: string, n = 8, history: Drink[] = []): string[] {
  const out: string[] = [];
  const add = (b: string) => {
    if (b && normalize(b) !== normalize(base) && !out.some((x) => normalize(x) === normalize(b))) out.push(b);
  };
  const counts = new Map<string, number>();
  for (const d of history) {
    if (d.type !== 'cubata' || normalize(d.variety) !== normalize(base) || !d.brand) continue;
    counts.set(d.brand, (counts.get(d.brand) ?? 0) + 1);
  }
  [...counts.entries()].sort((a, b) => b[1] - a[1]).forEach(([b]) => add(b));
  for (const s of POOLS.cubata) if (normalize(s.fill.variety ?? '') === normalize(base)) add(s.fill.brand ?? s.title);
  return out.slice(0, n);
}

/** Cantidades y graduación que sugiere un cóctel del catálogo, por nombre. */
export function cocktailDefaults(name: string): { abv?: number; ml?: number } | undefined {
  const n = normalize(name);
  const c = COCKTAILS.find((x) => normalize(x.name) === n);
  return c ? { abv: c.abv, ml: c.ml } : undefined;
}

export type { Drink };
