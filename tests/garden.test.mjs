import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as g from '../src/lib/garden.ts';
import { contains, resizeHandle, resizeTo, area } from '../src/lib/geometry.ts';
import { BAD, GOOD, PLANTS, expandPairs, relation } from '../src/lib/plants.ts';

const rec = (id, kind, data, extra = {}) => ({
  [id]: { id, kind, data, deleted: false, changedAt: 1, dirty: false, ...extra },
});
const bed = { type: 'beet', name: 'A', x: 1, y: 1, w: 2, h: 1, rotation: 0, year: 2026 };
const planting = (plantId, position, bedId = 'b@2026') => ({ bedId, plantId, position });
const garden = {
  ...rec('haus', 'item', { ...bed, type: 'haus', year: null }),
  ...rec('b@2026', 'item', bed),
  ...rec('p1@2026', 'planting', planting('tomate', 0)),
  ...rec('p2@2026', 'planting', planting('erdbeere', 1)),
};
const apply = (records, drafts) =>
  Object.assign({ ...records }, ...drafts.map((d) => rec(d.id, d.kind, d.data)));

test('Katalog: eindeutige IDs, nur bekannte Pflanzen, keine widersprüchlichen Paare', () => {
  const ids = new Set(PLANTS.map((p) => p.id));
  assert.equal(ids.size, PLANTS.length);
  const good = expandPairs(GOOD);
  const bad = expandPairs(BAD);
  for (const pair of [...good, ...bad]) {
    const [a, b] = pair.split('|');
    assert.ok(ids.has(a) && ids.has(b), `unbekannt: ${pair}`);
    assert.notEqual(a, b, `mit sich selbst: ${pair}`);
  }
  assert.deepEqual([...good].filter((pair) => bad.has(pair)), []);
});

test('Beetnachbarn sind symmetrisch und unterscheiden direkte Nachbarn', () => {
  assert.equal(relation('tomate', 'basilikum'), 'good');
  assert.equal(relation('basilikum', 'tomate'), 'good');
  assert.equal(relation('zwiebel', 'buschbohne'), 'bad');
  assert.equal(g.badNeighbours(['tomate', 'kartoffel'])[0].adjacent, true);
  assert.equal(g.badNeighbours(['tomate', 'salat', 'kartoffel'])[0].adjacent, false);
  assert.equal(g.badNeighbours(['tomate', 'salat', 'kartoffel', 'tomate'])[0].adjacent, true);
});

test('Vorschläge: gute Nachbarn zuerst, schlechte zuletzt', () => {
  const list = g.candidatesFor(garden, 'b@2026', 2026);
  assert.ok(list[0].good.length > 0 && list[0].bad.length === 0);
  assert.ok(list.at(-1).bad.length > 0);
});

test('Neues Jahr: leer, nur Beete (Mehrjährige bleiben), alles', () => {
  assert.equal(g.seasonDrafts(garden, 2026, 2027, 'empty').length, 1);
  const beds = apply(garden, g.seasonDrafts(garden, 2026, 2027, 'beds'));
  assert.deepEqual(g.plantingsOf(beds, 'b@2027').map((x) => x.plantId), ['erdbeere']);
  const all = apply(garden, g.seasonDrafts(garden, 2026, 2027, 'everything'));
  assert.equal(g.plantingsOf(all, 'b@2027').length, 2);
  assert.equal(g.plantingsOf(all, 'b@2026').length, 2);
  assert.deepEqual(g.yearsOf(all), [2026, 2027]);
  assert.deepEqual(g.itemsOfYear(all, 2027).map((x) => x.id).sort(), ['b@2027', 'haus']);
  assert.equal(g.seasonIds(all, 2027).length, 4);
});

test('Fruchtfolge warnt bei gleicher Familie, nicht bei Mehrjährigen', () => {
  const next = apply(garden, g.seasonDrafts(garden, 2026, 2027, 'beds'));
  const history = g.bedHistory(next, 'b@2027', 2027);
  assert.match(g.rotationHint(history, 'kartoffel'), /2026 stand hier Tomate/);
  assert.equal(g.rotationHint(history, 'erdbeere'), null);
  assert.equal(g.rotationHint(history, 'salat'), null);
});

test('Abgleich: neuerer Stand gewinnt, auch beim Löschen', () => {
  const remote = (changedAt, deleted = false) => ({ ...garden.haus, changedAt, deleted });
  assert.equal(g.mergeRemote(garden, [remote(1)]), garden);
  assert.equal(g.mergeRemote(garden, [remote(2, true)]).haus.deleted, true);
  const local = { ...garden, haus: { ...garden.haus, changedAt: 5, dirty: true } };
  assert.equal(g.mergeRemote(local, [remote(4)]).haus.dirty, true);
});

test('Gartenjahr wechselt im Oktober', () => {
  assert.equal(g.gardenYear(new Date(2026, 8, 30)), 2026);
  assert.equal(g.gardenYear(new Date(2026, 9, 1)), 2027);
});

test('Geometrie: Treffer, Größe ändern mit Drehung, Fläche', () => {
  const box = { x: 5, y: 5, w: 4, h: 1, rotation: 90 };
  assert.ok(contains(box, { x: 5, y: 6.9 }) && !contains(box, { x: 6.9, y: 5 }));
  const same = resizeTo(box, resizeHandle(box));
  for (const k of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(same[k] - box[k]) < 1e-9);
  assert.equal(area(g.DEFAULT_PLOT), 300);
});
