// Lector del formato compacto en el que está escrito el catálogo (ver docs/CATALOGO.md).
//
//   # Variedad @ Región      cabecera de grupo (la región es opcional; «—» = sin variedad)
//   Marca                    una marca sola
//   Marca: Ref1, Ref2=5.4    marca con referencias; «=» añade la graduación confirmada
//   Marca: *, Ref1           «*» = la marca sola y además sus referencias
import type { CatalogItem, CocktailItem } from './types';

const num = (s: string | undefined): number | undefined => (s !== undefined && s !== '' && Number.isFinite(Number(s)) ? Number(s) : undefined);

export function parseCatalog(text: string): CatalogItem[] {
  const out: CatalogItem[] = [];
  const seen = new Set<string>();
  let variety = '';
  let region: string | undefined;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line[0] === '#') {
      const [v, r] = line.slice(1).split('@').map((x) => x.trim());
      variety = v === '—' ? '' : v;
      region = r || undefined;
      continue;
    }
    const i = line.indexOf(': ');
    const brand = i < 0 ? line : line.slice(0, i);
    const tokens = i < 0 ? ['*'] : line.slice(i + 2).split(', ');
    for (const tok of tokens) {
      const m = /^(.*?)(?:=(\d+(?:\.\d+)?))?$/.exec(tok.trim());
      const product = m && m[1] && m[1] !== '*' ? m[1] : undefined;
      const key = [brand, product, variety, region].join('|').toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ brand, product, variety: variety || undefined, region, abv: num(m?.[2]) });
    }
  }
  return out;
}

/** Cócteles: «Nombre|graduación|ml» por línea. */
export function parseCocktails(text: string): CocktailItem[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [name, abv, ml] = l.split('|');
      return { name, abv: num(abv), ml: num(ml) };
    });
}
