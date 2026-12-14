// Ascómetro: tarjetas con mote, categoría y chapas que dicen lo que eres a tu manera.
// No premia beber más: cada tarjeta es una pulla. Sin dependencias de React Native.
import { isCarajillo } from './types';
import type { Drink, DrinkType } from './types';
import { drinkMetrics } from './nutrition';
import { normalize } from './text';
import { groupNights, nightOf, timedHour } from './nights';
import { weekdayIndex } from './stats';
import { dateToStr } from './dates';

export type AscoLevel = 'suave' | 'normal' | 'bestia';
export const ASCO_LEVELS: { key: AscoLevel; label: string }[] = [
  { key: 'suave', label: 'Suave' },
  { key: 'normal', label: 'Normal' },
  { key: 'bestia', label: 'Sin piedad' },
];

export interface NightFacts {
  key: string;
  drinks: Drink[];
  n: number;
  by: Record<DrinkType, number>;
  types: number;
  ube: number;
  /** Puntuación interna para el nombre del nivel de la noche (no se enseña). */
  score: number;
  weekday: number;
  /** Horas (0-23) de las bebidas cuya hora se conoce. */
  hours: number[];
  places: Map<string, number>;
}

export interface AscoCard {
  id: string;
  name: string;
  category: string;
  /** Chapas por conseguirla. */
  pts: number;
  scope: 'night' | 'period';
  /** Frases en tres intensidades: suave, normal, sin piedad. {n} = el número que dispara la tarjeta. */
  lines: [string, string, string];
  /** Cómo se consigue, para la colección. */
  hint: string;
}

const MULT: Record<DrinkType, number> = { cerveza: 1, vino: 1, sidra: 1, otros: 1, cubata: 1.15, coctel: 1.1, licor: 1.2, chupito: 1.5 };

export function nightFacts(key: string, drinks: Drink[]): NightFacts {
  const by = { cerveza: 0, vino: 0, chupito: 0, cubata: 0, coctel: 0, licor: 0, sidra: 0, otros: 0 } as Record<DrinkType, number>;
  let ube = 0;
  let weighted = 0;
  const hours: number[] = [];
  const places = new Map<string, number>();
  for (const d of drinks) {
    by[d.type] += 1;
    const u = drinkMetrics(d).ube;
    ube += u;
    weighted += u * MULT[d.type];
    const h = timedHour(d);
    if (h !== null) hours.push(h);
    const pl = d.place?.trim();
    if (pl) places.set(normalize(pl), (places.get(normalize(pl)) ?? 0) + 1);
  }
  const types = Object.values(by).filter((x) => x > 0).length;
  const bonus = 1 + Math.min(0.4, Math.max(0, types - 2) * 0.1);
  const [y, m, d] = key.split('-').map(Number);
  return { key, drinks, n: drinks.length, by, types, ube, score: weighted * 10 * bonus, weekday: weekdayIndex(dateToStr(new Date(y, m - 1, d))), hours, places };
}

/** Nombre de la noche según lo cargada que ha ido. */
export function nightLevel(score: number): string {
  if (score < 30) return 'Calentando';
  if (score < 60) return 'Alegre';
  if (score < 90) return 'Perjudicao';
  if (score < 120) return 'Como una cuba';
  if (score < 200) return 'Vas como estopa';
  return 'Leyenda del suelo del baño';
}

// ---- Tarjetas ----------------------------------------------------------------------------------------------

type Test = (f: NightFacts) => number; // devuelve el número que dispara la tarjeta (0 = no se consigue)
interface Def extends Omit<AscoCard, 'scope'> {
  scope?: 'night' | 'period';
  test?: Test;
  ptest?: (drinks: Drink[]) => number;
}

const L = (s: string, n: string, b: string): [string, string, string] => [s, n, b];
const has = (f: NightFacts, pred: (d: Drink) => boolean) => f.drinks.filter(pred).length;
const fmt = (d: Drink, ...labels: string[]) => !!d.format && labels.includes(d.format);
const text = (d: Drink) => normalize([d.brand, d.product, d.variety, d.format].filter(Boolean).join(' '));
const min = (k: number, x: number) => (x >= k ? x : 0);
const hourIn = (f: NightFacts, a: number, b: number) => f.hours.filter((h) => h >= a && h < b).length;

const NIGHT: Def[] = [
  // Cerveza
  { id: 'cana3', name: 'Tres cañas y a casa (mentira)', category: 'Cerveza', pts: 100, hint: '3 cervezas en una noche', test: (f) => min(3, f.by.cerveza), lines: L('{n} cervezas. Ahí, con calma, como quien no quiere la cosa.', '{n} cervezas y dices que es la última. Te conocemos.', '{n} cervezas: dices «una y me voy» como quien dice «mañana lo dejo».') },
  { id: 'cana6', name: 'Grifo con patas', category: 'Cerveza', pts: 300, hint: '6 cervezas en una noche', test: (f) => min(6, f.by.cerveza), lines: L('{n} cervezas. Tu vejiga ya tiene abono al baño.', '{n} cervezas: el camarero te llama «el de siempre» y no es un piropo.', '{n} cervezas. Ya no bebes cerveza: la procesas.') },
  { id: 'cana10', name: 'Vas como estopa', category: 'Cerveza', pts: 900, hint: '10 cervezas en una noche', test: (f) => min(10, f.by.cerveza), lines: L('{n} cervezas. Vas fino, pero fino de ir ardiendo.', '{n} cervezas: vas como estopa. Estopa mojada, para más inri.', '{n} cervezas y vas como estopa: hueles a vestuario de frontón.') },
  { id: 'cana15', name: 'Cisterna municipal', category: 'Cerveza', pts: 2500, hint: '15 cervezas en una noche', test: (f) => min(15, f.by.cerveza), lines: L('{n} cervezas. Eso ya no es una noche, es una obra pública.', '{n} cervezas: el camión de la cervecería te mira con respeto y miedo.', '{n} cervezas. Te deben una barra con tu nombre y un contenedor de vidrio.') },
  { id: 'litrona', name: 'Litrona en banco de parque', category: 'Formato', pts: 400, hint: 'Una litrona', test: (f) => has(f, (d) => fmt(d, 'Litrona', 'Litro')), lines: L('Una litrona. Nostalgia de los 18, con la espalda de hoy.', 'Litrona: la copa de cristal de toda la vida, y de todo el banco.', 'Litrona. Un litro de cerveza templada y tres amigos que se hacen los dignos.') },
  { id: 'yonki', name: 'Yonkilata de madrugada', category: 'Formato', pts: 300, hint: 'Una yonkilata (lata de 50 cl)', test: (f) => has(f, (d) => fmt(d, 'Yonkilata 50')), lines: L('Una lata de medio litro. Compacta y con mucha personalidad.', 'Yonkilata: la lata con ínfulas de barril.', 'Yonkilata: bebes de una lata de medio litro con la dignidad de quien bebe del grifo.') },
  { id: 'biberon', name: 'Biberón de adulto', category: 'Formato', pts: 200, hint: 'Un biberón (20 cl)', test: (f) => has(f, (d) => fmt(d, 'Biberón 20')), lines: L('Biberón. Pequeñito, pero suma.', 'Un biberón: a tu edad, te lo permitimos.', 'Biberón de cerveza. Sigues con la teta, pero de la buena.') },
  { id: 'lata3', name: 'Latero de guardia', category: 'Formato', pts: 200, hint: '3 latas en una noche', test: (f) => min(3, has(f, (d) => fmt(d, 'Lata 33', 'Yonkilata 50'))), lines: L('{n} latas. Práctico, discreto y sin vaso que lavar.', '{n} latas: el sonido de abrir otra ya es tu himno.', '{n} latas aplastadas contra tu frente de héroe.') },
  // Cubata
  { id: 'cub3', name: 'Un cubata más y me voy', category: 'Cubata', pts: 200, hint: '3 cubatas en una noche', test: (f) => min(3, f.by.cubata), lines: L('{n} cubatas. Todo bajo control, ¿verdad?', '{n} cubatas: «el último» ya lo has dicho dos veces.', '{n} cubatas: tu «el último» tiene menos valor que un billete de Monopoly.') },
  { id: 'cub5', name: 'La llave no entra', category: 'Cubata', pts: 700, hint: '5 cubatas en una noche', test: (f) => min(5, f.by.cubata), lines: L('{n} cubatas. Ojo con la cerradura, que es de las que se resisten.', '{n} cubatas: no aciertas a meter la llave y has despertao a tu madre.', '{n} cubatas: no atinas con la llave, cabrón, y has despertao a tu madre y a la vecina.') },
  { id: 'cub10', name: 'Hueles a meao', category: 'Cubata', pts: 1500, hint: '10 cubatas en una noche', test: (f) => min(10, f.by.cubata), lines: L('{n} cubatas. Hay noches que se huelen desde el portal.', '{n} cubatas: hueles a meao. A meao de callejón, además.', '{n} cubatas: hueles a meao y a bar de a euro, y lo peor es que te sientes poeta.') },
  { id: 'cub15', name: 'Garrafón con patas', category: 'Cubata', pts: 4000, hint: '15 cubatas en una noche', test: (f) => min(15, f.by.cubata), lines: L('{n} cubatas. Cuéntanos tu secreto, o ve a urgencias.', '{n} cubatas: eres un garrafón con patas y poca vergüenza.', '{n} cubatas. Ni el hielo ha sobrevivido; tú, de milagro.') },
  { id: 'cargado3', name: 'Cargadito de querer', category: 'Cubata', pts: 400, hint: '3 cubatas «Cargado» o «Doble»', test: (f) => min(3, has(f, (d) => d.type === 'cubata' && fmt(d, 'Cargado', 'Doble'))), lines: L('{n} cubatas bien cargados. Generoso el camarero.', '{n} cubatas cargados: el hielo es solo decoración.', '{n} cubatas con más licor que refresco: eso no es un cubata, es una amenaza.') },
  { id: 'redbull', name: 'Corazón en modo Fórmula 1', category: 'Mezcla', pts: 500, hint: '2 bebidas con Red Bull', test: (f) => min(2, has(f, (d) => normalize(d.mixer ?? '').includes('red bull'))), lines: L('Red Bull con alcohol. Tu corazón pide una pausa en boxes.', '{n} con Red Bull: ni duermes ni dejas dormir.', '{n} con Red Bull: bailas como un robot con tos y crees que eres un DJ.') },
  { id: 'gintonic', name: 'Gintonic de sobremesa pretenciosa', category: 'Cubata', pts: 300, hint: '3 gintonics en una noche', test: (f) => min(3, has(f, (d) => d.type === 'cubata' && normalize(d.variety) === 'ginebra' && normalize(d.mixer ?? '').includes('tonica'))), lines: L('{n} gintonics. Con rodaja de pepino, claro.', '{n} gintonics: ya sabes diferenciar la ginebra, pero no hablar bajo.', '{n} gintonics. Hablas de botánicos y aún no sabes en qué calle estás.') },
  { id: 'calimocho', name: 'Calimocho de manual', category: 'Mezcla', pts: 400, hint: 'Vino y cubata de cola en la misma noche', test: (f) => (f.by.vino > 0 && has(f, (d) => d.type === 'cubata' && normalize(d.mixer ?? '').includes('cola')) > 0 ? f.by.vino : 0), lines: L('Vino y cola en la misma noche. Casi un clásico.', 'Vino y cola: el calimocho te llama aunque no lo pidas.', 'Vino y cola: tienes más mezcla que un camión de reciclaje.') },
  // Chupitos
  { id: 'shot3', name: 'Ronda del camarero', category: 'Chupito', pts: 300, hint: '3 chupitos en una noche', test: (f) => min(3, f.by.chupito), lines: L('{n} chupitos. Brindis de turno.', '{n} chupitos: «uno pa cada» y se acabó la cordura.', '{n} chupitos: ya no pides, te los ponen por no oírte.') },
  { id: 'shot6', name: 'Cierra el garito', category: 'Chupito', pts: 900, hint: '6 chupitos en una noche', test: (f) => min(6, f.by.chupito), lines: L('{n} chupitos. Esa canción que suena es tu cuenta atrás.', '{n} chupitos: el dueño ya baja la persiana contigo dentro.', '{n} chupitos: te has hecho amigo del suelo y del que friega.') },
  { id: 'shot10', name: 'Hígado en huelga', category: 'Chupito', pts: 3000, hint: '10 chupitos en una noche', test: (f) => min(10, f.by.chupito), lines: L('{n} chupitos. Hay límites, y los has leído en diagonal.', '{n} chupitos: tu hígado ha convocado huelga general.', '{n} chupitos: tu hígado ya ha pedido el finiquito y un abogado.') },
  // Mezcla
  { id: 'tri', name: 'El triángulo de las Bermudas', category: 'Mezcla', pts: 500, hint: 'Cerveza, cubata y chupito la misma noche', test: (f) => (f.by.cerveza > 0 && f.by.cubata > 0 && f.by.chupito > 0 ? f.n : 0), lines: L('Cerveza, cubata y chupito. Tres caminos, una sola mañana.', 'Cerveza, cubata y chupito: lo que entra no sale (bien).', 'Cerveza, cubata y chupito: tu estómago ha pedido el traslado.') },
  { id: 'mix4', name: 'Cóctel de decisiones', category: 'Mezcla', pts: 800, hint: '4 tipos de bebida distintos en una noche', test: (f) => min(4, f.types), lines: L('{n} tipos de bebida. Variedad, que no falte.', '{n} tipos de bebida: el que mezcla, ya sabe lo que le espera.', '{n} tipos de bebida: tu estómago es una coctelería sin camarero.') },
  { id: 'mix5', name: 'Mezcla de la perdición', category: 'Mezcla', pts: 1800, hint: '5 tipos de bebida distintos en una noche', test: (f) => min(5, f.types), lines: L('{n} tipos de bebida. Mañana se negocia con el cuerpo.', '{n} tipos de bebida: has probado de todo menos la prudencia.', '{n} tipos de bebida: eres un laboratorio sin supervisión.') },
  // Vino y vermut
  { id: 'vino3', name: 'Sumiller de barra', category: 'Vino', pts: 200, hint: '3 copas de vino en una noche', test: (f) => min(3, f.by.vino), lines: L('{n} copas. Boca de uva, cabeza fresca.', '{n} copas: hablas de «taninos» sin saber qué son.', '{n} copas: ya hueles el vino por teléfono.') },
  { id: 'botella', name: 'Botella para ti solo', category: 'Vino', pts: 600, hint: 'Una botella de vino', test: (f) => has(f, (d) => d.type === 'vino' && fmt(d, 'Botella')), lines: L('Una botella entera. Eso es compromiso.', 'Una botella entera: «es para compartir», dijiste.', 'Una botella entera: nadie te la ha visto compartir, ni siquiera con el vaso.') },
  { id: 'vermut', name: 'Vermú-tazo', category: 'Vino', pts: 200, hint: '2 vermuts en una noche', test: (f) => min(2, has(f, (d) => text(d).includes('vermut'))), lines: L('{n} vermuts. Aperitivo de domingo y cabeza en las nubes.', '{n} vermuts: la aceituna se ha convertido en tu cena.', '{n} vermuts y una sobremesa que dura hasta el telediario del lunes.') },
  // Licor
  { id: 'caraj', name: 'Carajillo de las once', category: 'Licor', pts: 100, hint: 'Un carajillo', test: (f) => has(f, isCarajillo), lines: L('Un carajillo. Café con ínfulas.', 'Carajillo: desayunas como un obrero de los de antes.', 'Carajillo: el café sin culpa, con la culpa en el vaso de al lado.') },
  { id: 'caraj3', name: 'Diésel de barra', category: 'Licor', pts: 400, hint: '3 carajillos en una noche', test: (f) => min(3, has(f, isCarajillo)), lines: L('{n} carajillos. Combustible fiable.', '{n} carajillos: tu sangre es café con ginebra y tú, tan fresco.', '{n} carajillos: no necesitas despertarte, necesitas un mecánico.') },
  { id: 'botellalic', name: 'La botella entera', category: 'Licor', pts: 1500, hint: 'Una botella de licor', test: (f) => has(f, (d) => d.type === 'licor' && fmt(d, 'Botella 70 cl', 'Botella 1 L', 'Botella')), lines: L('Una botella de licor. Para compartir, esperemos.', 'Una botella de licor: aquí no se comparte nada.', 'Una botella de licor entera: eso no es una copa, es una declaración de intenciones.') },
  { id: 'digestivo', name: 'Digestivo de pueblo', category: 'Licor', pts: 300, hint: '2 orujos, anís o pacharanes', test: (f) => min(2, has(f, (d) => ['orujo', 'anis', 'pacharan'].includes(normalize(d.variety)))), lines: L('{n} digestivos. La comida ha sido larga, ¿verdad?', '{n} digestivos: te lo ha puesto el hostelero sin preguntarte.', '{n} digestivos: ya no digieres, ahora negocias con la comida.') },
  // Horario
  { id: 'madruga', name: 'Cierrabares de verdad', category: 'Horario', pts: 800, hint: 'Apuntar algo entre las 4:00 y las 6:00', test: (f) => hourIn(f, 4, 6), lines: L('Bebida a las 4 o a las 5. Cierrabares con título.', 'Entre las 4 y las 6: aquí ya solo quedáis tú, el gato y el camarero.', 'Entre las 4 y las 6: ya no es de noche, es el desayuno del que no se acostó.') },
  { id: 'aftera', name: 'Ya es mañana', category: 'Horario', pts: 400, hint: 'Apuntar algo entre las 2:00 y las 4:00', test: (f) => hourIn(f, 2, 4), lines: L('Más allá de las 2 de la madrugada. Se alarga la cosa.', 'Pasadas las 2: lo bueno ocurre ahora, o eso crees.', 'Pasadas las 2: lo que se pide a esta hora no se pide, se confiesa.') },
  { id: 'almuerzo', name: 'Cerveza con tostada', category: 'Horario', pts: 300, hint: 'Apuntar algo entre las 7:00 y las 12:00', test: (f) => hourIn(f, 7, 12), lines: L('Una antes del mediodía. Plan de almuerzo.', 'Alcohol antes de las 12: la tostada se lo pensará.', 'Alcohol antes del mediodía: es martes de resaca emocional.') },
  { id: 'tardeo', name: 'Tardeo de manual', category: 'Horario', pts: 200, hint: '3 bebidas apuntadas entre las 17:00 y las 21:00', test: (f) => min(3, hourIn(f, 17, 21)), lines: L('{n} en el tardeo. Sol, terraza y buen rollo.', '{n} en el tardeo: ya vas calentito para la noche.', '{n} en el tardeo: la noche aún no ha empezado y tú ya has gastado tu cupo de dignidad.') },
  { id: 'sabado', name: 'Sábado sabadete', category: 'Calendario', pts: 300, hint: '5 bebidas en la noche del sábado', test: (f) => (f.weekday === 5 ? min(5, f.n) : 0), lines: L('Noche del sábado y {n} bebidas. Lo normal.', 'Sábado noche, {n} bebidas: el calendario te da la razón.', 'Sábado: {n} bebidas y la certeza de que el domingo serás un trapo.') },
  { id: 'lunes', name: 'Lunes de resistencia', category: 'Calendario', pts: 500, hint: '3 bebidas en un lunes', test: (f) => (f.weekday === 0 ? min(3, f.n) : 0), lines: L('Lunes con {n} bebidas. Valiente.', 'Lunes con {n} bebidas: el despertador ya te odia.', 'Lunes con {n} bebidas: el martes llegará con una citación.') },
  { id: 'miercoles', name: 'Miércoles universitario', category: 'Calendario', pts: 400, hint: '5 bebidas en un miércoles', test: (f) => (f.weekday === 2 ? min(5, f.n) : 0), lines: L('Miércoles con {n} bebidas. Aún tienes la cabeza de estudiante.', 'Miércoles con {n} bebidas: mañana no existes.', 'Miércoles con {n} bebidas: tu agenda del jueves ha dejado de leerse sola.') },
  // Lugares
  { id: 'silla', name: 'Silla con tu nombre', category: 'Lugar', pts: 400, hint: '5 bebidas en el mismo sitio en una noche', test: (f) => min(5, Math.max(0, ...f.places.values())), lines: L('{n} en el mismo sitio. Ya te saben el pedido.', '{n} en el mismo bar: tienes silla propia y deuda de simpatía.', '{n} en el mismo bar: el dueño te manda el cumpleaños y la factura.') },
  { id: 'ruta', name: 'Camino de Santiago etílico', category: 'Lugar', pts: 500, hint: '3 sitios distintos en una noche', test: (f) => min(3, f.places.size), lines: L('{n} sitios en una noche. Ruta bien planificada.', '{n} sitios: de bar en bar y tiro porque me lleva la corriente.', '{n} sitios: has hecho más kilómetros que el reparto del súper.') },
  // Volumen
  { id: 'ube8', name: 'Dosis de caballo', category: 'Volumen', pts: 1500, hint: '8 UBE en una noche', test: (f) => (f.ube >= 8 ? Math.round(f.ube) : 0), lines: L('≈ {n} UBE. Más de lo que aconseja la prudencia.', '≈ {n} UBE: eso es una cantidad con la que se tira un caballo.', '≈ {n} UBE: tu hígado ha pedido una fotocopia del contrato.') },
  { id: 'ube12', name: 'Esto ya es una intervención', category: 'Volumen', pts: 3500, hint: '12 UBE en una noche', test: (f) => (f.ube >= 12 ? Math.round(f.ube) : 0), lines: L('≈ {n} UBE. Cuídate, de verdad.', '≈ {n} UBE: tus amigos están a punto de llamar a tu madre.', '≈ {n} UBE: ni el camarero te lo apunta, por si acaso.') },
  { id: 'ube20', name: 'Leyenda del suelo del baño', category: 'Volumen', pts: 9000, hint: '20 UBE en una noche', test: (f) => (f.ube >= 20 ? Math.round(f.ube) : 0), lines: L('≈ {n} UBE. Esto no es un juego: descansa y bebe agua.', '≈ {n} UBE: ya eres leyenda urbana y expediente médico.', '≈ {n} UBE: pasas a la historia de los suelos de baño de tu barrio.') },

  // Horario: la madrugada manda
  { id: 'ex', name: 'No llames a tu ex', category: 'Horario', pts: 300, hint: '4 bebidas o más en una noche, con alguna entre las 00:00 y las 6:00', test: (f) => (f.n >= 4 && hourIn(f, 0, 6) >= 1 ? f.n : 0), lines: L('{n} bebidas y ya es de madrugada. Deja el móvil en la mesa y no le escribas.', '{n} bebidas y ya pasa de la medianoche: suelta el móvil, no llames a tu ex.', '{n} bebidas de madrugada y el dedo ya está buscando su nombre en los contactos. NO LLAMES A TU EX.') },
  // Easter eggs: fechas señaladas, agua, casa de la madre, desayunos de obrero
  { id: 'nochebuena', name: 'Cuñado oficial', category: 'Calendario', pts: 300, hint: 'Nochebuena con 3 bebidas o más', test: (f) => (f.key.endsWith('-12-24') ? min(3, f.n) : 0), lines: L('{n} bebidas en Nochebuena. Y el turrón, intacto.', '{n} bebidas en Nochebuena: ya has explicado cómo arreglar el país.', '{n} bebidas en Nochebuena: «yo lo haría de otra manera», y te quedas tan ancho.') },
  { id: 'nochevieja', name: 'Uvas con cava', category: 'Calendario', pts: 300, hint: 'Nochevieja con 3 bebidas o más', test: (f) => (f.key.endsWith('-12-31') ? min(3, f.n) : 0), lines: L('{n} bebidas en Nochevieja. Con las uvas, bien.', '{n} bebidas en Nochevieja: las uvas, las justas; el cava, a morro.', '{n} bebidas en Nochevieja: te comes las uvas y las del vecino.') },
  { id: 'anonuevo', name: 'Año nuevo, hígado viejo', category: 'Calendario', pts: 200, hint: 'Una bebida de madrugada del 1 de enero', test: (f) => (f.key.endsWith('-12-31') && f.drinks.some((d) => d.date.endsWith('-01-01') && (timedHour(d) ?? 99) < 6) ? 1 : 0), lines: L('Brindando ya en el año nuevo.', 'Año nuevo: propósito de dejarlo, aplazado a las 6 de la mañana.', 'Año nuevo y mismo hígado: el propósito de enero ha durado cinco minutos.') },
  { id: 'sanfermin', name: 'Chupinazo con patas', category: 'Calendario', pts: 300, hint: 'Del 6 al 14 de julio con 3 bebidas o más', test: (f) => { const [, m, dd] = f.key.split('-').map(Number); return m === 7 && dd >= 6 && dd <= 14 ? min(3, f.n) : 0; }, lines: L('{n} bebidas en plenas fiestas. Pañuelico al cuello.', '{n} bebidas en San Fermín: vas de blanco y de rojo, y el blanco ya no es blanco.', '{n} bebidas en San Fermín: el blanco de tu camisa es un recuerdo.') },
  { id: 'supersticion', name: 'Qué mala suerte, hijo', category: 'Calendario', pts: 150, hint: 'Beber un martes 13 o un viernes 13', test: (f) => { const dd = Number(f.key.split('-')[2]); return dd === 13 && (f.weekday === 1 || f.weekday === 4) ? 1 : 0; }, lines: L('Un día 13 de la mala suerte. Cuidado con la escalera.', 'Martes o viernes 13: no pasa nada, salvo que lo sueltes en el bar.', 'Martes o viernes 13: ni la sal derramada te salva, sal con cuidado.') },
  { id: 'agua', name: 'Tu abuela está orgullosa', category: 'Horario', pts: 100, hint: 'Apuntar un agua', test: (f) => has(f, (d) => d.type === 'otros' && /\bagua\b/.test(text(d))), lines: L('Un agua. Tu abuela lo sabe y está orgullosa.', 'Un agua: hoy, por fin, has hecho caso a alguien.', 'Un agua. Apúntatelo en la nevera, que no pasa casi nunca.') },
  { id: 'madre', name: 'Hijo ejemplar', category: 'Lugar', pts: 150, hint: 'Poner «casa de mi madre» como lugar', test: (f) => [...f.places.keys()].some((k) => /casa de (mi madre|mama|mi mama|mis padres)/.test(k)) ? 1 : 0, lines: L('En casa de tu madre. Seguro que ha puesto tortilla.', 'En casa de tu madre: la bebida más peligrosa es la que te sirve ella.', 'En casa de tu madre y bebiendo: ya sabes lo que te va a decir mañana.') },
  { id: 'obrero', name: 'Desayuno de obrero', category: 'Horario', pts: 150, hint: 'Un carajillo antes de las 10:00', test: (f) => f.drinks.filter((d) => isCarajillo(d) && (timedHour(d) ?? 99) >= 6 && (timedHour(d) ?? 99) < 10).length, lines: L('Carajillo de buena mañana. Hay quien madruga.', 'Carajillo antes de las 10: el que madruga, Dios le ayuda; o no.', 'Carajillo antes de las 10: de obra, de bar o de perdido.') },
  { id: 'turno', name: 'Cambio de turno', category: 'Licor', pts: 150, hint: 'Una litrona y un carajillo el mismo día', test: (f) => (has(f, (d) => fmt(d, 'Litrona', 'Litro')) > 0 && has(f, isCarajillo) > 0 ? 1 : 0), lines: L('Litrona y carajillo en el mismo día. Qué combinación.', 'Litrona y carajillo: empiezas por el principio y acabas por el final.', 'Litrona y carajillo: eso no es una noche, es un turno doble.') },
];

const PERIOD: Def[] = [
  { id: 'placa', name: 'Te han puesto una placa', category: 'Lugar', pts: 500, scope: 'period', hint: '10 noches en el mismo sitio', ptest: (ds) => min(10, topPlaceNights(ds)), lines: L('{n} noches en el mismo sitio. Eres de la casa.', '{n} noches en el mismo bar: tienes taburete propio y deuda de aceitunas.', '{n} noches en el mismo bar: te van a poner una placa. O una orden de alejamiento.') } as Def,
  { id: 'cien', name: 'Centenario', category: 'Constancia', pts: 1000, scope: 'period', hint: '100 bebidas en el periodo', ptest: (ds) => min(100, ds.length), lines: L('{n} bebidas apuntadas. Se dice pronto.', '{n} bebidas apuntadas: la app ya te conoce mejor que tu madre.', '{n} bebidas apuntadas: ¿y si les damos un respiro al hígado y a la app?') } as Def,
  { id: 'racha3', name: 'Tres días seguidos', category: 'Constancia', pts: 400, scope: 'period', hint: '3 días seguidos con bebida', ptest: (ds) => min(3, longestStreak(ds)), lines: L('{n} días seguidos. Un buen ritmo, ¿no?', '{n} días seguidos: ya no sales, ya fichas.', '{n} días seguidos: tu hígado pregunta si tienes plan B.') } as Def,
  { id: 'racha7', name: 'Siete de siete', category: 'Constancia', pts: 1500, scope: 'period', hint: '7 días seguidos con bebida', ptest: (ds) => min(7, longestStreak(ds)), lines: L('{n} días seguidos. Una semana entera, cuidado.', '{n} días seguidos: ni Dios descansó tanto de la cosa.', '{n} días seguidos: tu hígado ya ha pedido tu baja voluntaria.') } as Def,
  { id: 'finde', name: 'Finde sin descanso', category: 'Calendario', pts: 300, scope: 'period', hint: 'Viernes, sábado y domingo con bebida', ptest: (ds) => (fullWeekend(ds) ? 3 : 0), lines: L('Viernes, sábado y domingo. Un finde completo.', 'Viernes, sábado y domingo: finde completo, hígado sin finde.', 'Viernes, sábado y domingo: el lunes te va a mirar mal, y con razón.') } as Def,
  { id: 'fiel', name: 'Casado con la marca', category: 'Marca', pts: 600, scope: 'period', hint: 'Una misma marca 10 veces', ptest: (ds) => min(10, topBrandCount(ds)), lines: L('{n} veces la misma marca. Fidelidad de las buenas.', '{n} veces la misma marca: con tu pareja no eres tan constante.', '{n} veces la misma marca: la marca debería pagarte los hijos.') } as Def,
  { id: 'probador', name: 'Probador oficial de barra', category: 'Marca', pts: 300, scope: 'period', hint: '8 marcas distintas', ptest: (ds) => min(8, new Set(ds.map((d) => normalize(d.brand)).filter(Boolean)).size), lines: L('{n} marcas distintas. Paladar curioso.', '{n} marcas distintas: curiosidad o desesperación, tú sabrás.', '{n} marcas distintas: no tienes gusto, tienes colección.') } as Def,
  { id: 'abonado', name: 'Abonado a la barra', category: 'Constancia', pts: 2000, scope: 'period', hint: '50 bebidas en el periodo', ptest: (ds) => min(50, ds.length), lines: L('{n} bebidas en el periodo. Hay constancia.', '{n} bebidas: la barra te ha puesto un carnet de socio.', '{n} bebidas: el bar nombra una tapa en tu honor, la de las aceitunas tristes.') } as Def,
];

for (const d of NIGHT) d.scope = 'night';
// Cuesta llegar arriba: las tarjetas valen la mitad (redondeado a 50).
for (const d of [...NIGHT, ...PERIOD]) d.pts = Math.max(50, Math.round((d.pts * 0.5) / 50) * 50);
export const ALL_CARDS: AscoCard[] = [...NIGHT, ...PERIOD].map(({ test: _t, ptest: _p, ...c }) => c as AscoCard);

function longestStreak(ds: Drink[]): number {
  const days = [...new Set(ds.map(nightOf))].sort();
  let best = 0;
  let cur = 0;
  let prev = '';
  for (const k of days) {
    if (prev) {
      const [y, m, d] = prev.split('-').map(Number);
      cur = dateToStr(new Date(y, m - 1, d + 1)) === k ? cur + 1 : 1;
    } else cur = 1;
    best = Math.max(best, cur);
    prev = k;
  }
  return best;
}

function fullWeekend(ds: Drink[]): boolean {
  const nights = new Set(ds.map(nightOf));
  for (const k of nights) {
    const [y, m, d] = k.split('-').map(Number);
    if (new Date(y, m - 1, d).getDay() !== 5) continue;
    const sat = dateToStr(new Date(y, m - 1, d + 1));
    const sun = dateToStr(new Date(y, m - 1, d + 2));
    if (nights.has(sat) && nights.has(sun)) return true;
  }
  return false;
}

function topPlaceNights(ds: Drink[]): number {
  const m = new Map<string, Set<string>>();
  for (const d of ds) {
    const k = normalize(d.place ?? '');
    if (!k) continue;
    if (!m.has(k)) m.set(k, new Set());
    m.get(k)!.add(nightOf(d));
  }
  return Math.max(0, ...[...m.values()].map((v) => v.size));
}

function topBrandCount(ds: Drink[]): number {
  const m = new Map<string, number>();
  for (const d of ds) {
    const k = normalize(d.brand);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return Math.max(0, ...m.values());
}

export interface EarnedCard {
  card: AscoCard;
  /** Número que dispara la tarjeta ({n} en la frase). */
  n: number;
  /** Noche en la que se ganó (las de periodo, no tienen). */
  night?: string;
}

export function cardsForNight(f: NightFacts): EarnedCard[] {
  const out: EarnedCard[] = [];
  for (const def of NIGHT) {
    const n = def.test!(f);
    if (n > 0) out.push({ card: def as AscoCard, n, night: f.key });
  }
  return out;
}

export function cardsForPeriod(drinks: Drink[]): EarnedCard[] {
  const out: EarnedCard[] = [];
  for (const def of PERIOD) {
    const n = def.ptest!(drinks);
    if (n > 0) out.push({ card: def as AscoCard, n });
  }
  return out;
}

const CARING = [' Agua y a casa.', ' Agua y a casa.', ' Agua y a casa, campeón.'];
const LV = { suave: 0, normal: 1, bestia: 2 } as const;

/** Frase de la tarjeta según la intensidad elegida; en las muy altas termina con un «agua y a casa». */
export function lineFor(e: EarnedCard, level: AscoLevel): string {
  const i = LV[level];
  const base = e.card.lines[i].replace('{n}', String(e.n));
  return e.card.pts >= 750 ? base + CARING[i] : base;
}

export function formatPts(n: number): string {
  return n.toLocaleString('es-ES');
}

export interface AscoSummary {
  /** chapas totales: suma de todas las tarjetas conseguidas. */
  points: number;
  nights: { key: string; facts: NightFacts; level: string; cards: EarnedCard[] }[];
  periodCards: EarnedCard[];
  /** Tarjetas agrupadas: id → veces conseguida. */
  tally: { card: AscoCard; times: number; sample: EarnedCard }[];
  worst: { key: string; level: string; ube: number } | null;
  top: EarnedCard | null;
}

export function summarize(drinks: Drink[]): AscoSummary {
  const nights = [...groupNights(drinks).entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, ds]) => {
      const facts = nightFacts(key, ds);
      return { key, facts, level: nightLevel(facts.score), cards: cardsForNight(facts) };
    });
  const periodCards = cardsForPeriod(drinks);
  const all = [...nights.flatMap((n) => n.cards), ...periodCards];
  const map = new Map<string, { card: AscoCard; times: number; sample: EarnedCard }>();
  for (const e of all) {
    const cur = map.get(e.card.id);
    if (cur) {
      cur.times += 1;
      if (e.n > cur.sample.n) cur.sample = e;
    } else map.set(e.card.id, { card: e.card, times: 1, sample: e });
  }
  const tally = [...map.values()].sort((a, b) => b.card.pts - a.card.pts || b.times - a.times);
  const worstN = nights.reduce<(typeof nights)[number] | null>((b, n) => (!b || n.facts.score > b.facts.score ? n : b), null);
  return {
    points: all.reduce((a, e) => a + e.card.pts, 0),
    nights,
    periodCards,
    tally,
    worst: worstN ? { key: worstN.key, level: worstN.level, ube: worstN.facts.ube } : null,
    top: tally[0]?.sample ?? null,
  };
}

/** Tarjetas de la noche que aún no se habían avisado. `seen` guarda «noche:id». */
export function freshCards(drinks: Drink[], night: string, seen: string[]): EarnedCard[] {
  const ds = drinks.filter((d) => nightOf(d) === night);
  if (ds.length === 0) return [];
  return cardsForNight(nightFacts(night, ds))
    .filter((e) => !seen.includes(`${night}:${e.card.id}`))
    .sort((a, b) => b.card.pts - a.card.pts);
}

/**
 * Deja en `seen` solo las tarjetas que la noche todavía tiene. Si borras bebidas (o todo) y las vuelves a apuntar,
 * la tarjeta vuelve a salir, en vez de quedar «ya avisada» para siempre.
 */
export function pruneSeen(drinks: Drink[], seen: string[]): string[] {
  const earned = new Map<string, Set<string>>();
  for (const [key, ds] of groupNights(drinks)) earned.set(key, new Set(cardsForNight(nightFacts(key, ds)).map((e) => e.card.id)));
  return seen.filter((k) => {
    const i = k.indexOf(':');
    return i > 0 && !!earned.get(k.slice(0, i))?.has(k.slice(i + 1));
  });
}

// ---- Rangos --------------------------------------------------------------------------------------------------
// Según las chapas de toda tu vida. Solo personajes de ficción: la sátira, sin personas reales.

export interface Rank {
  from: number;
  /** Insignia (icono de línea de un objeto, no el personaje) para reconocer el rango de un vistazo. */
  icon: string;
  /** «Has alcanzado al ilustre …» */
  title: string;
  line: string;
}

export const RANKS: Rank[] = [
  { from: 0, icon: 'r_taza', title: 'D. Ned Flanders, mártir de la infusión', line: 'Tu hígado todavía dice «¡holi-doli!». Qué asco de pureza.' },
  { from: 500, icon: 'r_venda', title: 'D. Amador Rivas, león herido en el after', line: 'Peleas como un león, caes como un cordero y todavía quieres una última.' },
  { from: 2000, icon: 'r_tirantes', title: 'D. Peter Griffin, saco de bilis con tirantes', line: 'Te ríes de tus propios chistes con la cerveza en la mano y sin ninguna vergüenza.' },
  { from: 3500, icon: 'r_sombrero', title: 'D. Jack Sparrow, náufrago de ron sin brújula', line: '¿Por qué se ha acabado el ron? Porque te lo has bebido tú, camarada.' },
  { from: 7000, icon: 'r_taburete', title: 'D. Barney Gumble, cadáver con eructo', line: 'Ya no bebes por gusto: bebes porque, si paras, el cuerpo te pide el libro de reclamaciones.' },
  { from: 10000, icon: 'r_leon', title: 'D. Maxi, «¿leones o huevones?»', line: 'Filósofo de barra sin carrera ni carné: sentencias a las cuatro de la mañana que nadie entiende y todos aplauden. León de barra, con más moral que sentido y un bar entero de amigos.' },
  { from: 20000, icon: 'r_robot', title: 'D. Bender Rodríguez, chatarra etílica', line: 'Funcionas con alcohol puro; sobrio, te oxidas.' },
  { from: 35000, icon: 'r_matraz', title: 'D. Rick Sánchez, genio con vómito cuántico', line: 'Eres el más listo de la barra y lo demuestras eructando entre palabra y palabra.' },
  { from: 50000, icon: 'r_placa', title: 'D. José Luis Torrente, patriota de barra', line: 'Palillo en la boca y carajillo de coñac a las nueve de la mañana, con la camisa llena de lo de ayer.' },
  { from: 75000, icon: 'r_vaso', title: 'D. Charlie Harper, playboy de bata y cubitera', line: 'Whisky de desayuno, camisa de bolos y la moral en el cubo de la fregona.' },
  { from: 100000, icon: 'r_cuba', title: 'San Cirrosis del Hígado Negro (Gran Maestre de la Cuba)', line: 'Hígado negro, hígado santo: ya te han hecho un altar en la barra y tu hígado cotiza en el IBEX 35.' },
];

export function rankFor(points: number): { rank: Rank; index: number; next: Rank | null } {
  let i = 0;
  RANKS.forEach((r, k) => {
    if (points >= r.from) i = k;
  });
  return { rank: RANKS[i], index: i, next: RANKS[i + 1] ?? null };
}

/** Aviso permanente: el Ascómetro es una broma y no anima a beber. */
export const ASCO_WARNING =
  'Esto no te anima a beber: es una pulla. Cada nivel que subes, tu abuela te da menos propina, la que te gusta se aleja un poco más y en casa ya van haciendo la maleta. Subir de rango es dar más asco, no ganar nada.';
export const ASCO_WARNING_SHORT = 'No te animamos a beber: cada nivel que subes, tu abuela te da menos propina y en casa te miran peor.';

/** Frases escondidas: salen al tocar la insignia de tu rango en el Resumen. */
export const SECRET_LINES = [
  'Has tocado la insignia. Premio: nada. Como casi todo en esta app.',
  'Psst: el que se lo cree todo es el que paga la ronda.',
  'Nadie ha dicho que esto vaya en serio. Bueno, tu abuela sí.',
  'Un consejo de barra: el último trago nunca es el último.',
  'Si has llegado hasta aquí tocando cosas, tienes demasiado tiempo libre. O demasiado vermú.',
  'Mañana a esta hora: agua, tortilla y arrepentimiento.',
];
