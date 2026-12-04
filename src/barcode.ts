// Consulta un código de barras en Open Food Facts (base de datos abierta y gratuita).
// Cubre sobre todo latas, botellines y botellas de supermercado.

export type BarcodeResult =
  | { status: 'found'; brand: string; product: string; abv?: number; ml?: number }
  | { status: 'not-found' }
  | { status: 'error' };

/** "33 cl" -> 330, "0,5 l" -> 500, "330 ml" -> 330. */
export function parseQuantity(q: string | undefined): number | undefined {
  if (!q) return undefined;
  const m = /([\d.,]+)\s*(ml|cl|l|litros?)\b/i.exec(q);
  if (!m) return undefined;
  const n = parseFloat(m[1].replace(',', '.'));
  if (!Number.isFinite(n)) return undefined;
  const unit = m[2].toLowerCase();
  const ml = unit === 'ml' ? n : unit === 'cl' ? n * 10 : n * 1000;
  return Math.round(ml);
}

export function cleanBarcode(raw: string): string {
  return raw.replace(/\D/g, '');
}

export async function lookupBarcode(raw: string): Promise<BarcodeResult> {
  const code = cleanBarcode(raw);
  if (code.length < 8) return { status: 'not-found' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,quantity,nutriments`,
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
    return { status: 'found', brand, product, abv, ml: parseQuantity(p.quantity) };
  } catch {
    return { status: 'error' };
  } finally {
    clearTimeout(timer);
  }
}
