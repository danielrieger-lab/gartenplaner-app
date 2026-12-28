import type { Item, Point } from './types';

export const round = (value: number) => Math.round(value * 10) / 10;

export function rotate(p: Point, degrees: number): Point {
  const a = (degrees * Math.PI) / 180;
  return {
    x: p.x * Math.cos(a) - p.y * Math.sin(a),
    y: p.x * Math.sin(a) + p.y * Math.cos(a),
  };
}

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

type Box = Pick<Item, 'x' | 'y' | 'w' | 'h' | 'rotation'>;

export function contains(item: Box, p: Point, tolerance = 0): boolean {
  const local = rotate({ x: p.x - item.x, y: p.y - item.y }, -item.rotation);
  return (
    Math.abs(local.x) <= item.w / 2 + tolerance && Math.abs(local.y) <= item.h / 2 + tolerance
  );
}

/** Ecken eines Elements vor der Drehung, von rechts unten im Uhrzeigersinn. */
export const CORNERS: Point[] = [
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
  { x: 1, y: -1 },
];

/** Griff zum Ändern der Größe an einer Ecke. */
export function resizeHandle(item: Box, corner = CORNERS[0]): Point {
  const p = rotate({ x: (corner.x * item.w) / 2, y: (corner.y * item.h) / 2 }, item.rotation);
  return { x: item.x + p.x, y: item.y + p.y };
}

/** Zieht die Ecke nach p; die gegenüberliegende Ecke bleibt stehen. */
export function resizeTo<T extends Box>(item: T, p: Point, corner = CORNERS[0]): T {
  const fixed = resizeHandle(item, { x: -corner.x, y: -corner.y });
  const local = rotate({ x: p.x - fixed.x, y: p.y - fixed.y }, -item.rotation);
  const w = Math.max(0.3, round(local.x * corner.x));
  const h = Math.max(0.3, round(local.y * corner.y));
  const centre = rotate({ x: (corner.x * w) / 2, y: (corner.y * h) / 2 }, item.rotation);
  return { ...item, w, h, x: fixed.x + centre.x, y: fixed.y + centre.y };
}

/** Griff zum Drehen, mit Abstand über der Oberkante. */
export function turnHandle(item: Box, gap: number): Point {
  const p = rotate({ x: 0, y: -item.h / 2 - gap }, item.rotation);
  return { x: item.x + p.x, y: item.y + p.y };
}

/** Dreht das Element so, dass seine Oberkante zu p zeigt, auf ganze Grad. */
export function turnTo<T extends Box>(item: T, p: Point): T {
  const degrees = (Math.atan2(p.x - item.x, item.y - p.y) * 180) / Math.PI;
  return { ...item, rotation: (Math.round(degrees) + 360) % 360 };
}

/** Punkt des Plans aus Sicht des Elements: ab dessen Mitte und vor der Drehung. */
export const toLocal = (item: Box, p: Point): Point =>
  rotate({ x: p.x - item.x, y: p.y - item.y }, -item.rotation);

export function segmentDistance(p: Point, a: Point, b: Point): number {
  const d = { x: b.x - a.x, y: b.y - a.y };
  const length = d.x * d.x + d.y * d.y;
  const t = length ? ((p.x - a.x) * d.x + (p.y - a.y) * d.y) / length : 0;
  const f = Math.min(1, Math.max(0, t));
  return distance(p, { x: a.x + d.x * f, y: a.y + d.y * f });
}

/** Abschnitt der Geraden p + t * d innerhalb eines Rechtecks um den Nullpunkt. */
export function clipLine(p: Point, d: Point, w: number, h: number): [number, number] | null {
  let from = -Infinity;
  let to = Infinity;
  for (const [start, step, half] of [
    [p.x, d.x, w / 2],
    [p.y, d.y, h / 2],
  ]) {
    if (Math.abs(step) < 1e-9) {
      if (Math.abs(start) > half + 1e-9) return null;
      continue;
    }
    const ends = [(-half - start) / step, (half - start) / step];
    from = Math.max(from, Math.min(...ends));
    to = Math.min(to, Math.max(...ends));
  }
  return from < to ? [from, to] : null;
}

export function area(points: Point[]): number {
  const sum = points.reduce((total, a, i) => {
    const b = points[(i + 1) % points.length];
    return total + a.x * b.y - b.x * a.y;
  }, 0);
  return Math.abs(sum) / 2;
}

export function bounds(points: Point[]) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
