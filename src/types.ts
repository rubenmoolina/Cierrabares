// Modelo de datos de la app. Todo el proyecto gira alrededor de `Drink`.

export type DrinkType = 'cerveza' | 'vino' | 'coctel' | 'destilado' | 'otro';

export interface Drink {
  id: string;
  type: DrinkType;
  /** Marca o bodega (puede estar vacío, p. ej. en un cóctel de bar). */
  brand: string;
  /** Variedad: IPA, Tempranillo, Mojito... */
  variety: string;
  /** Graduación alcohólica en % vol. */
  abv?: number;
  /** Valoración de 1 a 5. */
  rating?: number;
  place?: string;
  notes?: string;
  /** Fecha en formato AAAA-MM-DD (hora local). */
  date: string;
  /** Marca de tiempo de creación, sirve para ordenar dentro del mismo día. */
  createdAt: number;
}

export const DRINK_TYPES: { key: DrinkType; label: string; emoji: string }[] = [
  { key: 'cerveza', label: 'Cerveza', emoji: '🍺' },
  { key: 'vino', label: 'Vino', emoji: '🍷' },
  { key: 'coctel', label: 'Cóctel', emoji: '🍸' },
  { key: 'destilado', label: 'Destilado', emoji: '🥃' },
  { key: 'otro', label: 'Otro', emoji: '🍹' },
];

export function typeInfo(key: DrinkType) {
  return DRINK_TYPES.find((t) => t.key === key) ?? DRINK_TYPES[DRINK_TYPES.length - 1];
}

export function isDrinkType(value: unknown): value is DrinkType {
  return DRINK_TYPES.some((t) => t.key === value);
}

/** Variedades que se sugieren al añadir una bebida nueva. */
export const SUGGESTED_VARIETIES: Record<DrinkType, string[]> = {
  cerveza: ['Rubia', 'IPA', 'Lager', 'Tostada', 'Stout', 'Trigo', 'Sin alcohol'],
  vino: ['Tinto', 'Blanco', 'Rosado', 'Espumoso', 'Cava'],
  coctel: ['Mojito', 'Margarita', 'Gin-tonic', 'Aperol Spritz', 'Negroni', 'Piña colada'],
  destilado: ['Whisky', 'Ron', 'Ginebra', 'Vodka', 'Tequila', 'Licor'],
  otro: ['Sidra', 'Vermut', 'Sangría'],
};

export function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
