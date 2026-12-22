import test from 'node:test';
import assert from 'node:assert/strict';
import { cellAt, cellFrom, equalCells } from '../src/cells';
import { computeBeerStats, computeStats, countBy, isCarajillo, normalize, topByType } from '../src/stats';
import { mergeImported, parseCsv, toCsv } from '../src/csv';
import { checkDrink, matchingFormat, parseMl, parseNumber, packagedFormat, servingMl } from '../src/limits';
import { importReport } from '../src/importReport';
import { backupLine, shouldAskBackup, unsavedDrinks } from '../src/backup';
import { summarize } from '../src/asco';
import { nightOf } from '../src/nights';
import { isValidDate } from '../src/dates';
import { buckets, filterRange, countsAsSeen, dropEarlySeen, pendingSummaries, periodRange, shiftAnchor, summaryKey } from '../src/summaries';
import { defaultAbv, drinkMetrics, totalsOf } from '../src/nutrition';
import { drinkMeta, drinkTitle } from '../src/types';
import { carajilloBases, cocktailDefaults, popularNames, searchCatalog, brandsOfBase } from '../src/catalog';
import { classifyProduct, cleanBarcode, isCan, parseQuantity } from '../src/barcode';
import { ADD_TYPES, TYPE_PAIRS, DRINK_TYPES, FORMATS, beerServe, migrateType, upgradeType } from '../src/types';
import type { Drink } from '../src/types';
import { kindIcon, kindLabel, statKind } from '../src/types';

let n = 0;
const d = (over: Partial<Drink>): Drink => ({
  id: `id${n++}`,
  type: 'cerveza',
  brand: '',
  variety: '',
  date: '2026-11-01',
  createdAt: n,
  ...over,
});

const sample: Drink[] = [
  d({ brand: 'Estrella Galicia', variety: 'Lager', rating: 4, abv: 5.5, place: 'Bar Pepe' }),
  d({ brand: 'estrella galicia', variety: 'lager', rating: 5, abv: 5.5, place: 'Bar Pepe', date: '2026-11-08' }),
  d({ brand: 'Mahou', variety: 'IPA', rating: 3, abv: 6, date: '2026-10-20' }),
  d({ type: 'vino', brand: 'Protos', variety: 'Tinto', product: 'Crianza', rating: 5, date: '2026-10-21', place: 'Casa' }),
  d({ type: 'coctel', brand: '', variety: 'Mojito', date: '2025-12-31' }),
];

test('normalize ignora mayúsculas, tildes y espacios', () => {
  assert.equal(normalize('  Ginebra  Bombay '), 'ginebra bombay');
  assert.equal(normalize('Cóctel'), 'coctel');
});

test('countBy agrupa marcas aunque cambien mayúsculas y ordena por frecuencia', () => {
  const c = countBy(sample, (x) => x.brand);
  assert.deepEqual(c.map((x) => [x.name, x.count]), [['Estrella Galicia', 2], ['Mahou', 1], ['Protos', 1]]);
  assert.equal(c[0].avgRating, 4.5);
});

test('computeStats: totales, rankings y días de la semana', () => {
  const s = computeStats(sample);
  assert.equal(s.total, 5);
  assert.equal(s.activeDays, 5);
  assert.equal(s.uniqueBrands, 3);
  assert.deepEqual(s.byType.map((t) => [t.type, t.count]), [['cerveza', 3], ['vino', 1], ['coctel', 1]]);
  assert.equal(s.topVarieties[0].name, 'Lager');
  assert.equal(s.topProducts[0].count, 2);
  assert.ok(s.topProducts.some((p) => p.name === 'Protos Crianza'));
  assert.equal(s.avgRating, 4.25);
  assert.equal(s.firstDate, '2025-12-31');
  assert.equal(s.lastDate, '2026-11-08');
  assert.deepEqual(s.bestRated.map((b) => b.name), ['Estrella Galicia']);
  // Octubre y noviembre empatan a 2; en caso de empate gana el mes más antiguo.
  assert.deepEqual(s.busiestMonth, { month: '2026-10', count: 2 });
  // 1 y 8 nov 2026 son domingo; 20 oct martes; 21 oct y 31 dic 2025 miércoles.
  assert.deepEqual(s.byWeekday, [0, 1, 2, 0, 0, 0, 2]);
  assert.ok(s.alcohol.kcal > 0 && s.alcohol.ube > 0);
});

test('computeStats con lista vacía no falla', () => {
  const s = computeStats([]);
  assert.equal(s.total, 0);
  assert.equal(s.avgRating, null);
  assert.equal(s.busiestMonth, null);
  assert.equal(s.busiestDay, null);
});

test('periodRange: la semana empieza en lunes', () => {
  const sunday = new Date(2026, 10, 22);
  assert.deepEqual(periodRange('week', sunday), { start: '2026-11-16', end: '2026-11-22', label: '16–22 nov' });
  const cross = periodRange('week', new Date(2026, 11, 2));
  assert.equal(cross?.start, '2026-11-30');
  assert.equal(cross?.label, '30 nov – 6 dic');
  assert.equal(periodRange('month', sunday)?.end, '2026-11-30');
  assert.equal(periodRange('month', new Date(2028, 1, 10))?.end, '2028-02-29');
  assert.deepEqual(periodRange('year', sunday), { start: '2026-01-01', end: '2026-12-31', label: '2026' });
  assert.equal(periodRange('all', sunday), null);
});

test('shiftAnchor y filterRange', () => {
  const a = new Date(2026, 0, 31);
  assert.equal(periodRange('month', shiftAnchor('month', a, 1))?.start, '2026-02-01');
  assert.equal(periodRange('year', shiftAnchor('year', a, -1))?.label, '2025');
  assert.equal(filterRange(sample, periodRange('year', new Date(2026, 5, 1))).length, 4);
  assert.equal(filterRange(sample, periodRange('month', new Date(2026, 10, 1))).length, 2);
  assert.equal(filterRange(sample, null).length, 5);
});

test('buckets: semana de 7 columnas, mes con todos sus días y año de 12 meses', () => {
  const week = buckets('week', periodRange('week', new Date(2026, 10, 2)), sample);
  assert.equal(week.length, 7);
  assert.equal(week[6].value, 1); // domingo 1 nov
  const month = buckets('month', periodRange('month', new Date(2026, 10, 1)), sample);
  assert.equal(month.length, 30);
  assert.equal(month.reduce((a, b) => a + b.value, 0), 2);
  const year = buckets('year', periodRange('year', new Date(2026, 0, 1)), sample);
  assert.equal(year.length, 12);
  assert.equal(year[9].value, 2); // octubre
});

test('pendingSummaries: semana y mes anteriores y recap desde Nochebuena', () => {
  const list = [...sample, d({ date: '2026-11-25', brand: 'Mahou' })];
  // A principios de diciembre aún no hay recap del año.
  const early = new Date(2026, 11, 2); // miércoles 2 dic 2026
  assert.deepEqual(pendingSummaries(list, early, []).map((x) => x.key), ['m:2026-11', 'w:2026-11-23']);
  assert.ok(!pendingSummaries(list, new Date(2026, 11, 23), []).some((x) => x.kind === 'year'));
  // En Nochebuena sale el recap.
  const now = new Date(2026, 11, 24);
  const p = pendingSummaries(list, now, []);
  assert.equal(p[0].key, 'recap:2026');
  assert.equal(p[0].title, 'Tu recap 2026 está listo');
  // Los ya vistos no vuelven a salir.
  assert.ok(!pendingSummaries(list, now, ['recap:2026']).some((x) => x.kind === 'year'));
  // Fuera de diciembre y enero no hay recap.
  assert.ok(!pendingSummaries(list, new Date(2026, 5, 10), []).some((x) => x.kind === 'year'));
  // El recap de un año sigue disponible en enero.
  assert.ok(pendingSummaries(list, new Date(2027, 0, 12), []).some((x) => x.key === 'recap:2026'));
  assert.equal(summaryKey('week', new Date(2026, 10, 25)), 'w:2026-11-23');
});

test('nutrición: tercio de cerveza y cubata de ron con cola', () => {
  const beer = drinkMetrics(d({ type: 'cerveza', format: 'Tercio', abv: 5 }));
  assert.equal(beer.ml, 330);
  assert.ok(Math.abs(beer.grams - 13.02) < 0.05);
  assert.ok(Math.abs(beer.ube - 1.3) < 0.01);
  assert.ok(Math.abs(beer.kcal - 134.7) < 1);
  assert.equal(beer.estimated, false);

  const cubata = drinkMetrics(d({ type: 'cubata', variety: 'Ron', mixer: 'Coca-Cola' }));
  assert.equal(cubata.ml, 50);
  assert.equal(cubata.abv, 37.5);
  assert.equal(cubata.estimated, true);
  const zero = drinkMetrics(d({ type: 'cubata', variety: 'Ron', mixer: 'Coca-Cola Zero' }));
  assert.ok(cubata.kcal - zero.kcal > 50, 'la mezcla azucarada suma calorías');

  assert.equal(drinkMetrics(d({ type: 'cerveza', variety: 'Sin alcohol' })).grams, 0);
});

test('catálogo: busca por varias palabras y autocompleta', () => {
  const r = searchCatalog('cerveza', 'mahou cinco');
  assert.ok(r.length > 0);
  assert.equal(r[0].fill.brand, 'Mahou');
  assert.equal(r[0].fill.product, 'Cinco Estrellas');
  assert.deepEqual(searchCatalog('cerveza', '  '), []);
  assert.ok(searchCatalog('vino', 'rioja').length > 0);
  assert.ok(searchCatalog('cubata', 'barceló').some((s) => s.fill.variety === 'Ron'));
  const mojito = searchCatalog('coctel', 'mojito')[0];
  assert.equal(mojito.fill.variety, 'Mojito');
  assert.equal(mojito.fill.ml, cocktailDefaults('mojito')?.ml);
  assert.ok(popularNames('cerveza', 5).length === 5);
});

test('código de barras: cantidades y limpieza', () => {
  assert.equal(parseQuantity('33 cl'), 330);
  assert.equal(parseQuantity('0,5 l'), 500);
  assert.equal(parseQuantity('330 ml'), 330);
  assert.equal(parseQuantity('1 L'), 1000);
  assert.equal(parseQuantity('pack 6 x 33 cl'), 330);
  assert.equal(parseQuantity(undefined), undefined);
  assert.equal(cleanBarcode(' 84-100 1234 '), '841001234');
});

test('migrateType convierte los tipos de la versión anterior', () => {
  assert.equal(migrateType('destilado'), 'licor');
  assert.equal(migrateType('otro'), 'licor');
  assert.equal(migrateType('cerveza'), 'cerveza');
  assert.equal(migrateType('batido'), null);
});

test('CSV: ida y vuelta conserva todos los campos, incluso con comas, comillas y saltos de línea', () => {
  const tricky = d({
    brand: 'Cruzcampo, "Especial"', variety: 'Lager', product: 'Gran Reserva', format: 'Tercio', ml: 330,
    notes: 'Línea 1\nLínea 2', abv: 4.8, rating: 3, barcode: '8410261000015',
  });
  const cubata = d({ type: 'cubata', brand: 'Barceló', variety: 'Ron', mixer: 'Coca-Cola', format: 'Cargado', ml: 70 });
  const { drinks, errors } = parseCsv(toCsv([tricky, cubata, ...sample]));
  assert.deepEqual(errors, []);
  assert.equal(drinks.length, 7);
  assert.equal(drinks[0].brand, 'Cruzcampo, "Especial"');
  assert.equal(drinks[0].product, 'Gran Reserva');
  assert.equal(drinks[0].notes, 'Línea 1\nLínea 2');
  assert.equal(drinks[0].barcode, '8410261000015');
  assert.equal(drinks[0].ml, 330);
  assert.equal(drinks[1].mixer, 'Coca-Cola');
  assert.equal(drinks[1].format, 'Cargado');
  assert.equal(drinks[6].type, 'coctel');
  assert.equal(drinks[6].abv, undefined);
});

test('CSV: acepta CSV de la versión anterior (punto y coma, tipo destilado) y reporta líneas inválidas', () => {
  const text = 'fecha;tipo;marca;variedad\n2026-01-05;vino;Protos;Tinto\n2026-01-06;destilado;Barceló;Ron\n2026-13-40;vino;X;Y\n2026-01-06;batido;X;Y';
  const { drinks, errors } = parseCsv(text);
  assert.equal(drinks.length, 2);
  assert.equal(drinks[1].type, 'licor');
  assert.equal(errors.length, 2);
});

test('CSV: rechaza texto sin cabecera válida', () => {
  assert.equal(parseCsv('hola mundo').drinks.length, 0);
  assert.equal(parseCsv('').errors.length, 1);
});

test('isValidDate', () => {
  assert.ok(isValidDate('2026-02-28'));
  assert.ok(!isValidDate('2026-02-30'));
  assert.ok(!isValidDate('22/11/2026'));
});

test('Categorías: 8 en total, 6 tarjetas en Añadir (la sidra entra por Vino), y todas tienen formatos', () => {
  assert.equal(DRINK_TYPES.length, 8);
  assert.deepEqual(ADD_TYPES.map((t) => t.key), ['cerveza', 'vino', 'chupito', 'cubata', 'coctel', 'licor']);
  assert.equal(TYPE_PAIRS.licor, undefined);
  assert.deepEqual(TYPE_PAIRS.sidra, ['vino', 'sidra']);
  for (const t of DRINK_TYPES) assert.ok(FORMATS[t.key].length >= 1, t.key);
});

test('Datos antiguos: la sidra que era variedad de vino pasa a su categoría', () => {
  assert.deepEqual(upgradeType('vino', 'Sidra'), { type: 'sidra', variety: '' });
  assert.deepEqual(upgradeType('vino', 'Tinto'), { type: 'vino', variety: 'Tinto' });
  assert.equal(parseCsv('fecha,tipo,marca,variedad\n2026-01-05,vino,El Gaitero,Sidra').drinks[0].type, 'sidra');
});

test('Escáner: clasifica con las etiquetas de Open Food Facts', () => {
  assert.deepEqual(classifyProduct(['en:alcoholic-beverages', 'en:beers', 'en:lagers'], 'Mahou Cinco Estrellas'), { type: 'cerveza', variety: 'Lager' });
  assert.equal(classifyProduct(['en:beers'], 'Cerveza sin alcohol 0,0', 0).variety, 'Sin alcohol');
  assert.equal(classifyProduct(['en:beers', 'en:india-pale-ales'], 'Punk IPA').variety, 'IPA');
  assert.deepEqual(classifyProduct(['en:wines', 'en:red-wines'], 'Protos Crianza'), { type: 'vino', variety: 'Tinto' });
  // Espumosos y cavas son variedades de vino, no categorías aparte
  assert.deepEqual(classifyProduct(['en:wines', 'en:sparkling-wines', 'en:cavas'], 'Cava Brut Nature'), { type: 'vino', variety: 'Cava' });
  assert.deepEqual(classifyProduct(['en:wines', 'en:sparkling-wines'], 'Prosecco'), { type: 'vino', variety: 'Espumoso' });
  assert.equal(classifyProduct(['en:ciders'], 'Sidra Natural El Gaitero').type, 'sidra');
  assert.deepEqual(classifyProduct(['en:spirits', 'en:whiskies'], 'Johnnie Walker'), { type: 'licor', variety: 'Whisky' });
  assert.equal(classifyProduct(['en:spirits', 'en:gins'], 'Larios 12').variety, 'Ginebra');
  assert.deepEqual(classifyProduct(['en:beverages', 'en:ginger-beers'], 'Ginger beer'), { type: 'cerveza', variety: 'Lager' });
  assert.equal(classifyProduct(['en:cocktails'], 'Mojito listo').type, 'coctel');
  assert.equal(classifyProduct([], 'Sake Junmai').type, 'otros');
  assert.equal(classifyProduct([], 'Rioja Reserva Tinto').type, 'vino');
});

test('Estadísticas: cada nombre guarda su categoría más habitual y Sidra sale en el desglose', () => {
  const st = computeStats([
    d({ type: 'sidra', brand: 'El Gaitero' }),
    d({ type: 'sidra', brand: 'El Gaitero' }),
    d({ type: 'cerveza', brand: 'Mahou' }),
  ]);
  assert.equal(st.topBrands[0].type, 'sidra');
  assert.deepEqual(st.byType.map((t) => t.type), ['sidra', 'cerveza']);
});

test('Tops por bebida: sin cerveza ni agua, cócteles por nombre, cubatas por mezcla y carajillos con los licores', () => {
  const list = [
    d({ type: 'cerveza', brand: 'Mahou' }),
    ...['Protos', 'Protos', 'Protos', 'Muga', 'Baines', 'Coto'].map((brand) => d({ type: 'vino', brand })),
    d({ type: 'coctel', brand: '', variety: 'Mojito' }),
    d({ type: 'coctel', brand: '', variety: 'Mojito' }),
    d({ type: 'licor', brand: 'Baileys', variety: 'Carajillo' }),
    d({ type: 'cubata', brand: 'Ron', variety: 'Ron', mixer: 'Coca-Cola' }),
    d({ type: 'otros', brand: 'Bezoya', variety: 'Agua' }),
  ];
  const tops = topByType(list);
  assert.deepEqual(tops.map((x) => [x.type, x.top.map((b) => `${b.name} ${b.count}`)]), [['vino', ['Protos 3', 'Baines 1', 'Coto 1', 'Muga 1']], ['coctel', ['Mojito 2']], ['cubata', ['Coca-Cola 1']], ['licor', ['Carajillo de Baileys 1']]]);
});

test('Cerveza: grifo y botella/lata separados, sin Doble, con yonkilata y litrona', () => {
  const labels = FORMATS.cerveza.map((f) => f.label);
  assert.equal(new Set(labels).size, labels.length);
  for (const want of ['Caña', 'Tercio', 'Copa', 'Jarra', 'Botellín 25', 'Botellín 22', 'Biberón 20']) assert.ok(labels.includes(want), want);
  const ml = (l: string) => FORMATS.cerveza.find((f) => f.label === l)?.ml;
  assert.deepEqual([ml('Copa'), ml('Jarra'), ml('Botellín 25'), ml('Botellín 22'), ml('Biberón 20')], [330, 500, 250, 220, 200]);
  assert.ok(!labels.includes('Doble') && !labels.includes('Litro'));
  assert.deepEqual([ml('Lata 33'), ml('Yonkilata 50'), ml('Litrona')], [330, 500, 1000]);
  const grp = (g: string) => FORMATS.cerveza.filter((f) => f.group === g).map((f) => f.label);
  assert.deepEqual(grp('grifo'), ['Caña', 'Copa', 'Jarra', 'Pinta']);
  assert.ok(grp('botella').includes('Yonkilata 50') && grp('botella').includes('Tercio'));
  assert.equal(beerServe({ format: 'Yonkilata 50' }), 'botella');
  assert.equal(beerServe({ format: 'Litrona' }), 'botella');
  // bebidas antiguas con «Doble» o «Litro» siguen contando bien
  assert.equal(drinkMetrics({ id: 'x', type: 'cerveza', brand: '', variety: '', format: 'Doble', date: '2026-01-01', createdAt: 1 }).ml, 400);
});

test('Cerveza: grifo o botella según el formato o el código de barras', () => {
  assert.equal(beerServe({ format: 'Caña' }), 'grifo');
  assert.equal(beerServe({ format: 'Jarra' }), 'grifo');
  assert.equal(beerServe({ format: 'Tercio' }), 'botella');
  assert.equal(beerServe({ format: 'Biberón 20' }), 'botella');
  assert.equal(beerServe({ barcode: '8410793000000' }), 'botella');
  assert.equal(beerServe({}), 'sin');
});

test('Estadísticas de cerveza: servicio, formatos, estilos, marcas y graduación media', () => {
  assert.equal(computeBeerStats([d({ type: 'vino' })]), null);
  const st = computeBeerStats([
    d({ brand: 'Mahou', variety: 'Lager', format: 'Caña', ml: 200, abv: 5, date: '2026-11-06' }),
    d({ brand: 'Mahou', variety: 'Lager', format: 'Caña', ml: 200, abv: 5, date: '2026-11-06' }),
    d({ brand: 'Estrella', variety: 'IPA', format: 'Tercio', ml: 330, abv: 5, date: '2026-11-07' }),
    d({ type: 'cubata', brand: 'Barceló' }),
  ])!;
  assert.equal(st.total, 3);
  assert.equal(st.ml, 730);
  assert.equal(Math.round(st.avgAbv! * 10) / 10, 5);
  assert.deepEqual(st.serve.map((x) => [x.key, x.count]), [['grifo', 2], ['botella', 1]]);
  assert.equal(st.byFormat[0].name, 'Caña');
  assert.equal(st.byStyle[0].name, 'Lager');
  assert.equal(st.byBrand[0].name, 'Mahou');
  assert.equal(st.perActiveDay, 1.5);
  assert.deepEqual(st.topWeekday, { index: 4, count: 2 });
});

test('Carajillo: se cuenta como categoría propia en el Resumen aunque se añada desde Licor', () => {
  const mk = (p: Partial<Drink>) => ({ id: 'x', type: 'licor', brand: '', variety: '', date: '2026-12-12', createdAt: 1, ...p }) as Drink;
  assert.equal(isCarajillo(mk({ format: 'Carajillo' })), true);
  assert.equal(isCarajillo(mk({ variety: 'Carajillo', brand: 'Licor 43' })), true);
  assert.equal(isCarajillo(mk({ variety: 'Ron' })), false);
  assert.equal(isCarajillo(mk({ type: 'cerveza', format: 'Carajillo' })), false);
  assert.equal(isCarajillo(mk({ type: 'coctel', variety: 'Carajillo' })), true);
  assert.equal(isCarajillo(mk({ brand: 'Carajillo' })), true); // escrito a mano con «Usar…»
  assert.equal(defaultAbv(mk({ brand: 'Carajillo', variety: '' })), defaultAbv(mk({ variety: 'Carajillo' })));
  assert.equal(isCarajillo(mk({ type: 'coctel', variety: 'Mojito' })), false);
  assert.deepEqual(computeStats([mk({ format: 'Carajillo' }), mk({ variety: 'Ron' }), mk({ type: 'sidra' })]).byType.map((r) => [r.type, r.count]), [['licor', 1], ['carajillo', 1], ['sidra', 1]]);
  assert.equal(statKind(mk({ product: 'Carajillo' })), 'carajillo');
  assert.equal(kindLabel('carajillo'), 'Carajillo');
  assert.equal(kindIcon('carajillo'), 'licor');
});

// ---- Catálogo: búsqueda tolerante, catálogo personal, remoto y búsqueda en internet ----
import { setExtraCatalog } from '../src/catalog';
import { parseOnline } from '../src/catalog/online';
import { parseCatalog, parseCocktails } from '../src/catalog/parse';
import { validateExtra } from '../src/catalog/extra';
import type { DrinkType } from '../src/types';

test('Búsqueda: ignora apóstrofos y guiones, perdona erratas y entiende alias', () => {
  const top = (t: DrinkType, q: string) => searchCatalog(t, q, 3)[0]?.title ?? '';
  assert.match(top('cubata', 'jack daniels'), /Jack Daniel's/);
  assert.match(top('cubata', 'ballantines'), /Ballantine's/);
  assert.match(top('cerveza', 'voll damm'), /Voll-Damm/);
  assert.match(top('chupito', 'jaggermeister'), /Jägermeister/);
  assert.match(top('licor', 'patxaran'), /Pacharán|Zoco|Baines|Etxeko|Usua/);
  assert.match(top('coctel', 'kalimotxo'), /Calimocho/);
  assert.match(top('cerveza', 'ambar 1900'), /1900/);
});

test('Catálogo ampliado: chupitos y cervezas que faltaban', () => {
  assert.match(searchCatalog('chupito', 'tequifresi')[0].title, /Tequifresi/);
  assert.ok(searchCatalog('chupito', 'mezcal').length > 0);
  assert.ok(searchCatalog('chupito', 'amaretto').length > 0);
  assert.match(searchCatalog('cerveza', 'estrella levante')[0].title, /Levante/);
  assert.match(searchCatalog('cerveza', 'voll damm doble malta')[0].title, /Doble Malta/);
});

test('Catálogo personal: lo que has tomado antes sale como sugerencia', () => {
  const mk = (p: Partial<Drink>) => ({ id: 'h', type: 'chupito', brand: '', variety: '', date: '2026-12-01', createdAt: 1, ...p }) as Drink;
  assert.equal(searchCatalog('chupito', 'cremita del abuelo').length, 0);
  const r = searchCatalog('chupito', 'cremita del abuelo', 6, [mk({ brand: 'Cremita del abuelo', variety: 'Licor', abv: 17 })]);
  assert.equal(r[0].title, 'Cremita del abuelo');
  assert.equal(r[0].fill.abv, 17);
  // No sale en otra categoría.
  assert.equal(searchCatalog('cerveza', 'cremita del abuelo', 6, [mk({ brand: 'Cremita del abuelo' })]).length, 0);
});

test('Catálogo remoto: valida y se suma al incluido', () => {
  const items = validateExtra({ items: [
    { type: 'chupito', brand: 'Chupi Nuevo', variety: 'Licor', abv: 20 },
    { type: 'inventada', brand: 'X' },
    { type: 'cerveza' },
    { type: 'cerveza', brand: 'A'.repeat(200) },
    { type: 'coctel', name: 'Cóctel Nuevo', abv: 500 },
    'basura',
  ] });
  assert.deepEqual(items.map((i) => i.brand ?? i.name), ['Chupi Nuevo', 'Cóctel Nuevo']);
  assert.equal(items[1].abv, undefined);
  assert.deepEqual(validateExtra(null), []);
  setExtraCatalog(items);
  assert.match(searchCatalog('chupito', 'chupi nuevo')[0].title, /Chupi Nuevo/);
  assert.match(searchCatalog('coctel', 'cóctel nuevo')[0].title, /Cóctel Nuevo/);
  setExtraCatalog([]);
  assert.equal(searchCatalog('chupito', 'chupi nuevo').length, 0);
});

test('Búsqueda en internet: filtra por categoría, quita la marca repetida y no pone ml a un licor', () => {
  const json = { products: [
    { product_name: 'Tequifresi 70cl', brands: 'Tequifresi', quantity: '70 cl', categories_tags: ['en:alcoholic-beverages', 'en:spirits'], countries_tags: ['en:spain'], nutriments: { alcohol: 15 } },
    { product_name: 'Zumo de fresa', brands: 'Hacendado', categories_tags: ['en:beverages', 'en:juices'] },
    { product_name: 'Tequifresi 70cl', brands: 'Tequifresi', categories_tags: ['en:spirits'] },
    { product_name: 'Cerveza X', brands: 'Marca', quantity: '33 cl', categories_tags: ['en:beers'] },
  ] };
  const r = parseOnline(json, 'chupito');
  assert.equal(r.length, 1);
  assert.equal(r[0].fill.brand, 'Tequifresi');
  assert.equal(r[0].fill.abv, 15);
  assert.equal(r[0].fill.ml, undefined);
  const b = parseOnline(json, 'cerveza');
  assert.equal(b[0].fill.ml, 330);
  assert.deepEqual(parseOnline(json, 'coctel'), []);
  assert.deepEqual(parseOnline(null, 'cerveza'), []);
});

test('Catálogo compacto: lector, sin duplicados y marcas nuevas (tequilas de sabores, espumosos, vermuts)', () => {
  const items = parseCatalog('# Lager\nMahou: *, Cinco Estrellas=5.5, Clásica\nHeineken\n# Tinto @ Rioja\nMuga: Reserva\nMahou: Clásica');
  assert.deepEqual(items.map((i) => [i.brand, i.product ?? '', i.variety, i.region ?? '', i.abv ?? 0].join('|')), ['Mahou||Lager||0', 'Mahou|Cinco Estrellas|Lager||5.5', 'Mahou|Clásica|Lager||0', 'Heineken||Lager||0', 'Muga|Reserva|Tinto|Rioja|0', 'Mahou|Clásica|Tinto|Rioja|0']);
  assert.deepEqual(parseCocktails('Mojito|10|200\nRaro||'), [{ name: 'Mojito', abv: 10, ml: 200 }, { name: 'Raro', abv: undefined, ml: undefined }]);
  for (const [t, q, re] of [
    ['chupito', 'crema de tequila turron', /Turrón/],
    ['licor', 'kick the rules mango', /Kick The Rules/],
    ['chupito', 'tequila rose', /Tequila Rose/],
    ['vino', 'anna de codorniu rosado', /Anna de Codorníu/],
    ['vino', 'cava cordon negro', /Cordón Negro/],
    ['vino', 'lambrusco', /Lambrusco/],
    ['vino', 'moet chandon imperial', /Moët/],
    ['licor', 'yzaguirre', /Yzaguirre/],
    ['licor', 'vermut casa mariol', /Mariol/],
    ['coctel', 'negroni sbagliato', /Negroni sbagliato/],
  ] as [DrinkType, string, RegExp][]) assert.match(searchCatalog(t, q)[0]?.title ?? '', re, `${t}: ${q}`);
  // Destacadas en los campos rápidos: lo más pedido en España, por categoría.
  assert.equal(popularNames('chupito', 6)[0], 'Pacharán');
  assert.ok(popularNames('chupito', 6).includes('Jägermeister'));
  assert.deepEqual(popularNames('licor', 3), ['Pacharán', 'Whisky', 'Vermut']);
  assert.ok(popularNames('cubata', 4).includes('Whisky'));
  assert.deepEqual(popularNames('cerveza', 3), ['Ámbar', 'Mahou', 'Estrella Galicia']);
  assert.ok(popularNames('cerveza', 10).includes('Steinburg') && !popularNames('cerveza', 10).includes('Moritz')); // Ámbar (Zaragoza) siempre la primera
});

test('importar CSV: no repite lo que ya está y respeta las repetidas de verdad', async () => {
  const { mergeImported } = await import('../src/csv');
  const mk = (id: string, over: Partial<Drink> = {}): Drink => ({ id, type: 'cerveza', brand: 'Mahou', variety: 'Lager', ml: 330, abv: 5, date: '2026-12-13', createdAt: 1, ...over });
  const existing = [mk('a'), mk('b')];
  // mismo CSV otra vez: nada nuevo
  assert.equal(mergeImported(existing, [mk('x'), mk('y')]).fresh.length, 0);
  assert.equal(mergeImported(existing, [mk('x'), mk('y')]).skipped, 2);
  // una caña más de las que había: solo esa es nueva
  const m = mergeImported(existing, [mk('x'), mk('y'), mk('z')]);
  assert.equal(m.fresh.length, 1);
  assert.equal(m.skipped, 2);
  // otra fecha u otra marca: nuevas
  assert.equal(mergeImported(existing, [mk('x', { date: '2026-12-14' }), mk('y', { brand: 'Estrella' })]).fresh.length, 2);
  // sin datos previos: todo entra
  assert.equal(mergeImported([], [mk('x'), mk('y')]).fresh.length, 2);
});

test('importar CSV: ignora mililitros absurdos', () => {
  const csv = 'fecha,tipo,marca,ml\n2026-12-01,cerveza,Mahou,99999\n2026-12-01,cerveza,Mahou,330';
  const { drinks } = parseCsv(csv);
  assert.equal(drinks[0].ml, undefined);
  assert.equal(drinks[1].ml, 330);
});

test('equivalence: litros totales con comparación graciosa', async () => {
  const { equivalence, litresLabel } = await import('../src/equivalences');
  assert.equal(equivalence(0), null);
  assert.match(equivalence(2)!, /^Menos de/);
  // Siempre da una frase con número razonable y es estable para el mismo total.
  for (const ml of [10, 250, 1000, 3000, 7200, 45000, 200000, 1500000, 99999999]) {
    const e = equivalence(ml)!;
    assert.match(e, /^Más o menos .+\.$|^Menos de/);
    assert.equal(e, equivalence(ml));
  }
  // Con tantos totales distintos aparecen varias comparaciones distintas.
  const kinds = new Set([1000, 1500, 2000, 3000, 5000, 6000, 7200, 8000, 9000, 12000, 15000, 50000, 80000, 150000].map((m) => equivalence(m)!.replace(/\d+/g, 'N')));
  assert.ok(kinds.size >= 8);
  assert.equal(litresLabel(850), '850 ml');
  assert.equal(litresLabel(3400), '3,4 L');
});

test('pruneSeen: al borrar bebidas, las tarjetas avisadas de esa noche vuelven a poder salir', async () => {
  const { pruneSeen, freshCards, cardsForNight, nightFacts } = await import('../src/asco');
  const { groupNights } = await import('../src/nights');
  const mk = (i: number): Drink => d({ brand: 'X', ml: 330, abv: 5, date: '2026-12-10', createdAt: Date.UTC(2026, 11, 10, 22, i) });
  const ds = Array.from({ length: 12 }, (_, i) => mk(i));
  const night = [...groupNights(ds).keys()][0];
  const fresh = freshCards(ds, night, []);
  assert.ok(fresh.length > 0);
  const seen = fresh.map((e) => `${night}:${e.card.id}`);
  assert.deepEqual(pruneSeen(ds, seen).sort(), seen.sort());
  assert.deepEqual(pruneSeen([], seen), []);
  assert.ok(cardsForNight(nightFacts(night, ds)).length > 0);
});

test('addPhrase: no repite la anterior y hay variedad', async () => {
  const { addPhrase, ADD_PHRASES } = await import('../src/phrases');
  assert.ok(ADD_PHRASES.length >= 30);
  assert.equal(new Set(ADD_PHRASES).size, ADD_PHRASES.length);
  let prev = addPhrase(() => 0);
  for (let i = 0; i < 50; i++) {
    const cur = addPhrase(() => 0);
    assert.notEqual(cur, prev);
    prev = cur;
  }
});

test('fitChips: nunca pasa de las filas pedidas y respeta el orden', async () => {
  const { fitChips } = await import('../src/chipsFit');
  const names = ['Ámbar', 'Mahou', 'Estrella Galicia', 'Cruzcampo', 'San Miguel', 'Estrella Damm', 'Amstel', 'Heineken', 'Alhambra', 'Steinburg', 'Águila', 'Victoria', 'Keler', 'Corona', 'Budweiser', 'Desperados', 'Xibeca', 'La Virgen', 'Estrella de Levante', 'Madrí'];
  for (const width of [300, 337, 380, 500]) {
    for (const rows of [1, 2, 3, 4]) {
      const got = fitChips(names, { width, rows });
      assert.deepEqual(got, names.slice(0, got.length));
      // Se vuelve a repartir por filas con la misma regla: no puede salir una fila de más.
      let row = 1;
      let used = 0;
      for (const n of got) {
        const w = Math.min(width, n.length * 8 + 24);
        const need = used === 0 ? w : used + 6 + w;
        if (need <= width) used = need;
        else { row += 1; used = w; }
      }
      assert.ok(row <= rows, `${width}/${rows}: ${row} filas`);
      assert.ok(got.length >= 1);
    }
  }
  // Un nombre larguísimo no rompe nada.
  assert.equal(fitChips(['x'.repeat(80)], { width: 300, rows: 1 }).length, 1);
  assert.deepEqual(fitChips([], { width: 300, rows: 2 }), []);
});

test('popularNames: tus marcas más pedidas pasan delante', () => {
  const hist = [1, 2, 3, 4, 5].map((i) => d({ type: 'cerveza', brand: 'Keler', date: '2026-12-1' + i }));
  assert.equal(popularNames('cerveza', 3, hist)[0], 'Ámbar'); // Easter egg: Ámbar bloqueada la primera
  assert.equal(popularNames('cerveza', 3, hist)[1], 'Keler');
});

test('Easter egg: Ámbar siempre la primera marca rápida de cerveza, aunque tu historial diga otra cosa', () => {
  const mk = (i: number) => ({ id: 'h' + i, type: 'cerveza', brand: 'Mahou', ml: 330, abv: 5, date: '2026-12-01', createdAt: i }) as any;
  const hist = [mk(1), mk(2), mk(3), mk(4)];
  assert.equal(popularNames('cerveza', 10, hist)[0], 'Ámbar');
  assert.equal(popularNames('cerveza', 10, hist)[1], 'Mahou');
  assert.notEqual(popularNames('vino', 10, hist)[0], 'Ámbar');
});

test('brandsOfBase: marcas de ron para el cubata, las tuyas primero', () => {
  const base = brandsOfBase('Ron', 5);
  assert.ok(base.length > 0 && base.every((b) => normalize(b) !== 'ron'));
  const mk = (i: number) => ({ id: 'r' + i, type: 'cubata', brand: 'Santa Teresa', variety: 'Ron', mixer: 'Coca-Cola', date: '2026-12-01', createdAt: i }) as any;
  assert.equal(brandsOfBase('Ron', 5, [mk(1), mk(2)])[0], 'Santa Teresa');
  assert.deepEqual(brandsOfBase('Inventado'), []);
});

test('tarjeta de compartir: mismo nombre que el Diario (cubata con refresco, sin repetir marca)', () => {
  const mk = (o: any) => ({ id: Math.random().toString(), date: '2026-12-01', createdAt: 1, ml: 50, abv: 10, ...o }) as any;
  const s = computeStats([
    mk({ type: 'cubata', brand: 'Ron', product: '', variety: 'Ron', mixer: 'Coca-Cola' }),
    mk({ type: 'cubata', brand: 'Ron', product: '', variety: 'Ron', mixer: 'Coca-Cola' }),
    mk({ type: 'licor', brand: 'Pacharán', product: 'Pacharán', variety: 'Pacharán' }),
    mk({ type: 'cubata', brand: 'Barceló', product: 'Añejo', variety: 'Ron', mixer: 'Sin mezcla' }),
  ]);
  const names = s.topProducts.map((p) => p.name);
  assert.ok(names.includes('Ron con Coca-Cola'));
  assert.ok(names.includes('Pacharán'));
  assert.ok(names.includes('Barceló Añejo'));
  assert.ok(!names.some((n) => n.includes('·')));
});

test('la copia conserva la hora: la madrugada sigue en su noche y las chapas no cambian', () => {
  const at = (day: number, h: number, i: number) => new Date(2026, 11, day, h, i).getTime();
  const list = [...Array(6)].flatMap((_, i) => [d({ date: '2026-12-19', createdAt: at(19, 22, i) }), d({ date: '2026-12-20', createdAt: at(20, 2, i) })]);
  const back = parseCsv(toCsv(list)).drinks;
  assert.deepEqual(back.map(nightOf), list.map(nightOf));
  assert.equal(summarize(back).points, summarize(list).points);
  assert.equal(mergeImported(list, back).fresh.length, 0);
});

test('importar: copias antiguas sin hora, datos imposibles y fechas fuera de rango', () => {
  const at = new Date(2026, 11, 22, 3, 0);
  const r = parseCsv('fecha,tipo,ml,graduacion,valoracion\r\n2026-12-22,cerveza,"330 ml",5%,4\r\n2026-12-01,vino,9999,150,9\r\n2030-01-01,vino,,,\r\n1900-01-01,vino,,,\r\n2026-12-02,cerveza,1.000,,', at);
  assert.deepEqual(r.drinks.map((x) => [x.ml, x.abv, x.rating]), [[330, 5, 4], [undefined, undefined, undefined], [1000, undefined, undefined]]);
  assert.equal(r.blanked, 3);
  assert.equal(r.errors.length, 2);
  assert.equal(nightOf(r.drinks[0]), '2026-12-22'); // no hereda las 3:00 de la importación
});

test('números y límites de la ficha', () => {
  assert.equal(parseNumber('12,5'), 12.5);
  assert.equal(parseNumber(' '), undefined);
  for (const s of ['5abc', '5-6', '12,5,3', '-3']) assert.ok(Number.isNaN(parseNumber(s)), s);
  assert.equal(parseMl('1.000'), 1000);
  assert.equal(parseMl('330'), 330);
  assert.equal(parseQuantity('1.000 ml'), 1000);
  const c = (o: object, before?: any) => checkDrink({ type: 'cerveza', variety: '', date: '2026-12-22', abv: undefined, ml: undefined, ...o }, '2026-12-22', before);
  assert.equal(c({ abv: 6.5, ml: 330 }), null);
  assert.match(c({ abv: 99 })!, /entre 0 y 20/);
  assert.match(c({ type: 'vino', abv: 95 })!, /entre 0 y 25/);
  assert.match(c({ variety: 'Sin alcohol', abv: 8 })!, /Sin alcohol/);
  assert.match(c({ type: 'chupito', ml: 5000 })!, /250/);
  assert.match(c({ date: '2026-12-23' })!, /no ha llegado/);
  assert.match(c({ date: '1900-01-01' })!, /antigua/);
  // Lo que ya estaba guardado se puede seguir editando.
  const old = { type: 'cerveza', variety: '', date: '2030-01-01', abv: 99, ml: 330 };
  assert.equal(c(old, old), null);
  assert.equal(matchingFormat('cerveza', 'Caña', 250), 'Caña');
  assert.equal(matchingFormat('cerveza', 'Tercio', 1000), undefined);
});

test('refresco de limón con azúcar, copa sola sin refresco y sidra sin alcohol', () => {
  const cub = (mixer: string) => d({ type: 'cubata', mixer, abv: 40, ml: 50 });
  assert.equal(drinkMetrics(cub('Fanta Limón')).kcal, drinkMetrics(cub('Coca-Cola')).kcal);
  assert.ok(drinkMetrics(cub('Limón')).kcal < drinkMetrics(cub('Kas Limón')).kcal);
  assert.equal(totalsOf([cub('Sin mezcla (solo)')]).ml, 50);
  assert.equal(totalsOf([cub('Tónica')]).ml, 200);
  assert.equal(defaultAbv({ type: 'sidra', variety: 'Sin alcohol' }), 0);
  assert.equal(summarize([...Array(10)].map(() => d({ variety: 'Sin alcohol' }))).points, 0);
});

test('mirar un periodo a medias no quita su aviso', () => {
  const tue = new Date(2026, 11, 22);
  assert.equal(countsAsSeen('week', tue, tue), false);
  assert.equal(countsAsSeen('month', tue, tue), false);
  assert.equal(countsAsSeen('year', tue, tue), false);
  assert.equal(countsAsSeen('week', new Date(2026, 11, 15), tue), true);
  assert.equal(countsAsSeen('year', tue, new Date(2026, 11, 24)), true);
  assert.deepEqual(dropEarlySeen(['w:2026-12-21', 'w:2026-12-14', 'm:2026-12'], tue), ['w:2026-12-14']);
});

test('al escanear una botella de vino o licor se propone una copa', () => {
  assert.equal(servingMl('licor', 700).ml, 50);
  assert.equal(servingMl('vino', 750).ml, 150);
  assert.equal(servingMl('chupito', 700).ml, 40);
  assert.equal(servingMl('vino', 187).ml, 187); // benjamín
  assert.equal(servingMl('licor', 50).ml, 50); // miniatura
  assert.equal(servingMl('cerveza', 1000).ml, 1000);
  assert.equal(servingMl('licor', undefined).ml, undefined);
});

test('una cerveza escaneada es de botella o lata, no de grifo', () => {
  assert.equal(packagedFormat('cerveza', 330), 'Tercio');
  assert.equal(packagedFormat('cerveza', 330, true), 'Lata 33');
  assert.equal(packagedFormat('cerveza', 330, false), 'Tercio');
  assert.equal(packagedFormat('cerveza', 500), 'Yonkilata 50');
  assert.equal(isCan('en:metal, en:drink-can'), true);
  assert.equal(isCan('Botella, Vidrio en:glass-bottle'), false);
  assert.equal(isCan('en:glass en:metal-cap'), false);
  assert.equal(isCan('Lata de aluminio'), true);
  assert.equal(isCan(''), undefined);
  assert.equal(packagedFormat('vino', 150), 'Copa');
  assert.equal(packagedFormat('cerveza', 355), undefined);
  // Tamaño raro con envase conocido: se guardan las dos cosas.
  assert.equal(packagedFormat('cerveza', 440, true), 'Lata 44 cl');
  assert.equal(packagedFormat('cerveza', 440), 'Lata 44 cl');
  assert.equal(packagedFormat('cerveza', 440, false), 'Botella 44 cl');
  assert.equal(isCan(JSON.stringify([{ shape: 'en:can', material: 'en:heavy-aluminium' }])), true);
  assert.equal(isCan(JSON.stringify([{ shape: 'en:bottle', material: 'en:glass' }, { shape: 'en:bottle-cap', material: 'en:metal' }])), false);
  assert.equal(packagedFormat('cerveza', 355, false), 'Botella 35,5 cl');
  assert.equal(beerServe({ format: 'Lata 44 cl' }), 'botella');
  assert.equal(drinkMetrics(d({ format: 'Lata 44 cl' })).ml, 440);
  assert.equal(matchingFormat('cerveza', 'Lata 44 cl', 473), 'Lata 47,3 cl');
  assert.equal(matchingFormat('licor', 'Botella 70 cl', 700), 'Botella 70 cl');
});

test('recuerda la copia solo cuando hace falta y sin insistir', () => {
  const day = 86400000;
  const now = new Date(2026, 11, 22, 12).getTime();
  const many = (n: number, at: number) => Array.from({ length: n }, (_, i) => d({ id: String(i), createdAt: at + i }));
  const never = { at: 0, askedAt: 0 };
  assert.equal(shouldAskBackup([], never, now), false);
  assert.equal(shouldAskBackup(many(19, now - day), never, now), false);
  assert.equal(shouldAskBackup(many(20, now - day), never, now), true);
  assert.equal(shouldAskBackup(many(20, now - day), { at: 0, askedAt: now - 2 * day }, now), false);
  assert.equal(shouldAskBackup(many(20, now - day), { at: now - day / 2, askedAt: 0 }, now), false);
  assert.equal(shouldAskBackup(many(5, now - 40 * day), never, now), true);
  assert.equal(shouldAskBackup(many(4, now - 40 * day), never, now), false);
  assert.equal(shouldAskBackup(many(6, now - day), { at: now - 31 * day, askedAt: 0 }, now), true);
  assert.equal(unsavedDrinks(many(3, now), { at: now, askedAt: 0 }).length, 2);
  assert.match(backupLine(many(1, now), never), /Nunca.*1 bebida sin guardar/);
  assert.match(backupLine(many(3, now - day), { at: now, askedAt: 0 }), /todo guardado/);
});

test('Solo alcohol y agua: refrescos, cafés e infusiones no entran en ninguna categoría', () => {
  const chk = (over: Partial<Drink>) => checkDrink({ type: 'licor', variety: '', date: '2026-01-01', ...over } as Drink, '2026-12-22');
  for (const type of ['cerveza', 'vino', 'chupito', 'cubata', 'licor', 'otros'] as const)
    for (const brand of ['Coca-Cola', 'Coca Cola Zero', 'Fanta', 'Aquarius limón', 'Zumo de piña', 'Café con leche', 'Té verde', 'Red Bull', 'Mosto']) assert.match(chk({ type, brand }) ?? '', /alcohol/, `${type} ${brand}`);
  assert.ok(chk({ type: 'otros', brand: 'Manzanilla' }));
  assert.ok(chk({ type: 'licor', brand: 'Manzanilla' }));
  assert.equal(chk({ type: 'vino', brand: 'Manzanilla' }), null); // la de Sanlúcar
  assert.equal(chk({ type: 'vino', brand: 'La Guita', product: 'Manzanilla' }), null);
  assert.ok(chk({ type: 'otros', brand: 'Algo raro' })); // pide la graduación
  assert.equal(chk({ type: 'otros', brand: 'Algo raro', abv: 7 }), null);
  assert.ok(chk({ type: 'licor', brand: 'Algo raro', abv: 0 }));
  for (const brand of ['Agua', 'Agua con gas', 'Bezoya']) assert.equal(chk({ type: 'otros', brand }), null);
  assert.equal(chk({ type: 'cerveza', brand: 'Ámbar', variety: 'Sin alcohol', abv: 0 }), null);
  for (const over of [{ type: 'otros', variety: 'Sake' }, { type: 'coctel', variety: 'Café irlandés' }, { type: 'licor', brand: 'Licor de café' }, { type: 'coctel', variety: 'Agua de Valencia' }, { type: 'coctel', variety: 'Limonada con vodka' }] as Partial<Drink>[]) assert.equal(chk(over), null, JSON.stringify(over));
});

test('Solo alcohol y agua: todo el catálogo se puede apuntar', () => {
  for (const { key } of DRINK_TYPES)
    for (const q of ['', ...'abcdefghijklmnopqrstuvwxyz0123456789'])
      for (const s of searchCatalog(key, q, 5000)) {
        const f = s.fill;
        assert.equal(checkDrink({ type: key, brand: f.brand, product: f.product, variety: f.variety ?? '', abv: f.abv, ml: undefined, date: '2026-01-01' }, '2026-12-22'), null, `${key}: ${s.title}`);
      }
});

test('Escáner: los refrescos no se apuntan, el agua sí y los seltzers también', () => {
  assert.equal(classifyProduct(['en:beverages', 'en:carbonated-drinks', 'en:sodas', 'en:colas'], 'Coca-Cola').soft, true);
  assert.equal(classifyProduct(['en:beverages', 'en:non-alcoholic-beverages', 'en:fruit-juices'], 'Zumo de naranja').soft, true);
  assert.deepEqual(classifyProduct(['en:beverages', 'en:waters', 'en:spring-waters'], 'Bezoya'), { type: 'otros', variety: 'Agua' });
  assert.equal(classifyProduct(['en:alcoholic-beverages', 'en:carbonated-drinks'], 'Hard Seltzer', 5).soft, undefined);
  assert.equal(classifyProduct(['en:beverages', 'en:beers', 'en:non-alcoholic-beers'], 'Free Damm', 0).type, 'cerveza');
  assert.equal(classifyProduct(['en:alcoholic-beverages', 'en:gins'], 'Beefeater', 40).variety, 'Ginebra');
});

test('Cafés con alcohol, queimada, vino caliente y orujos', () => {
  const first = (q: string) => searchCatalog('coctel', q)[0];
  for (const [q, name] of [['café irlandés', 'Café irlandés'], ['irish coffee', 'Café irlandés'], ['asiático', 'Café asiático'], ['belmonte', 'Café belmonte'], ['barraquito', 'Barraquito'], ['cremaet', 'Cremaet'], ['trifasico', 'Trifásico'], ['queimada', 'Queimada'], ['vino caliente', 'Vino caliente'], ['glühwein', 'Vino caliente']]) assert.equal(first(q)?.title, name, q);
  assert.equal(searchCatalog('cerveza', 'irish stout')[0]?.title, "Murphy's Irish Stout");
  assert.deepEqual([first('queimada').fill.abv, first('queimada').fill.ml], [25, 60]);
  for (const type of ['licor', 'chupito'] as const) assert.equal(searchCatalog(type, 'orujo blanco', 20).filter((s) => s.title === 'Orujo blanco').length, 1);
  assert.equal(defaultAbv({ type: 'chupito', brand: 'Orujo blanco', variety: 'Licor' }), 40);
  assert.equal(defaultAbv({ type: 'licor', brand: 'Orujo de café', variety: 'Orujo' }), 40);
  assert.equal(defaultAbv({ type: 'licor', brand: 'Crema de orujo', variety: 'Crema' }), 17);
  assert.equal(defaultAbv({ type: 'licor', brand: 'Crema de orujo', variety: '' }), 35);
});

test('Importar: el resumen dice qué ha entrado, qué ya estaba y qué ha fallado', () => {
  const at = new Date(2026, 11, 22, 12);
  const two = [d({ type: 'cerveza', brand: 'Mahou', date: '2026-11-01' }), d({ type: 'vino', brand: 'Protos', date: '2026-11-05' })];
  const csv = toCsv(two);
  const r = importReport([], csv, at);
  assert.deepEqual([r.kind, r.title, r.fresh.length, r.notes.length], ['ok', '2 bebidas recuperadas', 2, 0]);
  assert.match(r.text, /^Del 1 nov 2026 al 5 nov 2026\.$/);
  assert.equal(importReport(two, csv, at).kind, 'same');
  const half = importReport([two[0]], csv, at);
  assert.equal(half.title, '1 bebida recuperada');
  assert.match(half.notes[0], /1 ya la tenías/);
  assert.match(importReport([], csv + '\r\nhola,cerveza', at).notes[0], /1 línea no se ha podido leer\. Línea 4/);
  assert.equal(importReport([], 'hola,que', at).title, 'Eso no es una copia de Cierrabares');
  assert.equal(importReport([], '  ', at).title, 'Está vacío');
  assert.equal(importReport([], toCsv([]), at).title, 'La copia no tiene bebidas');
  assert.equal(importReport([], 'fecha,tipo\nhola,cerveza', at).title, 'No he podido leer ninguna bebida');
});

test('Selector con casillas de distinto ancho: ida y vuelta entre posición y sitio', () => {
  const cells = [{ x: 0, w: 60 }, { x: 60, w: 80 }, { x: 140, w: 50 }];
  assert.deepEqual(cellAt(cells, 1), { mid: 100, w: 80 });
  assert.equal(cellAt(cells, 0.5).mid, 65);
  for (const p of [-0.2, 0, 0.4, 1, 1.7, 2, 2.1]) assert.ok(Math.abs(cellFrom(cells, cellAt(cells, p).mid) - p) < 1e-9);
  const same = equalCells(4, 25);
  assert.deepEqual(cellAt(same, 2.5), { mid: 75, w: 25 });
});

test('Carajillo de Baileys: nombre, graduación y búsqueda; Ordio con su gama', () => {
  const mk = (p: Partial<Drink>) => ({ id: 'x', type: 'licor', brand: '', variety: '', date: '2026-12-12', createdAt: 1, ...p }) as Drink;
  const b = mk({ brand: 'Baileys', variety: 'Carajillo', format: 'Carajillo', ml: 40 });
  assert.equal(drinkTitle(b), 'Carajillo de Baileys');
  assert.deepEqual(drinkMeta(b), []);
  assert.equal(drinkTitle(mk({ brand: 'Licor 43', product: 'Carajillo', variety: 'Carajillo' })), 'Carajillo de Licor 43'); // apuntados antes
  assert.equal(drinkTitle(mk({ format: 'Carajillo', variety: 'Carajillo' })), 'Carajillo');
  assert.equal(defaultAbv(b), 17);
  assert.equal(defaultAbv(mk({ brand: 'Ron', variety: 'Carajillo' })), 33);
  assert.equal(searchCatalog('licor', 'carajillo baileys')[0].fill.brand, 'Baileys');
  assert.notEqual(searchCatalog('licor', 'Baileys')[0].fill.variety, 'Carajillo');
  assert.equal(carajilloBases([mk({ brand: 'Magno', variety: 'Carajillo' })])[0], 'Magno');
  const ordio = searchCatalog('cerveza', 'ordio', 14);
  assert.equal(ordio.length, 11);
  assert.equal(searchCatalog('cerveza', 'matadragon')[0].fill.abv, 14);
});
