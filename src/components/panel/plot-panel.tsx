import { useState } from 'react';

import { Button, NumberField, Row, Section } from '@/components/controls';
import { ThemedText } from '@/components/themed-text';
import { area, bounds } from '@/lib/geometry';
import type { Point } from '@/lib/types';

interface Props {
  points: Point[];
  onChange: (points: Point[]) => void;
  onDone: () => void;
}

export function PlotPanel({ points, onChange, onDone }: Props) {
  const box = bounds(points);
  const [w, setW] = useState(box.w);
  const [h, setH] = useState(box.h);

  return (
    <>
      <Section title="Grundstück">
        <ThemedText type="small">
          Zieh die nummerierten Ecken an ihren Platz. Ziehst du an einem Punkt in der Mitte einer
          Kante, entsteht dort eine neue Ecke.
        </ThemedText>
        <ThemedText type="smallBold">
          {Math.round(area(points))} m², {points.length} Ecken
        </ThemedText>
        <Button kind="primary" label="Fertig" onPress={onDone} />
      </Section>
      <Section title="Als Rechteck anlegen">
        <Row>
          <NumberField label="Breite (m)" value={w} min={1} onChange={setW} />
          <NumberField label="Länge (m)" value={h} min={1} onChange={setH} />
        </Row>
        <Button
          label="Rechteck übernehmen"
          onPress={() =>
            onChange([
              { x: box.x, y: box.y },
              { x: box.x + w, y: box.y },
              { x: box.x + w, y: box.y + h },
              { x: box.x, y: box.y + h },
            ])
          }
        />
      </Section>
      {points.length > 3 && (
        <Section title="Ecke entfernen">
          <Row>
            {points.map((_, i) => (
              <Button
                key={i}
                label={String(i + 1)}
                hint={`Ecke ${i + 1} entfernen`}
                onPress={() => onChange(points.filter((_, j) => j !== i))}
              />
            ))}
          </Row>
        </Section>
      )}
    </>
  );
}
