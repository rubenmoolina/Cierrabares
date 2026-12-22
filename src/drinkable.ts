// Qué se puede apuntar: bebidas con alcohol (y sus versiones «sin» de cerveza, vino y sidra) y agua. Sin dependencias de React Native.
import type { Drink } from './types';
import { normalize } from './text';

type Named = Pick<Drink, 'type' | 'variety'> & Partial<Pick<Drink, 'product' | 'brand'>>;
const nameOf = (d: Named) => normalize([d.brand, d.product, d.variety].filter(Boolean).join(' ')).replace(/[-\s]+/g, ' ').trim();

const WATER_BRANDS = /^(font vella|bezoya|solan de cabras|lanjaron|vichy catalan|veri|mondariz|cabreiroa|fontecelta|evian|aquabona|viladrau|perrier|san pellegrino)\b/;
/** Un vaso de agua. El «Agua de Valencia» no lo es. */
export const isWater = (d: Named): boolean => /^agua( mineral)?( (con|sin) gas)?$/.test(nameOf(d)) || WATER_BRANDS.test(nameOf(d)) || (d.type === 'otros' && normalize(d.variety).trim() === 'agua');

/** Marcas y nombres de refrescos: basta con que empiece así. */
const SODA = /^(coca ?cola|pepsi|fanta|sprite|7 ?up|seven ?up|kas|bitter kas|trina|aquarius|nestea|fuze tea|schweppes|tonica|red ?bull|monster|burn|gaseosa|la casera|refresco|gatorade|powerade|isotonica|bebida (energetica|isotonica)|horchata|batido|zumo|mosto|cacaolat|cola ?cao|nesquik|kombucha|ginger ale|dr pepper|bifrutas|minute maid|don simon naranja)\b/;
/** Infusiones, cafés y demás: solo si el nombre entero es eso («Licor de café» o «Café irlandés» llevan alcohol). */
const HOT = /^((un )?(cafe|te|infusion|poleo|poleo menta|menta poleo|tila|rooibos|manzanilla|chocolate|leche|limonada|soda|zumo|caldo)( (solo|cortado|americano|descafeinado|con leche|con hielo|con miel|caliente|verde|rojo|negro|frio|helado|menta))*)$/;
/** Lo que se reconoce como alcohol dentro de «Otros» sin tener que escribir la graduación. */
const KNOWN = /\b(sake|hidromiel|seltzer|kefir de agua|pulque|chicha|makgeolli|soju|baijiu|aguardiente|licor|vino|cerveza|sidra|cava|vermut|ron|vodka|ginebra|whisky|tequila|mezcal|brandy|orujo|sangria|tinto|rebujito|kalimotxo|calimocho|ponche|queimada|zurracapote|carajillo|punch|spritz|perry|braggot)\b/;

export const ONLY_ALCOHOL = 'eso no lleva alcohol. Aquí solo entran bebidas con alcohol y agua.';

/** Mensaje si no se puede apuntar, o null. */
export function notHere(d: Named & Pick<Drink, 'abv'>): string | null {
  if (isWater(d)) return (d.abv ?? 0) > 0 ? 'El agua no tiene graduación: déjala vacía.' : null;
  if ((d.abv ?? 0) >= 1) return null; // si pone graduación, lleva alcohol
  const name = nameOf(d);
  const sherry = d.type === 'vino' && /^manzanilla/.test(name); // la de Sanlúcar
  if (!sherry && (SODA.test(name) || HOT.test(name))) return 'Eso no lleva alcohol. Aquí solo entran bebidas con alcohol y agua.';
  const hasFree = d.type === 'cerveza' || d.type === 'vino' || d.type === 'sidra';
  if (d.abv !== undefined && !hasFree) return 'Con esa graduación no lleva alcohol. Aquí solo entran bebidas con alcohol y agua.';
  if (d.type === 'otros' && d.abv === undefined && !KNOWN.test(name)) return 'Pon la graduación: aquí solo entran bebidas con alcohol y agua.';
  return null;
}
