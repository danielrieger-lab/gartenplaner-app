/** Amtliches Luftbild (offene Daten des LGL) passend zum Plan. */
import { bounds, round } from './geometry';
import type { Point, UtmOrigin } from './types';

export const AERIAL_SOURCE = 'Luftbild: LGL-BW, dl-de/by-2-0, www.lgl-bw.de';
const SERVICE = 'https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C';
const MARGIN = 5;
const PIXELS_PER_METRE = 10;

/** Bildadresse und Lage im Plan in Metern. Der Plan zählt y nach Süden, die Karte nach Norden. */
export function aerialImage(points: Point[], origin: UtmOrigin) {
  const box = bounds(points);
  const x = Math.floor(box.x) - MARGIN;
  const y = Math.floor(box.y) - MARGIN;
  const w = Math.ceil(box.w) + 2 * MARGIN;
  const h = Math.ceil(box.h) + 2 * MARGIN;
  // Der Dienst liefert höchstens rund 4000 Bildpunkte je Seite.
  const scale = Math.min(PIXELS_PER_METRE, 4000 / Math.max(w, h));
  const west = round(origin.e + x);
  const north = round(origin.n - y);
  const query = [
    'SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IMAGES_DOP_20_RGB&STYLES=default',
    'CRS=EPSG:25832&FORMAT=image/jpeg',
    `BBOX=${west},${round(north - h)},${round(west + w)},${north}`,
    `WIDTH=${Math.round(w * scale)}&HEIGHT=${Math.round(h * scale)}`,
  ].join('&');
  return { uri: `${SERVICE}?${query}`, x, y, w, h };
}
