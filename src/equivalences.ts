// Equivalencias chistosas para los litros totales del Informe de daños.
// Las cifras son aproximadas (capacidad o consumo típico de cada cosa): por eso la tarjeta dice «más o menos».
// Todo es ficción de barra: ninguna frase habla de personas reales.

interface Unit {
  /** Litros de una unidad. */
  l: number;
  /** Frase según el número de unidades (n ≥ 1). */
  say: (n: number) => string;
}

const x = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

// De menor a mayor. Para cada total se eligen las que dan un número razonable (de 1 a 40) y una de ellas, siempre la misma para el mismo total.
const UNITS: Unit[] = [
  { l: 0.005, say: (n) => `lo que bebe un periquito en ${x(n, 'día', 'días')}` },
  { l: 0.01, say: (n) => `lo que bebe un hámster en ${x(n, 'día', 'días')}` },
  { l: 0.25, say: (n) => `lo que bebe un gato en ${x(n, 'día', 'días')}` },
  { l: 1, say: (n) => `lo que bebe un perro en ${x(n, 'día', 'días')}` },
  { l: 1, say: (n) => `${x(n, 'botella', 'botellas')} de aceite de oliva, pero de las que no se untan` },
  { l: 1.5, say: (n) => `${x(n, 'botella', 'botellas')} de agua de las grandes… sin el agua` },
  { l: 5, say: (n) => `${x(n, 'garrafa', 'garrafas')} de las de la casa del pueblo` },
  { l: 6, say: (n) => `${x(n, 'descarga', 'descargas')} de la cisterna del váter, que a lo mejor te suena` },
  { l: 8, say: (n) => `${x(n, 'depósito', 'depósitos')} de Vespa lleno${n === 1 ? '' : 's'}` },
  { l: 10, say: (n) => `${x(n, 'cubo', 'cubos')} de fregar, hasta arriba` },
  { l: 40, say: (n) => `lo que bebe un caballo en ${x(n, 'día', 'días')}` },
  { l: 50, say: (n) => `${x(n, 'ciclo', 'ciclos')} de lavadora, pero con peor final` },
  { l: 60, say: (n) => `${x(n, 'acuario', 'acuarios')} de los de pecera de dentista` },
  { l: 80, say: (n) => `lo que bebe una vaca en ${x(n, 'día', 'días')}` },
  { l: 150, say: (n) => `${x(n, 'bañera', 'bañeras')} llena${n === 1 ? '' : 's'}, y sin espuma` },
  { l: 150, say: (n) => `lo que bebe un elefante en ${x(n, 'día', 'días')}` },
  { l: 1000, say: (n) => `${x(n, 'piscina hinchable', 'piscinas hinchables')} de las del camping` },
];

/** Texto de la equivalencia para un volumen en ml. `null` si no hay volumen que comparar. */
export function equivalence(ml: number): string | null {
  const litres = ml / 1000;
  if (!isFinite(litres) || litres <= 0) return null;
  if (litres < UNITS[0].l) return 'Menos de lo que bebe un periquito en un día.';
  const fits = UNITS.filter((u) => litres / u.l >= 1 && litres / u.l <= 40);
  // Si el total es enorme y ninguna cabe, la mayor.
  const pool = fits.length ? fits : [UNITS[UNITS.length - 1]];
  // Elección estable: el mismo total da siempre la misma comparación.
  const u = pool[Math.floor(ml) % pool.length];
  const n = Math.max(1, Math.floor(litres / u.l));
  return `Más o menos ${u.say(n)}.`;
}

/** «3,4 L» o «850 ml». */
export function litresLabel(ml: number): string {
  if (ml < 1000) return `${Math.round(ml)} ml`;
  const l = ml / 1000;
  return `${l >= 100 ? Math.round(l) : l.toFixed(1).replace('.', ',')} L`;
}
