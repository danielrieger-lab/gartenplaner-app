import { Ellipse, G, Line, Rect, Text } from 'react-native-svg';

import { ITEM_KINDS } from '@/constants/item-kinds';
import { plantById } from '@/lib/plants';
import { ROW_COLORS, ROW_WIDTH, rowGap, rowLines, rowOrder } from '@/lib/franck';
import { distance, midpoint } from '@/lib/geometry';
import type { Franck, Item } from '@/lib/types';

interface Props {
  item: Item;
  scale: number;
  /** Pflanzen je Reihe. */
  rows: string[][];
  warning: boolean;
  selected: boolean;
  /** Über dem Luftbild scheint der Untergrund durch. */
  seeThrough: boolean;
  /** Liegt in einem anderen Beet und deckt dessen Reihen ab. */
  inner: boolean;
  /** Mit Beeten darin würde der eigene Name deren Namen überdecken. */
  outer: boolean;
  /** Beim Zeichnen der Reihen: Nummern zeigen und diese Reihe hervorheben. */
  drawing?: { active: number | null };
}

const INK = '#22301F';

/** Ein Element des Plans, gezeichnet um seinen Mittelpunkt in Bildschirmpunkten. */
export function PlanItem(props: Props) {
  const { item, scale, rows, warning, selected, seeThrough, inner, outer, drawing } = props;
  const kind = ITEM_KINDS[item.type];
  const w = item.w * scale;
  const h = item.h * scale;
  const stroke = selected ? '#1D4ED8' : warning ? '#B3261E' : kind.stroke;
  const outline = {
    fill: kind.fill,
    stroke,
    strokeWidth: selected || warning || seeThrough ? 3 : 1.5,
    fillOpacity: seeThrough ? (inner ? 0.7 : 0.2) : 1,
  };
  const label = item.name || kind.label;
  const fontSize = Math.min(15, Math.max(9, Math.min(w, h) / 3));
  const labelFits = w > label.length * fontSize * 0.5 && h > fontSize * 1.2;

  const { franck } = item;
  // Ohne feste Reihen teilen sich die Pflanzen das Beet entlang der längeren Seite.
  const horizontal = w >= h;
  const step = (horizontal ? w : h) / Math.max(1, rows.length);
  const cells = franck ? [] : rows.flat();
  const empty = rows.every((ids) => ids.length === 0);

  return (
    <G transform={`translate(${item.x * scale} ${item.y * scale}) rotate(${item.rotation})`}>
      {kind.round ? (
        <Ellipse cx={0} cy={0} rx={w / 2} ry={h / 2} {...outline} />
      ) : (
        <Rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(5, w / 6, h / 6)} {...outline} />
      )}
      {franck && (
        <FranckLines
          item={item}
          franck={franck}
          scale={scale}
          rows={rows}
          seeThrough={seeThrough}
          drawing={drawing}
        />
      )}
      {cells.map((plantId, i) => {
        const x = -w / 2 + (horizontal ? i * step : 0);
        const y = -h / 2 + (horizontal ? 0 : i * step);
        const cellW = horizontal ? step : w;
        const cellH = horizontal ? h : step;
        // Der Name läuft entlang der längeren Seite.
        const upright = cellH > cellW;
        return (
          <G key={i}>
            <Rect
              x={x + 2}
              y={y + 2}
              width={Math.max(0, cellW - 4)}
              height={Math.max(0, cellH - 4)}
              rx={3}
              fill={plantById(plantId).color}
              opacity={seeThrough ? 0.75 : 1}
            />
            <PlantName
              name={plantById(plantId).name}
              x={x + cellW / 2}
              y={y + cellH / 2}
              length={Math.max(cellW, cellH)}
              thick={Math.min(cellW, cellH) - 4}
              angle={upright ? -90 : 0}
            />
          </G>
        );
      })}
      {empty && !outer && !drawing && labelFits && (
        <Text x={0} y={fontSize * 0.35} fontSize={fontSize} fill={INK} textAnchor="middle">
          {label}
        </Text>
      )}
    </G>
  );
}

interface LinesProps extends Pick<Props, 'scale' | 'rows' | 'seeThrough' | 'drawing'> {
  item: Item;
  franck: Franck;
}

/** Die Reihen eines Beetes als breite Striche; mehrere Pflanzen teilen sich die Länge einer Reihe. */
function FranckLines({ item, franck, scale, rows, seeThrough, drawing }: LinesProps) {
  const thick = rowGap(franck) * ROW_WIDTH * scale;
  const order = rowOrder(item, franck);
  return rowLines(item, franck).map((line, row) => {
    const ids = rows[row] ?? [];
    const at = (t: number) => ({
      x: (line.a.x + (line.b.x - line.a.x) * t) * scale,
      y: (line.a.y + (line.b.y - line.a.y) * t) * scale,
    });
    const length = distance(at(0), at(1));
    const gap = length ? Math.min(0.02, 1 / length) : 0;
    const angle = (Math.atan2(line.b.y - line.a.y, line.b.x - line.a.x) * 180) / Math.PI;
    // Namen nie kopfüber, senkrechte lesen sich von unten nach oben.
    const readable = ((angle + 90 + 360 - 1e-6) % 180) - 90;
    const upward = readable > 89.9 ? readable - 180 : readable;
    const bar = (from: number, to: number) => {
      const [p, q] = [at(from), at(to)];
      return { x1: p.x, y1: p.y, x2: q.x, y2: q.y };
    };
    // Nummer etwas innerhalb des Reihenanfangs
    const start = at(length ? Math.min(0.5, (thick * 0.7) / length) : 0);
    return (
      <G key={row}>
        {drawing?.active === row && (
          <Line {...bar(0, 1)} stroke="#1D4ED8" strokeWidth={thick + 6} />
        )}
        <Line
          {...bar(0, 1)}
          stroke={ROW_COLORS[line.type]}
          strokeWidth={thick}
          opacity={(ids.length ? 1 : 0.55) * (seeThrough && !drawing ? 0.5 : 1)}
        />
        {ids.map((plantId, part) => {
          const plant = plantById(plantId);
          const [from, to] = [part / ids.length, (part + 1) / ids.length];
          const middle = midpoint(at(from), at(to));
          return (
            <G key={part}>
              <Line
                {...bar(from + gap, to - gap)}
                stroke={plant.color}
                strokeWidth={Math.max(0, thick - 2)}
                opacity={seeThrough ? 0.75 : 1}
              />
              <PlantName
                name={plant.name}
                x={middle.x}
                y={middle.y}
                length={length / ids.length}
                thick={thick - 2}
                angle={upward}
              />
            </G>
          );
        })}
        {drawing && (
          <Text
            x={start.x}
            y={start.y + 4}
            fontSize={Math.max(9, Math.min(14, thick * 0.8))}
            fontWeight="bold"
            fill={INK}
            textAnchor="middle"
            transform={`rotate(${-item.rotation} ${start.x} ${start.y})`}>
            {order.indexOf(row) + 1}
          </Text>
        )}
      </G>
    );
  });
}

interface NameProps {
  name: string;
  x: number;
  y: number;
  length: number;
  thick: number;
  angle: number;
}

/** Pflanzenname entlang der Reihe, gekürzt oder weggelassen, wenn er nicht hineinpasst. */
function PlantName({ name, x, y, length, thick, angle }: NameProps) {
  const fontSize = Math.min(13, thick * 0.7);
  if (fontSize < 6) return null;
  const room = Math.floor((length - 8) / (fontSize * 0.55));
  if (name.length > room && room < 4) return null;
  return (
    <Text
      x={x}
      y={y + fontSize * 0.35}
      fontSize={fontSize}
      fill={INK}
      textAnchor="middle"
      transform={`rotate(${angle} ${x} ${y})`}>
      {name.length <= room ? name : `${name.slice(0, room - 1)}.`}
    </Text>
  );
}
