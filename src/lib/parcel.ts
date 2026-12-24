import type { Point } from './types';

/**
 * Flurstück 1508 in Metern, Norden oben.
 * Aus der amtlichen Liegenschaftskarte (WMS ALKIS, 5–10 cm pro Bildpunkt) ausgemessen, daher auf
 * etwa ±0,2 m genau. Ort und Koordinaten stehen bewusst nicht hier: Das Repo ist öffentlich.
 * Quelle: LGL-BW (2026) Datenlizenz Deutschland – Namensnennung – Version 2.0, www.lgl-bw.de
 */
export const PARCEL_NAME = 'Flurstück 1508';
export const PARCEL_SOURCE = 'Grenze: LGL-BW (2026), dl-de/by-2-0, www.lgl-bw.de';

export const PARCEL_1508: Point[] = [
  { x: 75.4, y: 0 },
  { x: 81.4, y: 22.9 },
  { x: 103.3, y: 19.1 },
  { x: 106.2, y: 23.1 },
  { x: 104.1, y: 48.2 },
  { x: 95.7, y: 47.3 },
  { x: 94.5, y: 55.2 },
  { x: 77.7, y: 48.9 },
  { x: 99.2, y: 28.4 },
  { x: 97.9, y: 26.5 },
  { x: 69, y: 52.6 },
  { x: 60.4, y: 57.6 },
  { x: 36.5, y: 64.8 },
  { x: 23.1, y: 68 },
  { x: 14.2, y: 73.1 },
  { x: 7.4, y: 58.3 },
  { x: 1.6, y: 42.7 },
  { x: 0, y: 25.9 },
  { x: 2, y: 6.6 },
  { x: 32.2, y: 18 },
  { x: 34.5, y: 40.6 },
  { x: 48.9, y: 38.3 },
  { x: 45.2, y: 21.4 },
  { x: 63.7, y: 11.9 },
  { x: 67.1, y: 11.5 },
  { x: 66, y: 1.7 },
];
