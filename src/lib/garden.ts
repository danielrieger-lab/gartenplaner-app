/** Reine Garten-Logik ohne Speicher und Oberfläche. */
import { fitsRow, rowCount, rowGap, rowLines, rowOrder, rowType, shiftYear } from './franck';
import { contains, midpoint, rotate, segmentDistance, toLocal } from './geometry';
import { PARCEL_1508 } from './parcel';
import { allPlants, plantById, relation, type Plant, type Relation } from './plants';
import type {
  Draft,
  GardenRecord,
  Item,
  ItemKind,
  Planting,
  Point,
  Records,
  WithId,
} from './types';

export const PLOT_ID = 'plot';
/** Ohne gespeicherte Form gilt das echte Grundstück. */
export const DEFAULT_PLOT: Point[] = PARCEL_1508;
/** So viele Jahre sollte eine Pflanzenfamilie im selben Beet pausieren. */
export const ROTATION_YEARS = 3;

export const isBed = (type: ItemKind) => type === 'beet' || type === 'hochbeet';

/** Ab Oktober wird schon das nächste Gartenjahr geplant. */
export const gardenYear = (date = new Date()) =>
  date.getFullYear() + (date.getMonth() >= 9 ? 1 : 0);

export function plotPoints(records: Records): Point[] {
  const plot = records[PLOT_ID];
  return plot?.kind === 'plot' && !plot.deleted ? plot.data.points : DEFAULT_PLOT;
}

export function plotOrigin(records: Records) {
  const plot = records[PLOT_ID];
  return plot?.kind === 'plot' && !plot.deleted ? plot.data.origin : undefined;
}

export function allItems(records: Records): WithId<Item>[] {
  return Object.values(records).flatMap((r) =>
    r.kind === 'item' && !r.deleted ? [{ ...r.data, id: r.id }] : [],
  );
}

export function itemsOfYear(records: Records, year: number): WithId<Item>[] {
  return allItems(records).filter((item) => item.year === null || item.year === year);
}

export function plantingsOf(records: Records, bedId: string): WithId<Planting>[] {
  return Object.values(records)
    .flatMap((r) =>
      r.kind === 'planting' && !r.deleted && r.data.bedId === bedId
        ? [{ ...r.data, id: r.id }]
        : [],
    )
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

/** Alle Beete, die in diesem Beet liegen, auch über mehrere Stufen. */
export function innerBeds(items: WithId<Item>[], id: string): WithId<Item>[] {
  const found: WithId<Item>[] = [];
  const roots = [rootId(id)];
  for (const root of roots) {
    for (const item of items) {
      if (item.inside !== root || roots.includes(rootId(item.id))) continue;
      found.push(item);
      roots.push(rootId(item.id));
    }
  }
  return found;
}

export const outerBed = (items: WithId<Item>[], item: Item) =>
  item.inside ? items.find((x) => isBed(x.type) && rootId(x.id) === item.inside) : undefined;

/** Wie viele Beete um dieses herum liegen; innere werden über den äußeren gezeichnet. */
export function depthOf(items: WithId<Item>[], item: WithId<Item>): number {
  let depth = 0;
  let outer = outerBed(items, item);
  while (outer && depth < 10) {
    depth++;
    outer = outerBed(items, outer);
  }
  return depth;
}

/** Kleinstes Beet, auf dem dieses Beet liegt, ohne dass die beiden verbunden sind. */
export function possibleOuter(items: WithId<Item>[], bed: WithId<Item>) {
  if (!isBed(bed.type) || outerBed(items, bed)) return undefined;
  const own = new Set([bed.id, ...innerBeds(items, bed.id).map((x) => x.id)]);
  return items
    .filter((x) => isBed(x.type) && !own.has(x.id) && x.w * x.h > bed.w * bed.h && contains(x, bed))
    .sort((a, b) => a.w * a.h - b.w * b.h)[0];
}

/** Innere Beete an ihrem neuen Platz, wenn das äußere verschoben oder gedreht wird. */
export function carriedBeds(items: WithId<Item>[], next: WithId<Item>): WithId<Item>[] {
  const before = items.find((x) => x.id === next.id);
  // Beim Ändern der Größe bleiben die inneren Beete liegen.
  if (!before || before.w !== next.w || before.h !== next.h) return [];
  if (before.x === next.x && before.y === next.y && before.rotation === next.rotation) return [];
  return innerBeds(items, next.id).map((item) => {
    const p = rotate(toLocal(before, item), next.rotation);
    const rotation = (item.rotation + next.rotation - before.rotation + 360) % 360;
    return { ...item, x: next.x + p.x, y: next.y + p.y, rotation };
  });
}

const itemDraft = ({ id, ...data }: WithId<Item>): Draft => ({ id, kind: 'item', data });

/** Speichert ein Element samt mitwandernder Beete. Wer sein äußeres Beet verlässt, wird gelöst. */
export function itemDrafts(items: WithId<Item>[], next: WithId<Item>): Draft[] {
  const before = items.find((x) => x.id === next.id);
  const outer = outerBed(items, next);
  const moved = before && (before.x !== next.x || before.y !== next.y);
  const left = moved && outer && !contains(outer, next);
  return [left ? { ...next, inside: undefined } : next, ...carriedBeds(items, next)].map(itemDraft);
}

/** Kopie neben dem Original, samt der Beete darin, ohne Bepflanzung. */
export function copyDrafts(
  items: WithId<Item>[],
  item: WithId<Item>,
  newId: () => string,
): Draft[] {
  const all = [item, ...innerBeds(items, item.id)];
  const roots = new Map(all.map((x) => [rootId(x.id), newId()]));
  return all.map((x) => {
    const root = roots.get(rootId(x.id)) as string;
    return itemDraft({
      ...x,
      id: x.year === null ? root : yearId(root, x.year),
      name: x === item ? `${x.name} (Kopie)` : x.name,
      x: x.x + 1,
      y: x.y + 1,
      inside: x.inside && (roots.get(x.inside) ?? x.inside),
    });
  });
}

/** Löscht eine gezeichnete Reihe mit ihren Pflanzen; spätere Reihen rücken in der Nummer nach. */
export function rowRemoval(records: Records, bed: WithId<Item>, row: number) {
  const plantings = plantingsOf(records, bed.id);
  const lines = bed.franck?.lines?.filter((_, i) => i !== row);
  const drafts: Draft[] = [
    itemDraft({ ...bed, franck: bed.franck && { ...bed.franck, lines } }),
    ...plantings
      .filter((x) => x.position > row)
      .map(({ id, ...data }) => ({
        id,
        kind: 'planting' as const,
        data: { ...data, position: data.position - 1 },
      })),
  ];
  return { drafts, removed: plantings.filter((x) => x.position === row).map((x) => x.id) };
}

/** Pflanzen je Reihe. Ohne Reihenmischkultur bildet jede Pflanzung eine eigene Reihe. */
export function bedRows(bed: Item, plantings: Planting[]): string[][] {
  if (!bed.franck) return plantings.map((x) => [x.plantId]);
  const rows: string[][] = Array.from({ length: rowCount(bed, bed.franck) }, () => []);
  // Bei gezeichneten Reihen warten überzählige Pflanzen, bis ihre Reihe gezeichnet ist.
  const last = bed.franck.lines ? Infinity : rows.length - 1;
  for (const x of plantings) rows[Math.min(x.position, last)]?.push(x.plantId);
  return rows;
}

/** Dieselben Reihen in der Folge, in der sie nebeneinander liegen. */
export function rowsSideBySide(bed: Item, rows: string[][]): string[][] {
  return bed.franck ? rowOrder(bed, bed.franck).map((row) => rows[row]) : rows;
}

export function yearsOf(records: Records, fallback = gardenYear()): number[] {
  const years = new Set<number>();
  for (const r of Object.values(records)) {
    if (r.deleted) continue;
    if (r.kind === 'season') years.add(r.data.year);
    if (r.kind === 'item' && r.data.year !== null) years.add(r.data.year);
  }
  if (years.size === 0) years.add(fallback);
  return [...years].sort((a, b) => a - b);
}

/**
 * Beete und Pflanzungen tragen das Jahr im Schlüssel ("abc@2027"). Dadurch ist dasselbe Beet
 * über die Jahre erkennbar, und zwei Geräte legen beim Jahreswechsel nichts doppelt an.
 */
export const rootId = (id: string) => id.split('@')[0];
export const yearId = (id: string, year: number) => `${rootId(id)}@${year}`;

export type SeasonMode = 'empty' | 'beds' | 'everything';

/**
 * Neues Gartenjahr: "empty" ganz ohne Beete, "beds" mit leeren Beeten (Mehrjährige bleiben),
 * "everything" mit Beeten und kompletter Bepflanzung. Das alte Jahr bleibt unverändert.
 * Mit Reihenmischkultur rücken die Reihen dabei eine halbe Reihe weiter, Mehrjährige bleiben stehen.
 */
export function seasonDrafts(
  records: Records,
  from: number,
  year: number,
  mode: SeasonMode,
): Draft[] {
  const drafts: Draft[] = [{ id: `season@${year}`, kind: 'season', data: { year } }];
  if (mode === 'empty') return drafts;
  for (const { id, ...bed } of allItems(records)) {
    if (bed.year !== from) continue;
    const bedId = yearId(id, year);
    const shift = bed.franck && shiftYear(bed, bed.franck);
    drafts.push({
      id: bedId,
      kind: 'item',
      data: { ...bed, year, ...(shift && { franck: shift.franck }) },
    });
    for (const { id: plantingId, ...planting } of plantingsOf(records, id)) {
      const { perennial } = plantById(planting.plantId);
      if (mode === 'beds' && !perennial) continue;
      const position =
        shift && !perennial ? shift.move(planting.position) : planting.position;
      drafts.push({
        id: yearId(plantingId, year),
        kind: 'planting',
        data: { ...planting, bedId, position },
      });
    }
  }
  return drafts;
}

/** Alle Datensätze, die zu einem Gartenjahr gehören (zum Löschen). */
export function seasonIds(records: Records, year: number): string[] {
  const beds = allItems(records).filter((item) => item.year === year);
  return [
    ...(records[`season@${year}`] ? [`season@${year}`] : []),
    ...beds.flatMap((bed) => [bed.id, ...plantingsOf(records, bed.id).map((x) => x.id)]),
  ];
}

export interface Neighbours {
  a: string;
  b: string;
  relation: Relation;
  adjacent: boolean;
}

/** Alle guten und schlechten Paare eines Beetes. Direkt benachbart: gleiche oder nächste Reihe. */
export function neighboursIn(rows: string[][]): Neighbours[] {
  const pairs = new Map<string, Neighbours>();
  const flat = rows.flatMap((ids, row) => ids.map((id) => ({ id, row })));
  flat.forEach((a, i) =>
    flat.slice(i + 1).forEach((b) => {
      const rel = relation(a.id, b.id);
      if (a.id === b.id || rel === 'neutral') return;
      const k = [a.id, b.id].sort().join('|');
      const adjacent = b.row - a.row <= 1 || (pairs.get(k)?.adjacent ?? false);
      pairs.set(k, { a: a.id, b: b.id, relation: rel, adjacent });
    }),
  );
  return [...pairs.values()];
}

/** Im großen Beet mit Reihenmischkultur zählen nur direkte Nachbarn, sonst das ganze Beet. */
export const badNeighbours = (rows: string[][], onlyAdjacent = false) =>
  neighboursIn(rows).filter((n) => n.relation === 'bad' && (n.adjacent || !onlyAdjacent));

export interface Candidate {
  plant: Plant;
  good: string[];
  bad: string[];
  rotation: string | null;
  /** Passt zur Art der gewählten Reihe (A, B oder C). */
  fits: boolean;
}

/** Bewertet alle Pflanzen für ein Beet oder eine Reihe: passende zuerst, unverträgliche zuletzt. */
export function candidatesFor(records: Records, bed: WithId<Item>, row?: number): Candidate[] {
  const rows = rowsSideBySide(bed, bedRows(bed, plantingsOf(records, bed.id)));
  const place = bed.franck && row !== undefined ? rowOrder(bed, bed.franck).indexOf(row) : row;
  const near = place === undefined ? rows : rows.slice(Math.max(0, place - 1), place + 2);
  const present = [...new Set(near.flat())];
  const type = bed.franck && row !== undefined ? rowType(bed.franck, row) : null;
  const score = (c: Candidate) =>
    (c.fits ? 1000 : 0) -
    100 * c.bad.length +
    c.good.reduce((sum, id) => sum + (relation(c.plant.id, id) === 'great' ? 2 : 1), 0);
  return allPlants()
    .map((plant) => ({
      plant,
      good: present.filter((id) => ['good', 'great'].includes(relation(plant.id, id))),
      bad: present.filter((id) => relation(plant.id, id) === 'bad'),
      rotation: rotationHint(records, bed, plant.id, row),
      fits: !type || fitsRow(plant.franck, type),
    }))
    .sort((x, y) => score(y) - score(x) || x.plant.name.localeCompare(y.plant.name, 'de'));
}

export interface HistoryEntry {
  year: number;
  plantIds: string[];
}

/** Was in den letzten Jahren in diesem Beet stand, neuestes Jahr zuerst. */
export function bedHistory(records: Records, bedId: string, year: number): HistoryEntry[] {
  return allItems(records)
    .filter(
      (item) =>
        item.year !== null &&
        item.year < year &&
        item.year >= year - ROTATION_YEARS &&
        rootId(item.id) === rootId(bedId),
    )
    .map((item) => ({
      year: item.year as number,
      plantIds: [...new Set(plantingsOf(records, item.id).map((x) => x.plantId))],
    }))
    .filter((entry) => entry.plantIds.length > 0)
    .sort((a, b) => b.year - a.year);
}

/**
 * Warnt, wenn dieselbe Pflanzenfamilie in den letzten Jahren am selben Platz stand. Mit
 * Reihenmischkultur zählt der Platz der Reihe: Eine halbe Reihe daneben gilt als neuer Platz.
 */
export function rotationHint(
  records: Records,
  bed: WithId<Item>,
  plantId: string,
  row?: number,
): string | null {
  const plant = plantById(plantId);
  if (plant.perennial || !plant.family || bed.year === null) return null;
  for (let year = bed.year - 1; year >= bed.year - ROTATION_YEARS; year--) {
    const old = allItems(records).find((x) => x.year === year && rootId(x.id) === rootId(bed.id));
    if (!old) continue;
    const rows = bedRows(old, plantingsOf(records, old.id));
    const { franck } = bed;
    let ids = rows;
    if (franck && old.franck && row !== undefined) {
      const now = rowLines(bed, franck)[row];
      const place = midpoint(now.a, now.b);
      const reach = rowGap(franck) / 2 - 1e-6;
      const lines = rowLines(old, old.franck);
      ids = rows.filter((_, i) => segmentDistance(place, lines[i].a, lines[i].b) < reach);
    }
    const before = ids
      .flat()
      .map(plantById)
      .find((x) => !x.perennial && x.family === plant.family);
    if (before) return `${year} stand hier ${before.name} (${plant.family})`;
  }
  return null;
}

/** Übernimmt Server-Stände, sofern sie neuer sind als die lokalen. */
export function mergeRemote(records: Records, remote: GardenRecord[]): Records {
  let next = records;
  for (const r of remote) {
    const local = next[r.id];
    if (local && local.changedAt >= r.changedAt) continue;
    if (next === records) next = { ...records };
    next[r.id] = r;
  }
  return next;
}
