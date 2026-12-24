import { Ellipse, G, Rect, Text } from 'react-native-svg';

import { ITEM_KINDS } from '@/constants/item-kinds';
import { plantById } from '@/lib/plants';
import type { Item } from '@/lib/types';

interface Props {
  item: Item;
  scale: number;
  plantIds: string[];
  warning: boolean;
  selected: boolean;
}

const INK = '#22301F';

/** Ein Element des Plans, gezeichnet um seinen Mittelpunkt in Bildschirmpunkten. */
export function PlanItem({ item, scale, plantIds, warning, selected }: Props) {
  const kind = ITEM_KINDS[item.type];
  const w = item.w * scale;
  const h = item.h * scale;
  const stroke = selected ? '#1D4ED8' : warning ? '#B3261E' : kind.stroke;
  const outline = { fill: kind.fill, stroke, strokeWidth: selected || warning ? 3 : 1.5 };
  const label = item.name || kind.label;
  const fontSize = Math.min(15, Math.max(9, Math.min(w, h) / 3));
  const labelFits = w > label.length * fontSize * 0.5 && h > fontSize * 1.2;

  // Reihen liegen entlang der längeren Seite hintereinander.
  const horizontal = w >= h;
  const step = (horizontal ? w : h) / Math.max(1, plantIds.length);
  const rowW = horizontal ? step : w;
  const rowH = horizontal ? h : step;
  // Der Name läuft entlang der Reihe und wird gekürzt, wenn er nicht hineinpasst.
  const upright = rowH > rowW;
  const rowFont = Math.min(13, (Math.min(rowW, rowH) - 4) * 0.7);
  const maxChars = rowFont >= 6 ? Math.floor((Math.max(rowW, rowH) - 8) / (rowFont * 0.55)) : 0;

  return (
    <G transform={`translate(${item.x * scale} ${item.y * scale}) rotate(${item.rotation})`}>
      {kind.round ? (
        <Ellipse cx={0} cy={0} rx={w / 2} ry={h / 2} {...outline} />
      ) : (
        <Rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(5, w / 6, h / 6)} {...outline} />
      )}
      {plantIds.map((plantId, i) => {
        const plant = plantById(plantId);
        const x = -w / 2 + (horizontal ? i * step : 0);
        const y = -h / 2 + (horizontal ? 0 : i * step);
        const cx = x + rowW / 2;
        const cy = y + rowH / 2;
        const text =
          plant.name.length <= maxChars
            ? plant.name
            : maxChars >= 4 && `${plant.name.slice(0, maxChars - 1)}.`;
        return (
          <G key={i}>
            <Rect
              x={x + 2}
              y={y + 2}
              width={Math.max(0, rowW - 4)}
              height={Math.max(0, rowH - 4)}
              rx={3}
              fill={plant.color}
            />
            {text && (
              <Text
                x={cx}
                y={cy + rowFont * 0.35}
                fontSize={rowFont}
                fill={INK}
                textAnchor="middle"
                transform={upright ? `rotate(-90 ${cx} ${cy})` : undefined}>
                {text}
              </Text>
            )}
          </G>
        );
      })}
      {plantIds.length === 0 && labelFits && (
        <Text x={0} y={fontSize * 0.35} fontSize={fontSize} fill={INK} textAnchor="middle">
          {label}
        </Text>
      )}
    </G>
  );
}
