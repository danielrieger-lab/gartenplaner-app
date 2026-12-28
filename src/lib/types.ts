import type { RowType } from './plants';

export interface Point {
  x: number;
  y: number;
}

/** Lage des Plan-Nullpunkts in der Karte (UTM 32N, Meter). Steht nur in der Datenbank. */
export interface UtmOrigin {
  e: number;
  n: number;
}

export type ItemKind =
  | 'beet'
  | 'hochbeet'
  | 'rasen'
  | 'weg'
  | 'terrasse'
  | 'haus'
  | 'schuppen'
  | 'gewaechshaus'
  | 'teich'
  | 'kompost'
  | 'hecke'
  | 'strauch'
  | 'baum';

/** Maße in Metern, x/y ist der Mittelpunkt, rotation in Grad. */
export interface Item {
  type: ItemKind;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  /** Beete gehören zu einem Gartenjahr, alles andere ist dauerhaft (null). */
  year: number | null;
  /** Nur bei Beeten mit Reihenmischkultur. */
  franck?: Franck;
  /** Stammkennung des Beetes, in dem dieses Beet liegt. Es wandert und dreht sich mit ihm. */
  inside?: string;
}

/** Eine von Hand gezeichnete Reihe, in Metern ab Beetmitte und vor der Drehung des Beetes. */
export interface RowLine {
  a: Point;
  b: Point;
  type: RowType;
}

export interface Franck {
  /** Reihenabstand in Metern. */
  spacing: number;
  /** Womit das Beet beginnt: 0 = A-C-B-C, 1 = C-B-C-A, 2 = B-C-A-C, 3 = C-A-C-B. */
  start: number;
  /** Halber Schritt des Jahreswechsels: Reihen auf der ersten (0) oder zweiten (1) Hälfte. */
  half: 0 | 1;
  /** Reihen laufen längs der langen Seite statt quer dazu, etwa bei schmalen Beeten. */
  lengthwise?: boolean;
  /** Von Hand gewählte Richtung der Reihen in Grad zum Beet; geht vor lengthwise. */
  angle?: number;
  /** Von Hand gezeichnete Reihen; ersetzen die gleichmäßig verteilten. */
  lines?: RowLine[];
}

export interface Planting {
  bedId: string;
  plantId: string;
  /** Reihenfolge im Beet; mit Reihenmischkultur die Nummer der Reihe ab 0. */
  position: number;
}

export interface RecordData {
  plot: { points: Point[]; origin?: UtmOrigin };
  season: { year: number };
  item: Item;
  planting: Planting;
}

export type RecordKind = keyof RecordData;

/** Ein gespeicherter Datensatz. Gelöschtes bleibt als Markierung erhalten, damit der Abgleich es weitergibt. */
export type GardenRecord = {
  [K in RecordKind]: {
    id: string;
    kind: K;
    data: RecordData[K];
    deleted: boolean;
    changedAt: number;
    /** Noch nicht zum Server übertragen. */
    dirty: boolean;
  };
}[RecordKind];

export type Records = Record<string, GardenRecord>;

export type Draft = { [K in RecordKind]: { id: string; kind: K; data: RecordData[K] } }[RecordKind];

export type WithId<T> = T & { id: string };
