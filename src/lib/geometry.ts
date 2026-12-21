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

/** Ecke unten rechts (vor der Drehung): der Griff zum Ändern der Größe. */
export function resizeHandle(item: Box): Point {
  const corner = rotate({ x: item.w / 2, y: item.h / 2 }, item.rotation);
  return { x: item.x + corner.x, y: item.y + corner.y };
}

/** Zieht den Griff nach p; die gegenüberliegende Ecke bleibt stehen. */
export function resizeTo<T extends Box>(item: T, p: Point): T {
  const offset = rotate({ x: -item.w / 2, y: -item.h / 2 }, item.rotation);
  const fixed = { x: item.x + offset.x, y: item.y + offset.y };
  const local = rotate({ x: p.x - fixed.x, y: p.y - fixed.y }, -item.rotation);
  const w = Math.max(0.3, round(local.x));
  const h = Math.max(0.3, round(local.y));
  const centre = rotate({ x: w / 2, y: h / 2 }, item.rotation);
  return { ...item, w, h, x: fixed.x + centre.x, y: fixed.y + centre.y };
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
