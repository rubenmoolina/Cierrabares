// Modelo de datos de la app. Todo el proyecto gira alrededor de `Drink`.

export type DrinkType = 'cerveza' | 'vino' | 'chupito' | 'cubata' | 'coctel' | 'licor';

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

export const DRINK_TYPES: { key: DrinkType; label: string; hint: string }[] = [
  { key: 'cerveza', label: 'Cerveza', hint: 'Caña, tercio, pinta' },
  { key: 'vino', label: 'Vino', hint: 'Copa o botella' },
  { key: 'chupito', label: 'Chupito', hint: 'Un trago corto' },
  { key: 'cubata', label: 'Cubata', hint: 'Licor con mezcla' },
  { key: 'coctel', label: 'Cóctel', hint: 'Combinados de bar' },
  { key: 'licor', label: 'Licor', hint: 'Solo o con hielo' },
];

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

export interface FormatOption {
  label: string;
  ml: number;
}

/** Formatos habituales en España. En un cubata, los ml son de licor. */
export const FORMATS: Record<DrinkType, FormatOption[]> = {
  cerveza: [
    { label: 'Caña', ml: 200 },
    { label: 'Tercio', ml: 330 },
    { label: 'Doble', ml: 400 },
    { label: 'Pinta', ml: 568 },
    { label: 'Litro', ml: 1000 },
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
    { label: 'Chupito', ml: 40 },
    { label: 'Copa', ml: 60 },
    { label: 'Botella', ml: 700 },
  ],
};

const CATEGORIES = ['Ron', 'Ginebra', 'Whisky', 'Vodka', 'Tequila', 'Brandy', 'Licor', 'Crema', 'Pacharán', 'Anís', 'Orujo', 'Vermut'];

/** Opciones rápidas del campo "variedad" según el tipo. */
export const VARIETY_CHIPS: Record<DrinkType, string[]> = {
  cerveza: ['Lager', 'Pilsner', 'IPA', 'Trigo', 'Stout', 'Tostada', 'Radler', 'Sin alcohol'],
  vino: ['Tinto', 'Blanco', 'Rosado', 'Espumoso', 'Cava', 'Dulce', 'Generoso', 'Sidra'],
  chupito: CATEGORIES,
  cubata: CATEGORIES.slice(0, 7),
  coctel: [],
  licor: CATEGORIES,
};

export function drinkTitle(d: Drink): string {
  let t = [d.brand, d.product].filter(Boolean).join(' ');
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
  if (d.format) out.push(d.format);
  if (d.abv !== undefined) out.push(`${String(d.abv).replace('.', ',')} %`);
  return out;
}

export function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
