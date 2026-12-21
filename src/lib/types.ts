export interface Point {
  x: number;
  y: number;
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
}

export interface Planting {
  bedId: string;
  plantId: string;
  position: number;
}

export interface RecordData {
  plot: { points: Point[] };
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
