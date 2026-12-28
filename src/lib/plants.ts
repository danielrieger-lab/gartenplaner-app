/** Pflanzenwissen. Die Daten kommen aus Supabase (siehe catalog.ts), hier steht nur der Umgang damit. */

export type RowType = 'A' | 'B' | 'C';
/** Zeitraum in Monatsdritteln: 0 = Anfang Januar, 1 = Mitte Januar, … 35 = Ende Dezember. */
export type Span = [number, number];

export interface PlantTime {
  name?: string;
  pre?: Span;
  sow?: Span;
  plant?: Span;
  harvest?: Span;
  /** Umbruch bei Gründüngung. */
  dig?: Span;
  /** Erste Ernte erst in diesem Jahr. */
  from?: number;
}

export interface Plant {
  id: string;
  name: string;
  names?: string[];
  family: string;
  color: string;
  light: string;
  /** 1 Schwach-, 2 Mittel-, 3 Starkzehrer. */
  feed: number;
  /** Reihenarten nach Gertrud Franck; leer, wenn die Pflanze dort nicht eingeordnet ist. */
  franck: RowType[];
  /** Abstände in cm. */
  row: number;
  plant: number;
  perennial: boolean;
  times: PlantTime[];
  /** Nachbarn: 2 sehr gut, 1 gut, -1 schlecht, -2 sehr schlecht. */
  rel: Record<string, number>;
  /** Kennungen aus dem früheren Katalog, damit alte Pflanzungen lesbar bleiben. */
  old?: string[];
}

export const PLANT_SOURCE = { name: 'grove.eco', url: 'https://www.grove.eco/pflanzen/' };

let plants: Plant[] = [];
let byId = new Map<string, Plant>();

export function setPlants(next: Plant[]) {
  plants = next;
  byId = new Map(next.flatMap((p) => [p.id, ...(p.old ?? [])].map((id) => [id, p] as const)));
}

export const allPlants = () => plants;

export const plantById = (id: string): Plant =>
  byId.get(id) ?? {
    id,
    name: plants.length ? 'Unbekannte Pflanze' : 'Pflanze (Daten laden …)',
    family: '',
    color: '#D9D9D9',
    light: '',
    feed: 0,
    franck: [],
    row: 0,
    plant: 0,
    perennial: false,
    times: [],
    rel: {},
  };

export type Relation = 'great' | 'good' | 'bad' | 'neutral';

export function relation(a: string, b: string): Relation {
  const value = plantById(a).rel[plantById(b).id] ?? 0;
  return value >= 2 ? 'great' : value > 0 ? 'good' : value < 0 ? 'bad' : 'neutral';
}

const FEED = ['', 'Schwachzehrer', 'Mittelzehrer', 'Starkzehrer'];

export const needsText = (plant: Plant) =>
  [
    plant.franck.length > 0 && `${plant.franck.join('/')}-Reihe`,
    FEED[plant.feed],
    plant.light,
  ]
    .filter(Boolean)
    .join(' · ');

export const spacingText = (plant: Plant) =>
  plant.row ? `Reihen ${plant.row} cm, Pflanzen ${plant.plant} cm` : '';

const MONTHS = ['Jan.', 'Feb.', 'März', 'April', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
const point = (t: number) => `${['Anf.', 'Mitte', 'Ende'][t % 3]} ${MONTHS[Math.floor(t / 3)]}`;
const span = ([from, to]: Span) => (from === to ? point(from) : `${point(from)} bis ${point(to)}`);

/** Eine Zeile je Pflanzzeit, etwa "Sommer: säen Mitte Feb. bis Mitte Mai, ernten …". */
export const timesText = (plant: Plant): string[] =>
  plant.times.map((time) => {
    const parts = [
      time.pre && `vorziehen ${span(time.pre)}`,
      time.sow && `säen ${span(time.sow)}`,
      time.plant && `pflanzen ${span(time.plant)}`,
      time.harvest &&
        `ernten ${span(time.harvest)}${(time.from ?? 1) > 1 ? ` (ab dem ${time.from}. Jahr)` : ''}`,
      time.dig && `einarbeiten ${span(time.dig)}`,
    ].filter(Boolean);
    return `${time.name ? `${time.name}: ` : ''}${parts.join(', ')}`;
  });
