// Consulta un código de barras en Open Food Facts (base de datos abierta y gratuita) y
// clasifica el producto en una de las categorías de la app.
import { parseMl, parseNumber } from './limits';
import { normalize } from './text';
import type { DrinkType } from './types';

export type BarcodeResult =
  | { status: 'found'; brand: string; product: string; abv?: number; ml?: number; type: DrinkType; variety?: string; can?: boolean; /** Refresco, zumo, café…: no se apunta. */ soft?: boolean }
  | { status: 'not-found' }
  | { status: 'error' };

/** "33 cl" -> 330, "0,5 l" -> 500, "330 ml" -> 330. */
export function parseQuantity(q: string | undefined): number | undefined {
  if (!q) return undefined;
  const m = /([\d.,]+)\s*(ml|cl|l|litros?)\b/i.exec(q);
  if (!m) return undefined;
  const unit = m[2].toLowerCase();
  const n = unit === 'ml' ? parseMl(m[1]) : parseNumber(m[1]);
  if (n === undefined || !Number.isFinite(n) || n <= 0) return undefined;
  const ml = unit === 'ml' ? n : unit === 'cl' ? n * 10 : n * 1000;
  return Math.round(ml);
}

export function cleanBarcode(raw: string): string {
  return raw.replace(/\D/g, '');
}

export interface Classified {
  type: DrinkType;
  variety?: string;
  soft?: boolean;
}

const rx = new Map<string, RegExp>();
/** Busca palabras completas (expresiones regulares) para no confundir "gin" con "ginger". */
function has(hay: string, ...srcs: string[]): boolean {
  return srcs.some((src) => {
    let r = rx.get(src);
    if (!r) rx.set(src, (r = new RegExp(`(^|[^a-z0-9])(${src})([^a-z0-9]|$)`)));
    return r.test(hay);
  });
}

/**
 * Decide la categoría de un producto a partir de las etiquetas de Open Food Facts
 * (p. ej. "en:beers", "en:sparkling-wines") y, si no bastan, del nombre.
 * Espumosos y cavas son variedades de vino, no categorías aparte.
 * Un código de barras no distingue chupitos ni cubatas: los licores se clasifican como Licor.
 */
export function classifyProduct(categoryTags: string[], name: string, abv?: number): Classified {
  const tags = categoryTags.map((t) => t.toLowerCase().replace(/^[a-z]{2}:/, '')).join(' ');
  const text = normalize(name);
  const both = `${tags} ${text}`;

  if (has(tags, 'ciders?', 'sidras?') || (!tags && has(text, 'sidras?'))) return { type: 'sidra' };

  if (has(tags, 'wines?', 'vinos?', 'cavas?', 'champagne', 'prosecco') || (!tags && has(text, 'vino', 'cava', 'rioja', 'crianza', 'tinto', 'rosado'))) {
    if (has(both, 'cavas?')) return { type: 'vino', variety: 'Cava' };
    if (has(both, 'sparkling', 'espumoso', 'champagne', 'prosecco', 'brut')) return { type: 'vino', variety: 'Espumoso' };
    if (has(both, 'rose', 'rosado')) return { type: 'vino', variety: 'Rosado' };
    if (has(both, 'sweet', 'dessert', 'dulce')) return { type: 'vino', variety: 'Dulce' };
    if (has(both, 'fortified', 'sherry', 'jerez', 'oporto', 'generoso', 'port')) return { type: 'vino', variety: 'Generoso' };
    if (has(both, 'red', 'tinto', 'crianza', 'reserva')) return { type: 'vino', variety: 'Tinto' };
    if (has(both, 'white', 'blanco', 'verdejo', 'albari[nñ]o')) return { type: 'vino', variety: 'Blanco' };
    return { type: 'vino' };
  }

  if (has(tags, 'beers?', 'lagers?', 'ales?', 'cervezas?') || (!tags && has(text, 'cerveza', 'beer', 'lager', 'pilsner', 'ipa'))) {
    if (has(both, 'non-alcoholic', 'alcohol-free', 'sin alcohol', '0[.,]0') || abv === 0) return { type: 'cerveza', variety: 'Sin alcohol' };
    if (has(both, 'radler', 'shandy', 'clara')) return { type: 'cerveza', variety: 'Radler' };
    if (has(both, 'ipa', 'india-pale')) return { type: 'cerveza', variety: 'IPA' };
    if (has(both, 'stout', 'porter')) return { type: 'cerveza', variety: 'Stout' };
    if (has(both, 'wheat', 'weiss', 'weizen', 'trigo')) return { type: 'cerveza', variety: 'Trigo' };
    if (has(both, 'pilsner', 'pilsen')) return { type: 'cerveza', variety: 'Pilsner' };
    if (has(both, 'amber', 'tostada', 'dark')) return { type: 'cerveza', variety: 'Tostada' };
    return { type: 'cerveza', variety: 'Lager' };
  }

  // Refrescos, zumos, cafés, lácteos… y agua. Los que declaran alcohol (seltzers) siguen adelante.
  const strong = (abv ?? 0) >= 1 || has(tags.replace(/non-alcoholic[a-z-]*/g, ''), 'alcoholic-beverages', 'spirits?', 'liqueurs?', 'licor(es)?', 'distilled');
  if (!strong && has(tags, 'sodas?', 'colas?', 'soft-drinks', 'carbonated-drinks', 'energy-drinks', 'juices?', 'fruit-juices', 'nectars', 'teas?', 'iced-teas', 'herbal-teas', 'coffees?', 'milks?', 'dairies', 'tonic-water', 'tonics', 'flavou?red-waters')) return { type: 'otros', soft: true };
  if (!strong && has(tags, 'waters', 'spring-waters', 'mineral-waters')) return { type: 'otros', variety: 'Agua' };

  if (has(both, 'cocktails?', 'coctel', 'combinado')) return { type: 'coctel' };

  const spirits: [string, string][] = [
    ['whisk[a-z]*|bourbon|scotch', 'Whisky'],
    ['rums?|ron', 'Ron'],
    ['gins?|ginebra', 'Ginebra'],
    ['vodkas?', 'Vodka'],
    ['tequilas?|mezcal', 'Tequila'],
    ['brand(y|ies)|cognac|co[nñ]ac', 'Brandy'],
    ['pacharan', 'Pacharán'],
    ['anis|aniseed', 'Anís'],
    ['orujo|aguardiente', 'Orujo'],
    ['vermou?th|vermut', 'Vermut'],
    ['cream-liqueurs?|crema|baileys', 'Crema'],
  ];
  for (const [src, variety] of spirits) if (has(both, src)) return { type: 'licor', variety };
  if (has(tags, 'liqueurs?', 'licor(es)?', 'spirits?', 'distilled')) return { type: 'licor', variety: 'Licor' };

  return { type: 'otros' };
}

/** ¿Lata o botella? Según el envase que dice la ficha del producto (o su nombre). Sin datos, undefined. */
export function isCan(packaging: string): boolean | undefined {
  const t = normalize(packaging);
  if (has(t, 'latas?', 'cans?', 'canned', 'canettes?', 'dosen?', 'lattinas?', 'drink-can', 'alumini?um-can', 'metal-can')) return true;
  if (has(t, 'botellas?', 'botellin(es)?', 'tercios?', 'bottles?', 'bouteilles?', 'flasche', 'glass', 'vidrio', 'verre', 'cristal')) return false;
  if (has(t, 'metal', 'alumini?um', 'aluminio')) return true;
  return undefined;
}

export async function lookupBarcode(raw: string): Promise<BarcodeResult> {
  const code = cleanBarcode(raw);
  if (code.length < 8) return { status: 'not-found' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,generic_name,brands,quantity,nutriments,categories_tags,packaging,packaging_tags,packagings`,
      { signal: ctrl.signal },
    );
    if (!res.ok) return { status: res.status === 404 ? 'not-found' : 'error' };
    const json = (await res.json()) as { status?: number; product?: Record<string, any> };
    const p = json.product;
    if (json.status !== 1 || !p) return { status: 'not-found' };
    const n = p.nutriments ?? {};
    const abvRaw = n.alcohol ?? n.alcohol_100g ?? n.alcohol_value;
    const abv = typeof abvRaw === 'number' && abvRaw >= 0 && abvRaw <= 100 ? abvRaw : undefined;
    const brand = String(p.brands ?? '').split(',')[0].trim();
    const product = String(p.product_name ?? '').trim();
    if (!brand && !product) return { status: 'not-found' };
    const tags = Array.isArray(p.categories_tags) ? p.categories_tags.map(String) : [];
    const cls = classifyProduct(tags, `${product} ${String(p.generic_name ?? '')}`, abv);
    return { status: 'found', brand, product, abv, ml: parseQuantity(p.quantity), type: cls.type, variety: cls.variety, soft: cls.soft, can: isCan(`${p.packaging ?? ''} ${Array.isArray(p.packaging_tags) ? p.packaging_tags.join(' ') : ''} ${JSON.stringify(p.packagings ?? '')} ${product} ${p.quantity ?? ''}`) };
  } catch {
    return { status: 'error' };
  } finally {
    clearTimeout(timer);
  }
}
