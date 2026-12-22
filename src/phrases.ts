// Frases rotatorias del aviso «Añadida». Humor de barra y de cuñado: ácido, cutre, sin ofender a nadie con nombre.
// Van en la segunda línea del aviso; el título («Añadida») siempre dice lo que ha pasado.

export const ADD_PHRASES: string[] = [
  'Apuntada. Tu hígado ya está redactando la queja.',
  'Otra. Esto no lo cuentes en casa.',
  'Anotado. Mañana lo llamarás «cansancio».',
  'Una más y ya, que esto lo dices siempre.',
  'Apuntada. Tu cartera también lo ha notado.',
  'Hecho. El camarero ya se sabe tu nombre.',
  'Vale, pero esta es la última. Seguro.',
  'Guardada. Tu yo de mañana te manda un abrazo.',
  'Una más para la colección de malas ideas.',
  'Apuntada. Tu abuela lo sabe todo.',
  'Registrado. Esto es un sistema de alerta temprana.',
  'Otra caña y el mundo sigue sin arreglarse.',
  'Anotado. Tu nevera está en el mismo punto de vista.',
  'Hecho. Que no se entere el del gimnasio.',
  'Guardada. Todo bajo control, dice el que no controla.',
  'Apuntada. Aquí no juzgamos, solo contamos.',
  'Una menos en la barra, una más en el informe.',
  'Anotado. Eso es lo que tiene la vida social.',
  'Guardada. A este paso el informe pide un anexo.',
  'Apuntada. El cuñado de turno diría «yo controlo».',
  'Hecho. Los números no mienten, tú sí.',
  'Registrada. Mañana, agua y tostada.',
  'Anotada. Esto no es un hábito, es una afición.',
  'Apuntada. La app te quiere, pero te lleva la cuenta.',
  'Guardada. Tranquilo, nadie lleva la cuenta... salvo yo.',
  'Hecho. Cierrabares, el notario de tus excesos.',
  'Anotada. El informe de daños te espera.',
  'Una más. Tu yo de las 8 de la mañana, ya pensando.',
  'Apuntada. Todo es por la cultura del bar.',
  'Guardada. Beber con moderación, decía el cartel.',
  '¿Qué es una caña más para un tigre?',
  'Apuntada. Esto en el informe de daños sale con foto.',
  'Falta y delito: una más. El árbitro eres tú y miras para otro lado.',
  'Pregunta rápida: ¿otra? Respuesta rápida: otra.',
  'Anotada. Tu hígado pide la hoja de reclamaciones.',
  'Guardada. A este ritmo, el informe necesita índice.',
  'Una más y ya es oficial: esto es un patrón.',
  'Apuntada. Nadie sabe cómo has llegado hasta aquí, pero aquí estás.',
  'Hecho. Mañana llamarás «recuperación activa» a quedarte en el sofá.',
  'Anotada. Es la de después de la última.',
  'Guardada. El bar te debe ya una placa en la barra.',
  'Apuntada. Lo que pasa en el bar queda en el informe.',
  'Registrada. Esta app no te juzga, pero lleva libro de cuentas.',
];

/** Al importar una copia: ha entrado algo, ya estaba todo, o no ha entrado nada. */
export const IMPORT_PHRASES: Record<'ok' | 'same' | 'bad', string[]> = {
  ok: [
    'Tu pasado ha vuelto, y viene con sed.',
    'Todo recuperado menos la dignidad, que no venía en el archivo.',
    'Creías que esto se había olvidado. Pues no.',
    'Tu hígado había pedido que esta copia se perdiera.',
    'Todo recuperado. Lo que hiciste aquella noche sigue sin aclararse.',
    'El informe de daños vuelve a estar completo. Enhorabuena, supongo.',
  ],
  same: ['Nada nuevo: esto ya te lo habías bebido.', 'Por mucho que la importes, no te la vuelves a beber.', 'Todo estaba ya aquí. La resaca también.'],
  bad: ['Esto no es una copia, es un posavasos.', 'He mirado dos veces y aquí no hay ni una caña.', 'Ni el camarero entiende esta letra.'],
};

const lastOf = new Map<string[], number>();

/** Una frase al azar de la lista, sin repetir la anterior. */
export function pickPhrase(list: string[], rand: () => number = Math.random): string {
  let i = Math.floor(rand() * list.length);
  if (i === lastOf.get(list)) i = (i + 1) % list.length;
  lastOf.set(list, i);
  return list[i];
}

export const addPhrase = (rand: () => number = Math.random): string => pickPhrase(ADD_PHRASES, rand);
