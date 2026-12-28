import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as g from '../src/lib/garden.ts';
import { aerialImage } from '../src/lib/aerial.ts';
import {
  area, contains, CORNERS, resizeHandle, resizeTo, rotate, turnHandle, turnTo,
} from '../src/lib/geometry.ts';
import * as f from '../src/lib/franck.ts';
import { needsText, plantById, relation, setPlants, spacingText, timesText } from '../src/lib/plants.ts';

// Erfundene Testpflanzen; die echten Daten liegen nur in der Datenbank.
const plant = (id, family, franck, rel = {}, extra = {}) => ({
  id, name: id[0].toUpperCase() + id.slice(1), family, color: '#FFFFFF', light: 'Sonne', feed: 3,
  franck, row: 80, plant: 50, perennial: false, times: [], rel, ...extra,
});
setPlants([
  plant('tomate', 'Nacht', ['A'], { salat: 2, basilikum: 1, kartoffel: -1 }, {
    old: ['alttomate'],
    times: [{ name: 'Freiland', pre: [6, 8], plant: [13, 14], harvest: [19, 28] }],
  }),
  plant('kartoffel', 'Nacht', ['A', 'B'], { tomate: -1 }),
  plant('salat', 'Korb', ['C'], { tomate: 2 }),
  plant('zwiebel', 'Lauch', ['B']),
  plant('basilikum', 'Lippen', [], { tomate: 1 }),
  plant('erdbeere', 'Rosen', ['A'], {}, { perennial: true, times: [{ harvest: [15, 20], from: 2 }] }),
]);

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

const b26 = { ...bed, id: 'b@2026' };
const b27 = { ...bed, id: 'b@2027', year: 2027 };

test('Pflanzentexte, alte Kennungen und unbekannte Pflanzen', () => {
  assert.equal(plantById('alttomate').id, 'tomate');
  assert.equal(plantById('gibtsnicht').name, 'Unbekannte Pflanze');
  assert.equal(needsText(plantById('kartoffel')), 'A/B-Reihe · Starkzehrer · Sonne');
  assert.equal(spacingText(plantById('tomate')), 'Reihen 80 cm, Pflanzen 50 cm');
  assert.deepEqual(timesText(plantById('tomate')), [
    'Freiland: vorziehen Anf. März bis Ende März, pflanzen Mitte Mai bis Ende Mai, ernten Mitte Juli bis Mitte Okt.',
  ]);
  assert.match(timesText(plantById('erdbeere'))[0], /ab dem 2\. Jahr/);
});

test('Nachbarn: direkte und entfernte, auch mit alter Kennung', () => {
  assert.equal(relation('alttomate', 'salat'), 'great');
  assert.equal(relation('salat', 'zwiebel'), 'neutral');
  const near = [['tomate'], ['kartoffel']];
  const far = [['tomate'], ['salat'], ['kartoffel']];
  assert.equal(g.badNeighbours(near)[0].adjacent, true);
  assert.equal(g.badNeighbours([['tomate', 'kartoffel']])[0].adjacent, true);
  assert.equal(g.badNeighbours(far)[0].adjacent, false);
  assert.equal(g.badNeighbours(far, true).length, 0);
});

test('Vorschläge: gute Nachbarn zuerst, schlechte zuletzt, in Reihen zählt zuerst die Art', () => {
  const list = g.candidatesFor(garden, b26);
  assert.equal(list[0].plant.id, 'salat');
  assert.equal(list.at(-1).plant.id, 'kartoffel');
  const rows = { ...b26, h: 4, franck: f.DEFAULT_FRANCK };
  const row2 = g.candidatesFor(garden, rows, 2);
  assert.ok(row2.findIndex((c) => c.plant.id === 'zwiebel') < row2.findIndex((c) => !c.fits));
  assert.equal(row2.find((c) => c.plant.id === 'salat').fits, false);
});

test('Reihenmischkultur: Rhythmus, Lage im Beet, Verteilung', () => {
  const franck = f.DEFAULT_FRANCK;
  assert.equal(f.rowCount({ w: 12, h: 8 }, franck), 24);
  assert.equal(f.rowCount({ w: 1, h: 0.3 * 7 }, { ...franck, spacing: 0.3 }), 7);
  assert.equal(f.rowCount({ w: 1.3, h: 16 }, { ...franck, lengthwise: true }), 2);
  assert.equal([0, 1, 2, 3, 4].map((r) => f.rowType(franck, r)).join(''), 'ACBCA');
  assert.deepEqual(f.arrange([['C'], ['A'], ['A'], [], ['B']], franck, 8), [1, 0, 4, 2, 6]);
  assert.deepEqual(f.arrange([['A'], ['A'], ['A']], franck, 2), [0, 1, 1]);
});

test('Reihenmischkultur: jedes Jahr eine halbe Reihe, nach 8 Jahren wieder A auf A', () => {
  const rows = 8;
  let franck = f.DEFAULT_FRANCK;
  let row = 0;
  const seen = [f.rowCenter(franck, row)];
  for (let year = 1; year <= 16; year++) {
    const type = f.rowType(franck, row);
    const shift = f.shiftYear({ w: rows * 0.5, h: 1 }, franck);
    row = shift.move(row);
    franck = shift.franck;
    assert.equal(f.rowType(franck, row), type, `Jahr ${year}`);
    seen.push(f.rowCenter(franck, row));
    const step = (seen[year] - seen[year - 1] + rows * franck.spacing) % (rows * franck.spacing);
    assert.ok(Math.abs(step - franck.spacing / 2) < 1e-9);
  }
  assert.equal(new Set(seen.slice(0, 16)).size, 16);
  // Am Platz der ersten A-Reihe steht erst im 9. Jahr wieder eine A-Reihe.
  const spot = 0.125;
  franck = f.DEFAULT_FRANCK;
  const types = [];
  for (let year = 0; year <= 8; year++) {
    const hit = [...Array(rows).keys()].find((r) => Math.abs(f.rowCenter(franck, r) - spot) < 1e-9);
    types.push(hit === undefined ? '-' : f.rowType(franck, hit));
    franck = f.shiftYear({ w: rows * 0.5, h: 1 }, franck).franck;
  }
  assert.equal(types.join(''), 'A-C-B-C-A');
});

test('Reihenmischkultur im neuen Jahr: Reihen rücken, Mehrjährige bleiben, Fruchtfolge je Platz', () => {
  const franck = { ...f.DEFAULT_FRANCK, half: 1 };
  const start = {
    ...rec('b@2026', 'item', { ...bed, w: 4, franck }),
    ...rec('t@2026', 'planting', planting('tomate', 7)),
    ...rec('e@2026', 'planting', planting('erdbeere', 3)),
  };
  const next = apply(start, g.seasonDrafts(start, 2026, 2027, 'everything'));
  assert.deepEqual(next['b@2027'].data.franck, { spacing: 0.5, start: 3, half: 0 });
  assert.equal(next['t@2027'].data.position, 0);
  assert.equal(next['e@2027'].data.position, 3);
  assert.equal(next['t@2026'].data.position, 7);
  const bedNow = { ...next['b@2027'].data, id: 'b@2027' };
  assert.equal(g.rotationHint(next, bedNow, 'kartoffel', 0), null);
  const still = { ...bedNow, franck };
  assert.match(g.rotationHint(next, still, 'kartoffel', 7), /2026 stand hier Tomate/);
  assert.equal(g.rotationHint(next, still, 'kartoffel', 6), null);
});

const near = (p, q) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 1e-6, JSON.stringify([p, q]));

test('Reihen ausrichten: bisherige Lage bleibt, schräge Reihen passen ins Beet', () => {
  const box = { x: 10, y: 20, w: 4, h: 2, rotation: 30 };
  const franck = f.DEFAULT_FRANCK;
  const across = f.rowLines(box, franck);
  assert.equal(across.length, 8);
  across.forEach(({ a, b }, i) => {
    near({ x: a.x, y: Math.min(a.y, b.y) }, { x: -2 + f.rowCenter(franck, i), y: -1 });
    near({ x: b.x, y: Math.max(a.y, b.y) }, { x: a.x, y: 1 });
  });
  near(f.rowLines(box, { ...franck, lengthwise: true })[0].a, { x: -2, y: -1 + 0.125 });
  for (const angle of [10, 45, 60, 135, 170]) {
    for (const { a, b } of f.rowLines(box, { ...franck, angle }))
      for (const p of [a, b]) assert.ok(Math.abs(p.x) < 2 + 1e-6 && Math.abs(p.y) < 1 + 1e-6);
  }
  const stroke = (degrees) => {
    const to = rotate({ x: 1, y: 0 }, degrees);
    return f.alignRows(box, franck, box, { x: box.x + to.x, y: box.y + to.y });
  };
  assert.equal(stroke(30).angle, 0);
  assert.equal(stroke(30 + 180 - 2).angle, 0);
  assert.equal(stroke(30 + 60).angle, 60);
  assert.equal(f.alignRows(box, franck, box, box), null);
});

test('Reihen zeichnen: kürzen, parallel einrasten, Rhythmus nach Lage statt Zeichenfolge', () => {
  const box = { ...bed, x: 0, y: 0, w: 4, h: 2 };
  let franck = { ...f.DEFAULT_FRANCK, lines: [] };
  const draw = (x, tilt = 0) => {
    franck = f.drawRow(box, franck, { x, y: -3 }, { x: x + tilt, y: 3 });
  };
  draw(0);
  near(franck.lines[0].a, { x: 0, y: -1 });
  draw(1, 0.3);
  assert.ok(Math.abs(franck.lines[1].a.x - franck.lines[1].b.x) < 1e-9);
  draw(1.5);
  draw(-1);
  assert.equal(franck.lines.map((x) => x.type).join(''), 'ACBC');
  assert.deepEqual(f.rowOrder(box, franck), [3, 0, 1, 2]);
  const between = f.drawRow(box, franck, { x: 0.5, y: -1 }, { x: 0.5, y: 1 });
  const inOrder = (x) => f.rowOrder(box, x).map((i) => x.lines[i].type).join('');
  assert.equal(inOrder(between), 'CACBC');
  const custom = { ...franck, lines: franck.lines.map((x) => ({ ...x, type: 'A' })) };
  assert.equal(inOrder(f.drawRow(box, custom, { x: 1.8, y: -1 }, { x: 1.8, y: 1 })), 'AAAAC');
  assert.equal(f.drawRow(box, franck, { x: 9, y: 0 }, { x: 9, y: 1 }), null);
  assert.ok(Math.abs(f.rowGap(franck) - 0.5) < 1e-9);
  const moved = f.moveRow({ ...box, rotation: 90 }, franck, 0, 'both', { x: 0, y: 0.5 });
  near(moved.lines[0].a, { x: 0.5, y: -1 });
  const shift = f.shiftYear(box, franck);
  assert.deepEqual([0, 1, 2, 3, 7].map(shift.move), [1, 2, 3, 0, 7]);
  [0, 1, 2, 3].forEach((i) => assert.equal(shift.franck.lines[shift.move(i)].type, franck.lines[i].type));
  // Reihen bleiben im Plan liegen, wenn das Beet an einer Ecke größer gezogen wird.
  const old = { ...box, rotation: 40, franck };
  const big = f.keepRows(old, resizeTo(old, { x: 9, y: 9 }));
  const world = (item, p) => {
    const q = rotate(p, item.rotation);
    return { x: item.x + q.x, y: item.y + q.y };
  };
  near(world(old, franck.lines[2].b), world(big, big.franck.lines[2].b));
});

test('Gezeichnete Reihen: Nachbarn nach Lage, wartende Pflanzen, Reihe löschen', () => {
  const line = (x, type) => ({ a: { x, y: -1 }, b: { x, y: 1 }, type });
  const franck = { ...f.DEFAULT_FRANCK, lines: [line(0, 'A'), line(1, 'A'), line(0.5, 'C')] };
  const drawn = { ...bed, w: 4, h: 2, franck, id: 'b@2026' };
  const records = {
    ...rec('b@2026', 'item', { ...drawn, id: undefined }),
    ...rec('t@2026', 'planting', planting('tomate', 0)),
    ...rec('k@2026', 'planting', planting('kartoffel', 1)),
    ...rec('s@2026', 'planting', planting('salat', 2)),
    ...rec('z@2026', 'planting', planting('zwiebel', 5)),
  };
  const rows = g.bedRows(drawn, g.plantingsOf(records, 'b@2026'));
  assert.deepEqual(rows, [['tomate'], ['kartoffel'], ['salat']]);
  assert.equal(g.badNeighbours(rows, true).length, 1);
  assert.equal(g.badNeighbours(g.rowsSideBySide(drawn, rows), true).length, 0);
  const { drafts, removed } = g.rowRemoval(records, drawn, 1);
  assert.deepEqual(removed, ['k@2026']);
  assert.deepEqual(drafts.map((d) => d.data.position), [undefined, 1, 4]);
  assert.equal(drafts[0].data.franck.lines.length, 2);
});

test('Beet im Beet: wandert und dreht mit, löst sich draußen, Kopie und neues Jahr', () => {
  const outer = { ...bed, x: 10, y: 10, w: 6, h: 4, id: 'o@2026' };
  const inner = { ...bed, x: 12, y: 10, w: 1, h: 1, id: 'i@2026', inside: 'o' };
  const items = [outer, inner, { ...inner, id: 'k@2026', w: 0.5, h: 0.5, inside: 'i' }];
  assert.deepEqual(g.innerBeds(items, 'o@2026').map((x) => x.id), ['i@2026', 'k@2026']);
  const [first, second] = g.carriedBeds(items, { ...outer, x: 20, rotation: 90 });
  near(first, { x: 20, y: 12 });
  assert.equal(second.rotation, 90);
  assert.equal(g.carriedBeds(items, { ...outer, x: 11, w: 8 }).length, 0);
  assert.equal(g.itemDrafts(items, { ...inner, x: 11 })[0].data.inside, 'o');
  assert.equal(g.itemDrafts(items, { ...inner, x: 30 })[0].data.inside, undefined);
  assert.equal(g.possibleOuter(items, { ...inner, inside: undefined }).id, 'o@2026');
  assert.equal(g.possibleOuter(items, outer), undefined);
  let n = 0;
  const copy = g.copyDrafts(items, outer, () => `n${n++}`);
  assert.deepEqual(copy.map((d) => [d.id, d.data.inside]), [['n0@2026', undefined], ['n1@2026', 'n0'], ['n2@2026', 'n1']]);
  const records = Object.assign({}, ...items.map(({ id, ...data }) => rec(id, 'item', data)));
  const next = apply(records, g.seasonDrafts(records, 2026, 2027, 'beds'));
  assert.equal(g.innerBeds(g.itemsOfYear(next, 2027), 'o@2027').length, 2);
  assert.equal(g.depthOf(items, items[2]), 2);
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
  assert.match(g.rotationHint(next, b27, 'kartoffel'), /2026 stand hier Tomate/);
  assert.equal(g.rotationHint(next, b27, 'erdbeere'), null);
  assert.equal(g.rotationHint(next, b27, 'salat'), null);
  assert.equal(g.bedHistory(next, 'b@2027', 2027)[0].year, 2026);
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
  for (const corner of CORNERS) {
    const same = resizeTo(box, resizeHandle(box, corner), corner);
    for (const k of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(same[k] - box[k]) < 1e-9);
    const opposite = { x: -corner.x, y: -corner.y };
    const grown = resizeTo(box, { x: 5 - corner.y * 3, y: 5 + corner.x * 4 }, corner);
    const [a, b] = [resizeHandle(box, opposite), resizeHandle(grown, opposite)];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-9);
    assert.ok(grown.w > box.w && grown.h > box.h);
  }
  for (const rotation of [0, 37, 90, 200, 359])
    assert.equal(turnTo(box, turnHandle({ ...box, rotation }, 1)).rotation, rotation);
  const square = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 15 }, { x: 0, y: 15 }];
  assert.equal(area(square), 300);
});

test('Luftbild deckt das Grundstück mit Rand ab', () => {
  const image = aerialImage([{ x: 0, y: 0 }, { x: 20, y: 10 }], { e: 1000, n: 5000 });
  assert.deepEqual([image.x, image.y, image.w, image.h], [-5, -5, 30, 20]);
  assert.match(image.uri, /BBOX=995,4985,1025,5005&WIDTH=300&HEIGHT=200$/);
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
