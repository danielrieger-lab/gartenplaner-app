/**
 * Reihenmischkultur nach Gertrud Franck: ein Beet mit festen Reihen im Rhythmus A-C-B-C.
 * A: hoch oder breit, fast das ganze Jahr. B: zwei bis drei Ernten im Jahr. C: niedrig und schnell.
 * Jedes Jahr rücken alle Reihen um einen halben Reihenabstand weiter.
 */
import { clipLine, distance, midpoint, rotate, segmentDistance, toLocal } from './geometry';
import type { RowType } from './plants';
import type { Franck, Item, Point, RowLine } from './types';

const PATTERN: RowType[] = ['A', 'C', 'B', 'C'];
/** Anteil des Reihenabstands, den eine Reihe einnimmt; dazwischen bleibt Platz für Spinat und Mulch. */
export const ROW_WIDTH = 0.66;
export const DEFAULT_FRANCK: Franck = { spacing: 0.5, start: 0, half: 0 };
export const ROW_COLORS: Record<RowType, string> = { A: '#D9705F', B: '#6FA85B', C: '#6C9BD2' };
export const ROW_TEXT: Record<RowType, string> = {
  A: 'hoch oder breit, fast das ganze Jahr',
  B: 'zwei bis drei Ernten im Jahr',
  C: 'niedrig und schnell',
};

type Bed = Pick<Item, 'x' | 'y' | 'w' | 'h' | 'rotation'>;
type Size = Pick<Item, 'w' | 'h'>;
const PER_DEGREE = Math.PI / 180;
/** Kürzere Striche gelten als Versehen. */
const MIN_ROW = 0.3;

/** Richtung der Reihen in Grad zum Beet. Ohne Vorgabe liegen sie quer zur längeren Seite. */
export const rowAngle = (item: Size, franck: Franck) =>
  franck.angle ?? (item.w >= item.h !== !!franck.lengthwise ? 90 : 0);

/** Laufrichtung und die Richtung, in der die Reihen gezählt werden (nach rechts unten). */
function axes(angle: number) {
  const along = { x: Math.cos(angle * PER_DEGREE), y: Math.sin(angle * PER_DEGREE) };
  const sign = along.x - along.y >= 0 ? 1 : -1;
  return { along, across: { x: -along.y * sign, y: along.x * sign } };
}

/** Breite des Beetes quer zu den Reihen. */
function span(item: Size, franck: Franck) {
  const { along } = axes(rowAngle(item, franck));
  return item.w * Math.abs(along.y) + item.h * Math.abs(along.x);
}

export const rowCount = (item: Size, franck: Franck) =>
  franck.lines?.length ?? Math.max(1, Math.floor(span(item, franck) / franck.spacing + 1e-6));

export const rowType = (franck: Franck, row: number): RowType =>
  franck.lines ? franck.lines[row].type : PATTERN[(row + franck.start) % 4];

/** Mitte der Reihe in Metern ab Beetanfang. */
export const rowCenter = (franck: Franck, row: number) =>
  (row + (franck.half ? 0.75 : 0.25)) * franck.spacing;

/** Alle Reihen als Strecken ab Beetmitte, vor der Drehung des Beetes. */
export function rowLines(item: Size, franck: Franck): RowLine[] {
  if (franck.lines) return franck.lines;
  const { along, across } = axes(rowAngle(item, franck));
  const first = -span(item, franck) / 2;
  const half = (franck.spacing * ROW_WIDTH) / 2;
  return Array.from({ length: rowCount(item, franck) }, (_, row) => {
    const at = (offset: number): Point => ({ x: across.x * offset, y: across.y * offset });
    const middle = first + rowCenter(franck, row);
    const cut = (offset: number) => clipLine(at(offset), along, item.w, item.h);
    // Schräge Reihen enden dort, wo sie noch in ganzer Breite ins Beet passen.
    const edges = [cut(middle - half), cut(middle + half)];
    const from = Math.max(...edges.map((x) => x?.[0] ?? Infinity));
    const to = Math.min(...edges.map((x) => x?.[1] ?? -Infinity));
    const [t0, t1] = from < to ? [from, to] : (cut(middle) ?? [0, 0]);
    const p = at(middle);
    return {
      a: { x: p.x + along.x * t0, y: p.y + along.y * t0 },
      b: { x: p.x + along.x * t1, y: p.y + along.y * t1 },
      type: rowType(franck, row),
    };
  });
}

const angleOf = ({ a, b }: Pick<RowLine, 'a' | 'b'>) =>
  (Math.atan2(b.y - a.y, b.x - a.x) / PER_DEGREE + 360) % 180;

/** Kleinster Unterschied zweier Richtungen, 0 bis 90 Grad. */
const turnBetween = (a: number, b: number) => 90 - Math.abs(90 - (Math.abs(a - b) % 180));

/** Lage der gezeichneten Reihen quer zur längsten von ihnen. */
function offsets(lines: RowLine[]): number[] {
  if (lines.length === 0) return [];
  const longest = lines.reduce((x, y) => (distance(y.a, y.b) > distance(x.a, x.b) ? y : x));
  const { across } = axes(angleOf(longest));
  return lines.map(({ a, b }) => ((a.x + b.x) * across.x + (a.y + b.y) * across.y) / 2);
}

/** Reihen in der Folge, in der sie nebeneinander liegen. Gezeichnet wird in beliebiger Folge. */
export function rowOrder(item: Size, franck: Franck): number[] {
  const rows = Array.from({ length: rowCount(item, franck) }, (_, i) => i);
  if (!franck.lines) return rows;
  const at = offsets(franck.lines);
  return rows.sort((a, b) => at[a] - at[b] || a - b);
}

/** Platz je Reihe; bei gezeichneten zählt der engste Abstand. */
export function rowGap(franck: Franck): number {
  if (!franck.lines) return franck.spacing;
  const at = offsets(franck.lines).sort((a, b) => a - b);
  const gaps = at.slice(1).map((x, i) => x - at[i]);
  return Math.max(0.15, Math.min(franck.spacing, ...gaps));
}

/** Setzt den Rhythmus A-C-B-C nach den vorhandenen Reihen fort. */
function nextType(before: RowType[]): RowType {
  if (before.length === 0) return 'A';
  if (before[before.length - 1] !== 'C') return 'C';
  return [...before].reverse().find((type) => type !== 'C') === 'A' ? 'B' : 'A';
}

/** Kürzt eine Strecke auf das Beet; null, wenn kaum etwas übrig bleibt. */
function clipRow(item: Size, a: Point, b: Point): Pick<RowLine, 'a' | 'b'> | null {
  const d = { x: b.x - a.x, y: b.y - a.y };
  const cut = clipLine(a, d, item.w, item.h);
  if (!cut) return null;
  const at = (t: number) => ({ x: a.x + d.x * t, y: a.y + d.y * t });
  const [from, to] = [Math.max(0, cut[0]), Math.min(1, cut[1])];
  const row = { a: at(from), b: at(to) };
  return from < to && distance(row.a, row.b) >= MIN_ROW ? row : null;
}

/** Richtet alle Reihen an einem Strich im Plan aus. Fast gerade Striche rasten ein. */
export function alignRows(item: Bed, franck: Franck, from: Point, to: Point): Franck | null {
  const stroke = { a: toLocal(item, from), b: toLocal(item, to) };
  if (distance(stroke.a, stroke.b) < MIN_ROW) return null;
  const angle = angleOf(stroke);
  const straight = [0, 90].find((x) => turnBetween(angle, x) < 4);
  return { ...franck, lines: undefined, angle: straight ?? Math.round(angle) % 180 };
}

/** Fügt einen Strich im Plan als Reihe an. Fast parallele Striche werden parallel zur nächsten Reihe. */
export function drawRow(item: Bed, franck: Franck, from: Point, to: Point): Franck | null {
  const lines = franck.lines ?? [];
  const a = toLocal(item, from);
  let b = toLocal(item, to);
  const length = distance(a, b);
  if (length < MIN_ROW) return null;
  const middle = midpoint(a, b);
  const away = (line: RowLine) => segmentDistance(middle, line.a, line.b);
  const next = lines.length ? lines.reduce((x, y) => (away(y) < away(x) ? y : x)) : null;
  if (next && turnBetween(angleOf(next), angleOf({ a, b })) < 8) {
    const { along } = axes(angleOf(next));
    const sign = along.x * (b.x - a.x) + along.y * (b.y - a.y) < 0 ? -1 : 1;
    b = { x: a.x + along.x * length * sign, y: a.y + along.y * length * sign };
  }
  const row = clipRow(item, a, b);
  if (!row) return null;
  const all: RowLine[] = [...lines, { ...row, type: 'A' }];
  const order = rowOrder(item, { ...franck, lines: all });
  const place = order.indexOf(lines.length);
  const types = (rows: number[]) => rows.map((i) => all[i].type);
  const others = types(order.filter((i) => i !== lines.length));
  const start = [0, 1, 2, 3].find((s) => others.every((type, i) => type === PATTERN[(i + s) % 4]));
  if (start !== undefined) {
    // Solange keine Art von Hand geändert ist, bleibt der Rhythmus auch beim Einfügen erhalten.
    const first = place === 0 && lines.length ? start + 3 : start;
    order.forEach((row, i) => {
      all[row] = { ...all[row], type: PATTERN[(i + first) % 4] };
    });
    return { ...franck, lines: all };
  }
  const before = types(order.slice(0, place));
  const type = nextType(before.length ? before : types(order.slice(place + 1)).reverse());
  return { ...franck, lines: [...lines, { ...row, type }] };
}

export type RowPart = 'a' | 'b' | 'both';

/** Verschiebt eine gezeichnete Reihe oder eines ihrer Enden um eine Strecke im Plan. */
export function moveRow(item: Bed, franck: Franck, row: number, part: RowPart, by: Point): Franck {
  const line = franck.lines?.[row];
  if (!line) return franck;
  const d = rotate(by, -item.rotation);
  const shift = (p: Point, end: RowPart) =>
    part === 'both' || part === end ? { x: p.x + d.x, y: p.y + d.y } : p;
  const moved = clipRow(item, shift(line.a, 'a'), shift(line.b, 'b'));
  if (!moved) return franck;
  return { ...franck, lines: franck.lines?.map((x, i) => (i === row ? { ...x, ...moved } : x)) };
}

/** Beim Ziehen an einer Ecke wandert die Beetmitte; gezeichnete Reihen bleiben trotzdem liegen. */
export function keepRows<T extends Item>(before: T, after: T): T {
  const lines = after.franck?.lines;
  if (!after.franck || !lines) return after;
  const d = toLocal(after, before);
  const shift = (p: Point) => ({ x: p.x + d.x, y: p.y + d.y });
  return {
    ...after,
    franck: {
      ...after.franck,
      lines: lines.map((line) => ({ ...line, a: shift(line.a), b: shift(line.b) })),
    },
  };
}

export const fitsRow = (types: RowType[], type: RowType) =>
  types.length === 0 || types.includes(type);

/**
 * Jahreswechsel: Nach einem halben Schritt stehen die Reihen auf der anderen Hälfte ihres Platzes,
 * nach dem zweiten einen ganzen Platz weiter. Die letzte Reihe rückt dann an den Anfang.
 * Gezeichnete Reihen bleiben liegen, dafür rückt ihr Inhalt jedes Jahr eine ganze Reihe weiter.
 */
export function shiftYear(item: Size, franck: Franck) {
  const order = rowOrder(item, franck);
  const next = (row: number) => order[(order.indexOf(row) + 1) % order.length];
  if (franck.lines) {
    const lines = [...franck.lines];
    franck.lines.forEach(({ type }, row) => {
      lines[next(row)] = { ...lines[next(row)], type };
    });
    // Pflanzen, für die noch keine Reihe gezeichnet ist, behalten ihre Nummer.
    const move = (row: number) => (row < lines.length ? next(row) : row);
    return { franck: { ...franck, lines }, move };
  }
  if (!franck.half) return { franck: { ...franck, half: 1 as const }, move: (row: number) => row };
  return { franck: { ...franck, half: 0 as const, start: (franck.start + 3) % 4 }, move: next };
}

/** Verteilt vorhandene Pflanzen auf passende freie Reihen; liefert je Pflanze die Reihe. */
export function arrange(plants: RowType[][], franck: Franck, rows: number): number[] {
  const free = new Set(Array.from({ length: rows }, (_, i) => i));
  return plants.map((types) => {
    const open = [...free];
    const row = open.find((r) => fitsRow(types, rowType(franck, r))) ?? open[0] ?? rows - 1;
    free.delete(row);
    return row;
  });
}
