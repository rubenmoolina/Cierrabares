import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, countBy, filterByPeriod, normalize } from '../src/stats';
import { parseCsv, toCsv } from '../src/csv';
import { isValidDate } from '../src/dates';
import type { Drink } from '../src/types';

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
  d({ type: 'vino', brand: 'Protos', variety: 'Tempranillo', rating: 5, date: '2026-10-21', place: 'Casa' }),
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

test('computeStats: totales y rankings', () => {
  const s = computeStats(sample);
  assert.equal(s.total, 5);
  assert.equal(s.uniqueBrands, 3);
  assert.deepEqual(s.byType.map((t) => [t.type, t.count]), [['cerveza', 3], ['vino', 1], ['coctel', 1]]);
  assert.equal(s.topVarieties[0].name, 'Lager');
  assert.equal(s.topVarieties[0].count, 2);
  assert.equal(s.topProducts[0].count, 2);
  assert.equal(s.avgRating, 4.25);
  assert.equal(Number(s.avgAbv?.toFixed(2)), 5.67);
  assert.equal(s.firstDate, '2025-12-31');
  assert.equal(s.lastDate, '2026-11-08');
  assert.deepEqual(s.bestRated.map((b) => b.name), ['Estrella Galicia']);
  // Octubre y noviembre empatan a 2; en caso de empate gana el mes más antiguo.
  assert.deepEqual(s.busiestMonth, { month: '2026-10', count: 2 });
  assert.equal(s.byMonth[0].month, '2025-12');
});

test('computeStats con lista vacía no falla', () => {
  const s = computeStats([]);
  assert.equal(s.total, 0);
  assert.equal(s.avgRating, null);
  assert.equal(s.busiestMonth, null);
});

test('filterByPeriod', () => {
  const now = new Date(2026, 10, 22); // 22 nov 2026
  assert.equal(filterByPeriod(sample, 'all', now).length, 5);
  assert.equal(filterByPeriod(sample, 'year', now).length, 4);
  assert.equal(filterByPeriod(sample, 'month', now).length, 2);
});

test('CSV: ida y vuelta conserva los datos, incluso con comas, comillas y saltos de línea', () => {
  const tricky = d({ brand: 'Cruzcampo, "Especial"', variety: 'Rubia', notes: 'Línea 1\nLínea 2', abv: 4.8, rating: 3 });
  const csv = toCsv([tricky, ...sample]);
  const { drinks, errors } = parseCsv(csv);
  assert.deepEqual(errors, []);
  assert.equal(drinks.length, 6);
  assert.equal(drinks[0].brand, 'Cruzcampo, "Especial"');
  assert.equal(drinks[0].notes, 'Línea 1\nLínea 2');
  assert.equal(drinks[0].abv, 4.8);
  assert.equal(drinks[0].rating, 3);
  assert.equal(drinks[5].type, 'coctel');
  assert.equal(drinks[5].abv, undefined);
});

test('CSV: acepta punto y coma y reporta líneas inválidas', () => {
  const text = 'fecha;tipo;marca;variedad\n2026-01-05;vino;Protos;Tinto\n2026-13-40;vino;X;Y\n2026-01-06;batido;X;Y';
  const { drinks, errors } = parseCsv(text);
  assert.equal(drinks.length, 1);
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
