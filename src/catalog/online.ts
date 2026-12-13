// Búsqueda por nombre en Open Food Facts (base de datos abierta y colaborativa) para cuando algo no está
// en el catálogo de la app. Solo se consulta cuando la persona lo pide; nunca se envía nada más que el texto buscado.
import { classifyProduct, parseQuantity } from '../barcode';
import { normalize } from '../text';
import type { DrinkType } from '../types';
import type { Suggestion } from './index';

/** Categoría que se espera según la tarjeta abierta: chupitos, cubatas y licores comparten «licor». */
function wanted(type: DrinkType): DrinkType | null {
  if (type === 'cerveza' || type === 'vino' || type === 'sidra') return type;
  if (type === 'chupito' || type === 'cubata' || type === 'licor') return 'licor';
  return null;
}

export const canSearchOnline = (type: DrinkType): boolean => wanted(type) !== null;

/** Convierte la respuesta de Open Food Facts en sugerencias de la categoría pedida (pura, se prueba sin red). */
export function parseOnline(json: unknown, type: DrinkType, limit = 8): Suggestion[] {
  const want = wanted(type);
  const products = (json as { products?: unknown })?.products;
  if (!want || !Array.isArray(products)) return [];
  const seen = new Set<string>();
  const out: { s: Suggestion; spain: boolean }[] = [];
  for (const raw of products) {
    const p = raw as Record<string, any>;
    const brand = String(p?.brands ?? '').split(',')[0].trim();
    let product = String(p?.product_name ?? '').trim();
    if (!brand && !product) continue;
    const tags: string[] = Array.isArray(p.categories_tags) ? p.categories_tags.map(String) : [];
    const n = p.nutriments ?? {};
    const abvRaw = n.alcohol ?? n.alcohol_100g ?? n.alcohol_value;
    const abv = typeof abvRaw === 'number' && abvRaw >= 0 && abvRaw <= 100 ? abvRaw : undefined;
    const cls = classifyProduct(tags, `${product} ${String(p.generic_name ?? '')}`, abv);
    const alcoholic = tags.some((t) => /alcoholic-beverages/.test(t));
    const ok = cls.type === want || (want === 'licor' && cls.type === 'otros' && alcoholic);
    if (!ok) continue;
    // «Tequifresi Tequifresi 70cl» → sin repetir la marca delante.
    if (brand && normalize(product).startsWith(normalize(brand))) product = product.slice(brand.length).trim();
    const title = [brand, product].filter(Boolean).join(' ');
    const key = normalize(title);
    if (!title || seen.has(key)) continue;
    seen.add(key);
    const variety = cls.variety ?? (want === 'licor' ? 'Licor' : undefined);
    out.push({
      s: {
        key: `off|${key}`,
        title,
        subtitle: [variety, abv !== undefined ? `${abv} %` : null].filter(Boolean).join(' · ') || undefined,
        // Los mililitros solo para cerveza (una lata o botella es lo que te tomas); un licor de 700 ml no es un chupito.
        fill: { brand, product, variety: variety ?? '', abv, ml: want === 'cerveza' ? parseQuantity(p.quantity) : undefined },
      },
      spain: Array.isArray(p.countries_tags) && p.countries_tags.some((c: unknown) => /spain|espana/.test(String(c))),
    });
  }
  return out
    .sort((a, b) => Number(b.spain) - Number(a.spain))
    .slice(0, limit)
    .map((x) => x.s);
}

export type OnlineResult = { status: 'ok'; hits: Suggestion[] } | { status: 'error' };

export async function searchOnline(query: string, type: DrinkType): Promise<OnlineResult> {
  const q = query.trim();
  if (q.length < 3 || !wanted(type)) return { status: 'ok', hits: [] };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const url =
      'https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=24' +
      '&fields=product_name,generic_name,brands,quantity,nutriments,categories_tags,countries_tags' +
      `&search_terms=${encodeURIComponent(q)}`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return { status: 'error' };
    return { status: 'ok', hits: parseOnline(await res.json(), type) };
  } catch {
    return { status: 'error' };
  } finally {
    clearTimeout(timer);
  }
}
