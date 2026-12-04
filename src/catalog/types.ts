// Tipos del catálogo de bebidas que se incluye en la app (funciona sin conexión).

export interface CatalogItem {
  /** Marca o bodega: "Mahou", "Marqués de Cáceres", "Barceló". */
  brand: string;
  /** Referencia concreta de la marca: "Cinco Estrellas", "Crianza", "Añejo". */
  product?: string;
  /** Cerveza: estilo (Lager, IPA...). Vino: Tinto, Blanco, Rosado, Espumoso... Licor/chupito: categoría (Ron, Whisky, Ginebra, Pacharán...). */
  variety?: string;
  /** Graduación en % vol. Solo si está confirmada en una fuente fiable; si no, se omite. */
  abv?: number;
  /** Denominación de origen (solo vinos): "Rioja", "Ribera del Duero". */
  region?: string;
}

export interface CocktailItem {
  name: string;
  /** % vol. aproximado de la bebida ya preparada. Omitir si no hay fuente. */
  abv?: number;
  /** Volumen habitual de una copa servida, en ml. */
  ml?: number;
}
