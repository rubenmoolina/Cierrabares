// Cerveza por habitante y año en algunos países europeos, para comparar con lo que apuntas. Sin dependencias de React Native.
// Cifras redondeadas y aproximadas: Kirin Holdings (informes de consumo mundial, 2019-2024) y asociaciones cerveceras.
// Cada fuente cuenta distinto (turistas, hostelería, etc.), así que sirven para tener una idea, no para un debate.
export interface EuropeCountry {
  name: string;
  /** Litros de cerveza por habitante y año. */
  litres: number;
}

export const EUROPE: EuropeCountry[] = [
  { name: 'Chequia', litres: 149 },
  { name: 'Alemania', litres: 99 },
  { name: 'Irlanda', litres: 93 },
  { name: 'España', litres: 89 },
  { name: 'Portugal', litres: 55 },
  { name: 'Francia', litres: 33 },
  { name: 'Italia', litres: 31 },
];

export interface EuropeRow {
  name: string;
  /** Litros en el periodo (lo del país, repartido al ritmo del año). */
  litres: number;
  you?: boolean;
}

export interface EuropeCompare {
  rows: EuropeRow[];
  /** Países a los que superas. */
  beaten: number;
  total: number;
  /** Frase para poner debajo. */
  line: string;
}

/** Compara tus litros del periodo con lo que le tocaría en esos mismos días al ciudadano medio de cada país. */
export function europeCompare(yourLitres: number, days: number): EuropeCompare {
  const d = Math.max(1, days);
  const rows: EuropeRow[] = EUROPE.map((c) => ({ name: c.name, litres: (c.litres * d) / 365 }));
  rows.push({ name: 'Tú', litres: yourLitres, you: true });
  rows.sort((a, b) => b.litres - a.litres);
  const beaten = EUROPE.filter((c) => (c.litres * d) / 365 < yourLitres).length;
  const total = EUROPE.length;
  const above = rows.filter((r) => !r.you && r.litres >= yourLitres).sort((a, b) => a.litres - b.litres)[0];
  let line: string;
  if (beaten === total) line = 'Superas hasta a los checos. Enhorabuena, supongo.';
  else if (beaten === 0) line = `Por debajo de todos, ${above ? `incluso de ${rows.filter((r) => !r.you).slice(-1)[0].name}` : ''}. Tu hígado te da las gracias.`.replace(' , ', ', ');
  else line = `Superas a ${beaten} de ${total} países${above ? `; el siguiente es ${above.name}` : ''}.`;
  return { rows, beaten, total, line };
}
