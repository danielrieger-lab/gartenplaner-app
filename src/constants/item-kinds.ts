import type { ItemKind } from '@/lib/types';

interface ItemKindInfo {
  label: string;
  fill: string;
  stroke: string;
  w: number;
  h: number;
  round?: boolean;
}

/** Reihenfolge = Zeichenreihenfolge: Flächen unten, Beete darüber, Bäume ganz oben. */
export const ITEM_KINDS: Record<ItemKind, ItemKindInfo> = {
  rasen: { label: 'Rasen', fill: '#A9D08E', stroke: '#7FAE63', w: 6, h: 5 },
  weg: { label: 'Weg', fill: '#D8CDB8', stroke: '#B3A68D', w: 6, h: 1 },
  terrasse: { label: 'Terrasse', fill: '#D9C2A3', stroke: '#B0946E', w: 5, h: 3 },
  teich: { label: 'Teich', fill: '#9CCBE6', stroke: '#5F9DC2', w: 3, h: 2, round: true },
  haus: { label: 'Haus', fill: '#D9A08C', stroke: '#A2624C', w: 10, h: 8 },
  schuppen: { label: 'Schuppen', fill: '#C4A484', stroke: '#8D6E4E', w: 3, h: 2 },
  gewaechshaus: { label: 'Gewächshaus', fill: '#D6EDEE', stroke: '#79A9AD', w: 3, h: 2 },
  kompost: { label: 'Kompost', fill: '#A58C6B', stroke: '#6F5A3E', w: 1, h: 1 },
  beet: { label: 'Beet', fill: '#A98467', stroke: '#6E4F37', w: 3, h: 1.2 },
  hochbeet: { label: 'Hochbeet', fill: '#94705A', stroke: '#553822', w: 2, h: 1 },
  hecke: { label: 'Hecke', fill: '#6FA060', stroke: '#47763A', w: 5, h: 0.8 },
  strauch: { label: 'Strauch', fill: '#86B573', stroke: '#568545', w: 1.2, h: 1.2, round: true },
  baum: { label: 'Baum', fill: '#79AC68', stroke: '#47763A', w: 3, h: 3, round: true },
};

const ORDER = Object.keys(ITEM_KINDS) as ItemKind[];
export const layerOf = (kind: ItemKind) => ORDER.indexOf(kind);
export const STRUCTURE_KINDS = ORDER.filter((kind) => kind !== 'beet' && kind !== 'hochbeet');
