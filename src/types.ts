// Modelo de datos de la app. Todo el proyecto gira alrededor de `Drink`.

export type DrinkType = 'cerveza' | 'vino' | 'chupito' | 'cubata' | 'coctel' | 'licor' | 'sidra' | 'otros';

export interface Drink {
  id: string;
  type: DrinkType;
  /** Marca o bodega. Puede estar vacío (p. ej. un cóctel de bar). */
  brand: string;
  /** Cerveza: estilo. Vino: tipo. Licor, chupito y cubata: categoría (Ron, Ginebra...). Cóctel: su nombre. */
  variety: string;
  /** Referencia concreta: "Cinco Estrellas", "Crianza", "Añejo". */
  product?: string;
  /** Denominación de origen (vinos). */
  region?: string;
  /** Mezcla de un cubata: "Coca-Cola", "Tónica". */
  mixer?: string;
  /** Nombre del formato elegido: "Tercio", "Copa". */
  format?: string;
  /** Mililitros servidos (en un cubata, mililitros de licor). */
  ml?: number;
  /** Graduación en % vol. */
  abv?: number;
  barcode?: string;
  /** Valoración de 1 a 5. */
  rating?: number;
  place?: string;
  notes?: string;
  /** Fecha en formato AAAA-MM-DD (hora local). */
  date: string;
  /** Marca de tiempo de creación, sirve para ordenar dentro del mismo día. */
  createdAt: number;
}

/** Todas las categorías. Las dos últimas no tienen tarjeta en «Añadir»: se llega a ellas al escanear o cambiando la categoría en la ficha. */
export const DRINK_TYPES: { key: DrinkType; label: string; hint: string }[] = [
  { key: 'cerveza', label: 'Cerveza', hint: 'Elige tu formato' },
  { key: 'vino', label: 'Vino', hint: 'Copa o botella' },
  { key: 'chupito', label: 'Chupito', hint: '¿Otro, en serio?' },
  { key: 'cubata', label: 'Cubata', hint: 'Licor con mezcla' },
  { key: 'coctel', label: 'Cóctel', hint: 'Con nombre propio' },
  { key: 'licor', label: 'Licor', hint: 'Solo o con hielo' },
  { key: 'sidra', label: 'Sidra', hint: 'Culín o botella' },
  { key: 'otros', label: 'Otros', hint: 'Lo que no encaja' },
];

/** Las seis tarjetas de la pantalla «Añadir». */
/** Tarjetas de la pantalla Añadir (seis, fijas). La sidra no tiene tarjeta: se entra desde Vino con un selector dentro de la hoja. */
export const ADD_TYPES = DRINK_TYPES.slice(0, 6);

/** Pares que comparten tarjeta en Añadir: se cambia de uno a otro con un selector en la hoja (la sidra se entra por Vino). */
export const TYPE_PAIRS: Partial<Record<DrinkType, [DrinkType, DrinkType]>> = {
  vino: ['vino', 'sidra'],
  sidra: ['vino', 'sidra'],
};

/** Categoría a efectos de estadísticas: las de bebida y el carajillo, que se añade desde Licor pero cuenta aparte. */
export type StatKind = DrinkType | 'carajillo';

/** Un carajillo es un licor (o un cóctel, que también lo trae) con «carajillo» en el formato, la variedad, la referencia o la marca. Única regla para toda la app: Resumen, compartir, Diario, filtros y Ascómetro. */
export function isCarajillo(d: Pick<Drink, 'type' | 'format' | 'variety' | 'product' | 'brand'>): boolean {
  return (d.type === 'licor' || d.type === 'coctel') && [d.format, d.variety, d.product, d.brand].some((x) => !!x && x.toLowerCase().includes('carajillo'));
}

export const statKind = (d: Pick<Drink, 'type' | 'format' | 'variety' | 'product' | 'brand'>): StatKind => (isCarajillo(d) ? 'carajillo' : d.type);

/** Nombre de una categoría de estadísticas. */
export function kindLabel(k: StatKind): string {
  return k === 'carajillo' ? 'Carajillo' : typeInfo(k).label;
}

/** Icono: el carajillo usa el del licor. */
export const kindIcon = (k: StatKind): DrinkType => (k === 'carajillo' ? 'licor' : k);

export function typeInfo(key: DrinkType) {
  return DRINK_TYPES.find((t) => t.key === key) ?? DRINK_TYPES[0];
}

export function isDrinkType(value: unknown): value is DrinkType {
  return DRINK_TYPES.some((t) => t.key === value);
}

/** Convierte tipos de versiones anteriores (destilado, otro) y de CSV antiguos. */
export function migrateType(value: unknown): DrinkType | null {
  if (isDrinkType(value)) return value;
  if (value === 'destilado' || value === 'otro') return 'licor';
  if (value === 'cóctel') return 'coctel';
  return null;
}

/** Datos guardados con la categoría antigua: la sidra era una variedad de vino y ahora es una categoría. */
export function upgradeType(type: DrinkType, variety: string): { type: DrinkType; variety: string } {
  if (type === 'vino' && variety.trim().toLowerCase() === 'sidra') return { type: 'sidra', variety: '' };
  return { type, variety };
}

export interface FormatOption {
  label: string;
  ml: number;
  /** Cerveza: grifo o botella/lata, para separarlos en la hoja. */
  group?: 'grifo' | 'botella';
}

/** Formatos que ya no se ofrecen pero que pueden estar en bebidas guardadas: siguen contando bien. */
export const LEGACY_FORMATS: Partial<Record<DrinkType, Record<string, number>>> = {
  cerveza: { Doble: 400, Litro: 1000 },
  licor: { Chupito: 40, Copa: 60, Botella: 700 },
};

/** Envases de cerveza de tamaño poco habitual: «Lata 44 cl», «Botella 35,5 cl». Guardan a la vez el envase y la cantidad. */
export type Pack = 'Lata' | 'Botella';
export const packLabel = (pack: Pack, ml: number) => `${pack} ${String(Math.round(ml) / 10).replace('.', ',')} cl`;
export function parsePack(label?: string): { pack: Pack; ml: number } | null {
  const m = /^(Lata|Botella) (\d+(?:,\d)?) cl$/.exec(label ?? '');
  return m ? { pack: m[1] as Pack, ml: Math.round(Number(m[2].replace(',', '.')) * 10) } : null;
}

/** Mililitros de un formato (vigente o antiguo), o undefined si no existe. */
export function formatMl(type: DrinkType, label?: string): number | undefined {
  if (!label) return undefined;
  return FORMATS[type].find((f) => f.label === label)?.ml ?? LEGACY_FORMATS[type]?.[label] ?? (type === 'cerveza' ? parsePack(label)?.ml : undefined);
}

/** Formatos habituales en España. En un cubata, los ml son de licor. */
export const FORMATS: Record<DrinkType, FormatOption[]> = {
  // Primero los formatos habituales en España; las medidas inglesas, al final.
  cerveza: [
    { label: 'Caña', ml: 200, group: 'grifo' },
    { label: 'Copa', ml: 330, group: 'grifo' },
    { label: 'Jarra', ml: 500, group: 'grifo' },
    { label: 'Pinta', ml: 568, group: 'grifo' },
    { label: 'Tercio', ml: 330, group: 'botella' },
    { label: 'Botellín 25', ml: 250, group: 'botella' },
    { label: 'Botellín 22', ml: 220, group: 'botella' },
    { label: 'Biberón 20', ml: 200, group: 'botella' },
    { label: 'Lata 33', ml: 330, group: 'botella' },
    { label: 'Yonkilata 50', ml: 500, group: 'botella' },
    { label: 'Litrona', ml: 1000, group: 'botella' },
  ],
  vino: [
    { label: 'Copa', ml: 150 },
    { label: 'Copa pequeña', ml: 100 },
    { label: 'Botella', ml: 750 },
  ],
  chupito: [{ label: 'Chupito', ml: 40 }],
  cubata: [
    { label: 'Normal', ml: 50 },
    { label: 'Cargado', ml: 70 },
    { label: 'Doble', ml: 100 },
  ],
  coctel: [
    { label: 'Copa pequeña', ml: 120 },
    { label: 'Copa', ml: 200 },
    { label: 'Vaso largo', ml: 300 },
  ],
  licor: [
    { label: 'Copa 50', ml: 50 },
    { label: 'Copa 70', ml: 70 },
    { label: 'Vaso con hielo', ml: 100 },
    { label: 'Carajillo', ml: 40 },
    { label: 'Botella 70 cl', ml: 700 },
    { label: 'Botella 1 L', ml: 1000 },
  ],
  sidra: [
    { label: 'Culín', ml: 100 },
    { label: 'Vaso', ml: 200 },
    { label: 'Botella', ml: 700 },
  ],
  otros: [
    { label: 'Pequeño', ml: 100 },
    { label: 'Normal', ml: 200 },
    { label: 'Grande', ml: 330 },
  ],
};

const CATEGORIES = ['Ron', 'Ginebra', 'Whisky', 'Vodka', 'Tequila', 'Brandy', 'Licor', 'Crema', 'Pacharán', 'Anís', 'Orujo', 'Vermut'];

/** Opciones rápidas del campo "variedad" según el tipo. */
export const VARIETY_CHIPS: Record<DrinkType, string[]> = {
  cerveza: ['Lager', 'Pilsner', 'IPA', 'Trigo', 'Stout', 'Tostada', 'Radler', 'Sin alcohol'],
  vino: ['Tinto', 'Blanco', 'Rosado', 'Espumoso', 'Cava', 'Dulce', 'Generoso'],
  chupito: CATEGORIES,
  cubata: CATEGORIES.slice(0, 7),
  coctel: [],
  licor: ['Carajillo', ...CATEGORIES],
  sidra: ['Natural', 'Nueva expresión', 'Espumosa', 'Sin alcohol'],
  otros: [],
};

export function drinkTitle(d: Drink): string {
  const sameAsBrand = !!d.product && !!d.brand && d.product.trim().toLowerCase() === d.brand.trim().toLowerCase();
  if (isCarajillo(d) && d.brand.trim() && !/carajillo/i.test(d.brand)) return `Carajillo de ${d.brand.trim()}`;
  let t = [d.brand, sameAsBrand ? '' : d.product].filter(Boolean).join(' ');
  if (!t) t = d.variety || typeInfo(d.type).label;
  if (d.type === 'cubata' && d.mixer && !d.mixer.startsWith('Sin mezcla')) t += ` con ${d.mixer}`;
  return t;
}

/** Datos secundarios para mostrar bajo el título. */
export function drinkMeta(d: Drink): string[] {
  const title = drinkTitle(d);
  const out: string[] = [];
  if (d.variety && !title.includes(d.variety)) out.push(d.variety);
  if (d.region) out.push(d.region);
  if (d.format && !title.includes(d.format)) out.push(d.format);
  if (d.abv !== undefined) out.push(`${String(d.abv).replace('.', ',')} %`);
  return out;
}

export function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Formatos de cerveza que salen del grifo; el resto (tercio, botellín, biberón, litro) son botella o lata. */
const BEER_DRAUGHT = ['Caña', 'Copa', 'Jarra', 'Doble', 'Pinta'];
const BEER_BOTTLE = ['Tercio', 'Botellín 25', 'Botellín 22', 'Biberón 20', 'Lata 33', 'Yonkilata 50', 'Litrona', 'Litro', 'Botellín'];

/** Cómo se sirvió una cerveza, deducido del formato (o del código de barras, que implica envase). */
export function beerServe(d: Pick<Drink, 'format' | 'barcode'>): 'grifo' | 'botella' | 'sin' {
  if (d.format && BEER_DRAUGHT.includes(d.format)) return 'grifo';
  if (d.format && (BEER_BOTTLE.includes(d.format) || parsePack(d.format))) return 'botella';
  if (d.barcode) return 'botella';
  return 'sin';
}
