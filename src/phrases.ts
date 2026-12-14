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

let last = -1;

/** Una frase al azar que no repite la anterior. */
export function addPhrase(rand: () => number = Math.random): string {
  let i = Math.floor(rand() * ADD_PHRASES.length);
  if (i === last) i = (i + 1) % ADD_PHRASES.length;
  last = i;
  return ADD_PHRASES[i];
}
