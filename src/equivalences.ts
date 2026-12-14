// Equivalencias chistosas para los litros totales del Informe de daños.
// Las cifras son aproximadas (consumo diario típico de cada animal o cosa): por eso la tarjeta dice «más o menos».

interface Unit {
  /** Litros que equivalen a una unidad. */
  l: number;
  /** Frase con la unidad: «lo que bebe un periquito en un día». */
  thing: string;
  /** Unidad de tiempo o de cantidad en singular y plural. */
  one: string;
  many: string;
}

// De menor a mayor. Se elige la mayor que cabe en el total, para que el número no sea ridículo.
const UNITS: Unit[] = [
  { l: 0.005, thing: 'lo que bebe un periquito', one: 'día', many: 'días' },
  { l: 0.01, thing: 'lo que bebe un hámster', one: 'día', many: 'días' },
  { l: 0.25, thing: 'lo que bebe un gato', one: 'día', many: 'días' },
  { l: 1, thing: 'lo que bebe un perro', one: 'día', many: 'días' },
  { l: 40, thing: 'lo que bebe un caballo', one: 'día', many: 'días' },
  { l: 80, thing: 'lo que bebe una vaca', one: 'día', many: 'días' },
  { l: 150, thing: 'lo que bebe un elefante', one: 'día', many: 'días' },
  { l: 150, thing: 'lo que bebe un elefante', one: 'semana', many: 'semanas' },
];

const UNIT_FACTOR: Record<string, number> = { semana: 7 };

/** Texto de la equivalencia para un volumen en ml. `null` si no hay volumen que comparar. */
export function equivalence(ml: number): string | null {
  const litres = ml / 1000;
  if (!isFinite(litres) || litres <= 0) return null;
  if (litres < UNITS[0].l) return 'Menos de lo que bebe un periquito en un día.';
  let u = UNITS[0];
  for (const x of UNITS) if (litres >= x.l * (UNIT_FACTOR[x.one] ?? 1)) u = x;
  const per = u.l * (UNIT_FACTOR[u.one] ?? 1);
  const n = Math.max(1, Math.floor(litres / per));
  return `Más o menos ${u.thing} en ${n === 1 ? `1 ${u.one}` : `${n} ${u.many}`}.`;
}

/** «3,4 L» o «850 ml». */
export function litresLabel(ml: number): string {
  if (ml < 1000) return `${Math.round(ml)} ml`;
  const l = ml / 1000;
  return `${l >= 100 ? Math.round(l) : l.toFixed(1).replace('.', ',')} L`;
}
