/** Reine Garten-Logik ohne Speicher und Oberfläche. */
import { relation, type Relation } from './companions';
import { PARCEL_1508 } from './parcel';
import { plantById, PLANTS, type Plant } from './plants';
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
    drafts.push({ id: bedId, kind: 'item', data: { ...bed, year } });
    for (const { id: plantingId, ...planting } of plantingsOf(records, id)) {
      if (mode === 'beds' && !plantById(planting.plantId).perennial) continue;
      drafts.push({
        id: yearId(plantingId, year),
        kind: 'planting',
        data: { ...planting, bedId },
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

/** Alle guten, schlechten und strittigen Paare eines Beetes; plantIds in Reihenfolge der Reihen. */
export function neighboursIn(plantIds: string[]): Neighbours[] {
  const pairs = new Map<string, Neighbours>();
  plantIds.forEach((a, i) =>
    plantIds.slice(i + 1).forEach((b, offset) => {
      const rel = relation(a, b);
      if (a === b || rel === 'neutral') return;
      const k = [a, b].sort().join('|');
      const adjacent = offset === 0 || (pairs.get(k)?.adjacent ?? false);
      pairs.set(k, { a, b, relation: rel, adjacent });
    }),
  );
  return [...pairs.values()];
}

export const badNeighbours = (plantIds: string[]) =>
  neighboursIn(plantIds).filter((n) => n.relation === 'bad');

export interface Candidate {
  plant: Plant;
  good: string[];
  bad: string[];
  disputed: string[];
  rotation: string | null;
}

/** Bewertet alle Pflanzen für ein Beet: passende zuerst, unverträgliche zuletzt. */
export function candidatesFor(records: Records, bedId: string, year: number): Candidate[] {
  const present = [...new Set(plantingsOf(records, bedId).map((x) => x.plantId))];
  const history = bedHistory(records, bedId, year);
  const score = (c: Candidate) => (c.bad.length ? -100 * c.bad.length : 0) + c.good.length;
  return PLANTS.map((plant) => ({
    plant,
    good: present.filter((id) => relation(plant.id, id) === 'good'),
    bad: present.filter((id) => relation(plant.id, id) === 'bad'),
    disputed: present.filter((id) => relation(plant.id, id) === 'disputed'),
    rotation: rotationHint(history, plant.id),
  })).sort((x, y) => score(y) - score(x) || x.plant.name.localeCompare(y.plant.name, 'de'));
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

export function rotationHint(history: HistoryEntry[], plantId: string): string | null {
  const plant = plantById(plantId);
  if (plant.perennial) return null;
  for (const entry of history) {
    const before = entry.plantIds
      .map(plantById)
      .find((x) => !x.perennial && x.family === plant.family);
    if (before) return `${entry.year} stand hier ${before.name} (${plant.family})`;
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
