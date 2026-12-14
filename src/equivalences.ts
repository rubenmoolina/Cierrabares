// Equivalencias de humor ácido para los litros totales del Informe de daños.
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
  { l: 0.05, say: (n) => `${x(n, 'escupitajo', 'escupitajos')} de abuelo en la acera` },
  { l: 0.25, say: (n) => `${x(n, 'vaso', 'vasos')} de lo que sale por el desagüe del suelo del bar` },
  { l: 0.5, say: (n) => `${x(n, 'orinal', 'orinales')} de hospital a medias` },
  { l: 1, say: (n) => `${x(n, 'pota', 'potas')} de camarero de Chipiona sin desayunar` },
  { l: 2, say: (n) => `${x(n, 'aperitivo', 'aperitivos')} de tu cuñado, antes de que lleguen las bravas` },
  { l: 5, say: (n) => `${x(n, 'garrafa', 'garrafas')} de mosto de dudosa procedencia` },
  { l: 6, say: (n) => `${x(n, 'descarga', 'descargas')} de la cisterna del baño del bar, el que nadie limpia` },
  { l: 8, say: (n) => `${x(n, 'cubo', 'cubos')} de fregar usado, hasta arriba y gris` },
  { l: 10, say: (n) => `lo que cabe en ${x(n, 'WC', 'WC')} de obra, hasta el borde` },
  { l: 15, say: (n) => `${x(n, 'charco', 'charcos')} de despedida de soltero a las siete de la mañana` },
  { l: 50, say: (n) => `${x(n, 'lavadora', 'lavadoras')} de ropa de albañil, con el agua incluida` },
  { l: 80, say: (n) => `${x(n, 'tanque', 'tanques')} de agua de pasar la fregona por un mercado` },
  { l: 150, say: (n) => `${x(n, 'bañera', 'bañeras')} llena${n === 1 ? '' : 's'} de lo que suelta el friegaplatos del bar` },
  { l: 200, say: (n) => `${x(n, 'baño químico', 'baños químicos')} de festival al tercer día` },
  { l: 1000, say: (n) => `${x(n, 'piscina hinchable', 'piscinas hinchables')} de camping, con niños dentro y sin cloro` },
];

/** Texto de la equivalencia para un volumen en ml. `null` si no hay volumen que comparar. */
export function equivalence(ml: number): string | null {
  const litres = ml / 1000;
  if (!isFinite(litres) || litres <= 0) return null;
  if (litres < UNITS[0].l) return 'Menos de lo que escupe un abuelo en la acera.';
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
