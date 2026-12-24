import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as g from '../src/lib/garden.ts';
import { contains, resizeHandle, resizeTo, area } from '../src/lib/geometry.ts';
import { BAD_PAIRS, GOOD_PAIRS, relation } from '../src/lib/companions.ts';
import { PLANTS, needsText, plantById, spacingText } from '../src/lib/plants.ts';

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

test('Katalog: eindeutige IDs, nur bekannte Pflanzen, gültige Ansprüche', () => {
  const ids = new Set(PLANTS.map((p) => p.id));
  assert.equal(ids.size, PLANTS.length);
  assert.equal(new Set(PLANTS.map((p) => p.name)).size, PLANTS.length);
  for (const pair of [...GOOD_PAIRS, ...BAD_PAIRS]) {
    const [a, b] = pair.split('|');
    assert.ok(ids.has(a) && ids.has(b), `unbekannt: ${pair}`);
  }
  for (const plant of PLANTS) {
    assert.ok(['S', 'SH', 'H'].includes(plant.site.value), plant.id);
    assert.ok([1, 2, 3].includes(plant.water.value), plant.id);
    assert.ok([1, 2, 3].includes(plant.feed.value), plant.id);
    const { row, plant: inRow } = plant.spacing.value;
    assert.ok(row >= 10 && row <= 300 && inRow >= 0 && inRow <= row, plant.id);
  }
  assert.equal(needsText(plantById('tomate')), 'Starkzehrer · sonnig · viel Wasser');
  assert.equal(spacingText(plantById('tomate')), 'Reihen 80 cm, Pflanzen 50 cm');
  assert.match(needsText(plantById('spargel')), /^ca\. Starkzehrer/);
});

test('Beetnachbarn sind symmetrisch und unterscheiden direkte Nachbarn', () => {
  assert.equal(relation('tomate', 'basilikum'), 'good');
  assert.equal(relation('basilikum', 'tomate'), 'good');
  assert.equal(relation('zwiebel', 'buschbohne'), 'bad');
  assert.equal(relation('moehre', 'zwiebel'), 'disputed');
  assert.deepEqual(g.badNeighbours(['moehre', 'zwiebel']), []);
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
  const square = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 15 }, { x: 0, y: 15 }];
  assert.equal(area(square), 300);
});

test('Flurstück 1508: plausible Fläche und keine sich kreuzenden Kanten', () => {
  const pts = g.DEFAULT_PLOT;
  assert.ok(Math.abs(area(pts) - 4140) < 60, `Fläche ${area(pts)}`);
  const cross = (a, b, c, d) => {
    const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  };
  const n = pts.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      assert.ok(!cross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n]), `Kanten ${i} und ${j}`);
    }
});
