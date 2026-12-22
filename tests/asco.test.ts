import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_CARDS, cardsForNight, freshCards, lineFor, nightFacts, nightLevel, summarize } from '../src/asco';
import { currentNight, nightOf } from '../src/nights';
import type { Drink } from '../src/types';

let id = 0;
function d(p: Partial<Drink>): Drink {
  id += 1;
  return { id: String(id), type: 'cerveza', brand: '', variety: '', date: '2026-12-12', createdAt: new Date(2026, 11, 12, 22, 0).getTime() + id, ...p } as Drink;
}
const at = (date: string, h: number, p: Partial<Drink> = {}) => {
  const [y, m, day] = date.split('-').map(Number);
  return d({ date, createdAt: new Date(y, m - 1, day, h, 0).getTime(), ...p });
};

test('la madrugada del domingo cuenta en la noche del sábado', () => {
  assert.equal(nightOf(at('2026-12-13', 2)), '2026-12-12');
  assert.equal(nightOf(at('2026-12-13', 7)), '2026-12-13');
  // añadida con retraso: sin hora conocida, vale su fecha
  assert.equal(nightOf(d({ date: '2026-12-10', createdAt: new Date(2026, 11, 13, 2).getTime() })), '2026-12-10');
  assert.equal(currentNight(new Date(2026, 11, 13, 3)), '2026-12-12');
  assert.equal(currentNight(new Date(2026, 11, 13, 20)), '2026-12-13');
});

test('10 cervezas: estopa; 5 cubatas: la llave no entra', () => {
  const beers = Array.from({ length: 10 }, () => at('2026-12-12', 22, { format: 'Tercio' }));
  const f = nightFacts('2026-12-12', beers);
  const ids = cardsForNight(f).map((e) => e.card.id);
  assert.ok(ids.includes('cana10') && ids.includes('cana6') && ids.includes('cana3'));
  assert.equal(nightLevel(f.score), 'Vas como estopa');
  const cub = Array.from({ length: 5 }, () => at('2026-12-12', 23, { type: 'cubata', variety: 'Ron', format: 'Normal' }));
  const e = cardsForNight(nightFacts('2026-12-12', cub)).find((x) => x.card.id === 'cub5')!;
  assert.match(lineFor(e), /5 cubatas/);
});

test('litrona y yonkilata', () => {
  const f = nightFacts('2026-12-12', [at('2026-12-12', 22, { format: 'Litrona' }), at('2026-12-12', 22, { format: 'Yonkilata 50' })]);
  const ids = cardsForNight(f).map((e) => e.card.id);
  assert.ok(ids.includes('litrona') && ids.includes('yonki'));
});

test('madrugada de 4 a 6 y carajillo', () => {
  const ds = [at('2026-12-13', 5, { type: 'licor', format: 'Carajillo', variety: 'Carajillo' })];
  const ids = cardsForNight(nightFacts('2026-12-12', ds)).map((e) => e.card.id);
  assert.ok(ids.includes('madruga') && ids.includes('caraj'));
});

test('freshCards no repite lo ya avisado', () => {
  const ds = Array.from({ length: 3 }, () => at('2026-12-12', 22));
  const first = freshCards(ds, '2026-12-12', []);
  assert.equal(first[0].card.id, 'cana3');
  assert.equal(freshCards(ds, '2026-12-12', ['2026-12-12:cana3']).length, 0);
});

test('resumen: puntos, peor noche y rachas', () => {
  const ds = [at('2026-12-10', 22), at('2026-12-11', 22), at('2026-12-12', 22), at('2026-12-12', 23), at('2026-12-12', 23)];
  const s = summarize(ds);
  assert.ok(s.tally.some((t) => t.card.id === 'racha3'));
  assert.equal(s.worst?.key, '2026-12-12');
  assert.equal(s.points, s.nights.flatMap((n) => n.cards).concat(s.periodCards).reduce((a, e) => a + e.card.pts, 0));
});

test('las tarjetas tienen frases y puntos válidos', () => {
  for (const c of ALL_CARDS) {
    assert.ok(c.line.length > 0);
    assert.ok(c.pts >= 50 && c.pts <= 4500, c.id);
    assert.ok(c.name && c.hint && c.category);
  }
  assert.equal(new Set(ALL_CARDS.map((c) => c.id)).size, ALL_CARDS.length);
});

import { RANKS, rankFor } from '../src/asco';
test('rangos: suben con las chapas y el primero es para todos', () => {
  assert.equal(rankFor(0).index, 0);
  assert.equal(rankFor(500).index, 1);
  assert.equal(rankFor(19999).index, 5);
  assert.equal(rankFor(1e9).index, RANKS.length - 1);
  assert.equal(rankFor(1e9).next, null);
  assert.ok(RANKS.every((r, i) => i === 0 || r.from > RANKS[i - 1].from));
});

test('easter eggs: Nochebuena, agua, casa de mi madre y carajillo de obrero', () => {
  const ids = (ds: Drink[], k: string) => cardsForNight(nightFacts(k, ds)).map((e) => e.card.id);
  const nb = [1, 2, 3].map(() => at('2026-12-24', 22));
  assert.ok(ids(nb, '2026-12-24').includes('nochebuena'));
  assert.ok(!ids(nb.slice(0, 2), '2026-12-24').includes('nochebuena'));
  assert.ok(ids([at('2026-12-12', 21, { type: 'otros', brand: 'Agua' })], '2026-12-12').includes('agua'));
  assert.ok(!ids([at('2026-12-12', 21, { type: 'licor', variety: 'Aguardiente' })], '2026-12-12').includes('agua'));
  assert.ok(ids([at('2026-12-12', 21, { place: 'Casa de mi madre' })], '2026-12-12').includes('madre'));
  assert.ok(ids([at('2026-12-12', 8, { type: 'licor', format: 'Carajillo', variety: 'Carajillo' })], '2026-12-12').includes('obrero'));
  assert.ok(ids([at('2026-11-13', 22)], '2026-11-13').includes('supersticion')); // viernes 13
  assert.ok(!ids([at('2026-12-12', 22)], '2026-12-12').includes('supersticion'));
});

test('no llames a tu ex: 4 bebidas con alguna de madrugada', () => {
  const ds = [at('2026-12-12', 22), at('2026-12-12', 23), at('2026-12-13', 0), at('2026-12-13', 2)];
  const ids = cardsForNight(nightFacts('2026-12-12', ds)).map((e) => e.card.id);
  assert.ok(ids.includes('ex'));
  const early = [at('2026-12-12', 20), at('2026-12-12', 21), at('2026-12-12', 22), at('2026-12-12', 23)];
  assert.ok(!cardsForNight(nightFacts('2026-12-12', early)).map((e) => e.card.id).includes('ex'));
});

test('el agua da su tarjeta sin sumar alcohol ni bebidas; «Agua de Valencia» sí lleva', () => {
  const w = at('2026-12-12', 21, { type: 'otros', brand: 'Agua' });
  const r = summarize([w]);
  assert.deepEqual(r.tally.map((t) => t.card.id), ['agua']);
  assert.equal(r.nights[0].facts.ube, 0);
  assert.equal(r.nights[0].facts.n, 0);
  assert.ok(summarize([at('2026-12-12', 21, { type: 'otros', brand: 'Agua de Valencia' })]).nights[0].facts.ube > 0);
});
