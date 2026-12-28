import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, NumberField, Row, Section } from '@/components/controls';
import type { Drawing } from '@/components/plan/garden-plan';
import { PlantPicker } from '@/components/plant-picker';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import {
  fitsRow,
  ROW_COLORS,
  ROW_TEXT,
  rowAngle,
  rowCount,
  rowLines,
  rowOrder,
  rowType,
} from '@/lib/franck';
import {
  bedRows,
  candidatesFor,
  neighboursIn,
  plantingsOf,
  rotationHint,
  rowsSideBySide,
  yearId,
} from '@/lib/garden';
import { plantById, spacingText } from '@/lib/plants';
import { newId, put, remove } from '@/lib/store';
import type { Franck, Item, Records, WithId } from '@/lib/types';

interface Props {
  bed: WithId<Item>;
  franck: Franck;
  records: Records;
  onChange: (franck: Franck | undefined) => void;
  onDraw: (drawing: Drawing) => void;
  onDeleteRow: (row: number) => void;
}

const STARTS = ['A-C-B-C', 'C-B-C-A', 'B-C-A-C', 'C-A-C-B'];
const pairNames = (a: string, b: string) => `${plantById(a).name} und ${plantById(b).name}`;

/** Ein Beet als Reihenmischkultur: feste Reihen, in jeder eine oder mehrere Pflanzen. */
export function FranckRows({ bed, franck, records, onChange, onDraw, onDeleteRow }: Props) {
  const theme = useTheme();
  const [picking, setPicking] = useState<number | null>(null);
  const plantings = plantingsOf(records, bed.id);
  const count = rowCount(bed, franck);
  const near = neighboursIn(rowsSideBySide(bed, bedRows(bed, plantings))).filter((n) => n.adjacent);
  const bad = near.filter((n) => n.relation === 'bad');
  const good = near.length - bad.length;
  const order = rowOrder(bed, franck);
  const { lines } = franck;
  const inRow = (row: number) =>
    plantings.filter((x) => (lines ? x.position : Math.min(x.position, count - 1)) === row);
  const waiting = lines ? plantings.filter((x) => x.position >= count) : [];

  const nextType = (row: number) => {
    const type = ({ A: 'B', B: 'C', C: 'A' } as const)[rowType(franck, row)];
    onChange({ ...franck, lines: lines?.map((x, i) => (i === row ? { ...x, type } : x)) });
  };
  const draw = (start: Franck['lines']) => {
    onChange({ ...franck, lines: start });
    onDraw('rows');
  };
  /** Zurück zu gleichmäßigen Reihen; die Pflanzen behalten ihre Folge im Beet. */
  const spreadEvenly = () => {
    const { id, ...data } = bed;
    put(
      { id, kind: 'item', data: { ...data, franck: { ...franck, lines: undefined } } },
      ...plantings
        .filter((x) => x.position < count)
        .map(({ id: plantingId, ...planting }) => ({
          id: plantingId,
          kind: 'planting' as const,
          data: { ...planting, position: order.indexOf(planting.position) },
        })),
    );
  };

  return (
    <>
      <Section title={`Reihen ${bed.year}`}>
        {(['A', 'B', 'C'] as const).map((type) => (
          <View key={type} style={styles.legend}>
            <Letter type={type} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.fill}>
              {ROW_TEXT[type]}
            </ThemedText>
          </View>
        ))}
        {bad.length > 0 && (
          <View style={[styles.box, { backgroundColor: theme.badBackground }]}>
            <ThemedText type="smallBold" themeColor="bad">
              Schlechte Nachbarn, besser trennen
            </ThemedText>
            {bad.map(({ a, b }) => (
              <ThemedText key={`${a}|${b}`} type="small" themeColor="bad">
                {pairNames(a, b)}
              </ThemedText>
            ))}
          </View>
        )}
        {good > 0 && (
          <ThemedText type="small" themeColor="good">
            {good === 1 ? 'Ein gutes Nachbarpaar' : `${good} gute Nachbarpaare`}
          </ThemedText>
        )}
        {waiting.length > 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            Noch ohne Reihe: {waiting.map((x) => plantById(x.plantId).name).join(', ')}. Sie kommen
            der Reihe nach in die nächsten Reihen, die du zeichnest.
          </ThemedText>
        )}
        {order.map((row, place) => {
          const type = rowType(franck, row);
          return (
            <View key={row} style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
              {lines ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Art von Reihe ${place + 1} wechseln, jetzt ${type}`}
                  hitSlop={8}
                  onPress={() => nextType(row)}>
                  <Letter type={type} number={place + 1} />
                </Pressable>
              ) : (
                <Letter type={type} number={place + 1} />
              )}
              <View style={styles.fill}>
                {inRow(row).length === 0 && (
                  <ThemedText type="small" themeColor="textSecondary">
                    frei
                  </ThemedText>
                )}
                {inRow(row).map((planting) => {
                  const plant = plantById(planting.plantId);
                  const rotation = rotationHint(records, bed, planting.plantId, row);
                  return (
                    <View key={planting.id} style={styles.plant}>
                      <View style={styles.fill}>
                        <ThemedText type="smallBold">{plant.name}</ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {spacingText(plant)}
                        </ThemedText>
                        {!fitsRow(plant.franck, type) && (
                          <ThemedText type="small" themeColor="bad">
                            gehört in eine {plant.franck.join('- oder ')}-Reihe
                          </ThemedText>
                        )}
                        {rotation && (
                          <ThemedText type="small" themeColor="bad">
                            ↻ {rotation}
                          </ThemedText>
                        )}
                      </View>
                      <Button
                        label="✕"
                        hint={`${plant.name} aus Reihe ${place + 1} entfernen`}
                        onPress={() => remove(planting.id)}
                      />
                    </View>
                  );
                })}
              </View>
              <Button
                label="+"
                hint={`Pflanze in Reihe ${place + 1} setzen`}
                onPress={() => setPicking(row)}
              />
              {lines && (
                <Button
                  label="−"
                  hint={`Reihe ${place + 1} löschen`}
                  onPress={() => onDeleteRow(row)}
                />
              )}
            </View>
          );
        })}
      </Section>
      <Section title="Reihenmischkultur">
        {lines ? (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              Deine Reihen sind von Hand gezeichnet. Tippe oben auf den Buchstaben, um die Art zu
              wechseln.
            </ThemedText>
            <Button
              kind="primary"
              label="Reihen im Plan zeichnen und ändern"
              onPress={() => onDraw('rows')}
            />
            <Button label="Reihen wieder gleichmäßig verteilen" onPress={spreadEvenly} />
          </>
        ) : (
          <>
            <NumberField
              label="Reihenabstand (cm), üblich 40 bis 50"
              value={franck.spacing * 100}
              min={20}
              onChange={(cm) => onChange({ ...franck, spacing: cm / 100 })}
            />
            <ThemedText type="small" themeColor="textSecondary">
              Das Beet beginnt mit
            </ThemedText>
            <Row>
              {STARTS.map((label, start) => (
                <Button
                  key={label}
                  label={label}
                  selected={start === franck.start}
                  onPress={() => onChange({ ...franck, start })}
                />
              ))}
            </Row>
            <Button
              kind="primary"
              label="Richtung im Plan vorgeben"
              onPress={() => onDraw('direction')}
            />
            <Row>
              <Button
                label="Quer"
                selected={franck.angle === undefined && !franck.lengthwise}
                onPress={() => onChange({ ...franck, angle: undefined, lengthwise: false })}
              />
              <Button
                label="Längs"
                selected={franck.angle === undefined && !!franck.lengthwise}
                onPress={() => onChange({ ...franck, angle: undefined, lengthwise: true })}
              />
              <NumberField
                label="Winkel zum Beet (°)"
                value={rowAngle(bed, franck)}
                min={0}
                onChange={(angle) => onChange({ ...franck, angle: angle % 180 })}
              />
            </Row>
            <Button label="Diese Reihen einzeln anpassen" onPress={() => draw(rowLines(bed, franck))} />
            <Button label="Reihen selbst einzeichnen" onPress={() => draw([])} />
          </>
        )}
        {count % 4 !== 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            {count} Reihen: Der Rhythmus geht beim Jahreswechsel nur auf, wenn die Zahl der Reihen
            durch 4 teilbar ist.
          </ThemedText>
        )}
        <ThemedText type="small" themeColor="textSecondary">
          Im Frühling kommt Spinat zwischen die Reihen. Vor der Blüte wird er abgehackt und bleibt als
          Mulch liegen. Leere Reihen bekommen im Herbst Gelbsenf. Legst du ein neues Gartenjahr mit
          Bepflanzung an,{' '}
          {lines
            ? 'bleiben deine Reihen liegen und die Pflanzen rücken eine Reihe weiter.'
            : 'rücken alle Reihen eine halbe Reihe weiter.'}
        </ThemedText>
        <Button label="Ohne feste Reihen planen" onPress={() => onChange(undefined)} />
      </Section>
      <PlantPicker
        visible={picking !== null}
        title={
          picking === null
            ? ''
            : `Reihe ${order.indexOf(picking) + 1}, Art ${rowType(franck, picking)}`
        }
        candidates={picking === null ? [] : candidatesFor(records, bed, picking)}
        onClose={() => setPicking(null)}
        onPick={(plantId) => {
          put({
            id: yearId(newId(), bed.year ?? 0),
            kind: 'planting',
            data: { bedId: bed.id, plantId, position: picking ?? 0 },
          });
          setPicking(null);
        }}
      />
    </>
  );
}

function Letter({ type, number }: { type: 'A' | 'B' | 'C'; number?: number }) {
  return (
    <View style={[styles.letter, { backgroundColor: ROW_COLORS[type] }]}>
      <ThemedText type="smallBold" style={styles.ink}>
        {number ? `${number} ${type}` : type}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: { borderRadius: 12, padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingLeft: 8 },
  plant: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  letter: {
    minWidth: 44,
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ink: { color: '#17210F' },
});
