// Validación (pura) del catálogo extra descargado.
import { DRINK_TYPES } from '../types';
import type { DrinkType } from '../types';
import type { ExtraItem } from './index';

const MAX_ITEMS = 3000;
const TYPES = new Set<string>(DRINK_TYPES.map((t) => t.key));
const text = (v: unknown, max = 80): string | undefined => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : undefined);
const num = (v: unknown, lo: number, hi: number): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined);

/** Acepta solo entradas bien formadas (texto corto, números razonables, categoría conocida). El resto se descarta. */
export function validateExtra(json: unknown): ExtraItem[] {
  const items = (json as { items?: unknown })?.items;
  if (!Array.isArray(items)) return [];
  const out: ExtraItem[] = [];
  for (const raw of items.slice(0, MAX_ITEMS)) {
    const r = raw as Record<string, unknown>;
    const type = text(r?.type, 20);
    if (!type || !TYPES.has(type)) continue;
    const item: ExtraItem = {
      type: type as DrinkType,
      brand: text(r.brand),
      product: text(r.product),
      variety: text(r.variety, 40),
      region: text(r.region, 60),
      abv: num(r.abv, 0, 100),
      ml: num(r.ml, 1, 5000),
      name: text(r.name),
    };
    if (type === 'coctel' ? !item.name : !item.brand) continue;
    out.push(item);
  }
  return out;
}
