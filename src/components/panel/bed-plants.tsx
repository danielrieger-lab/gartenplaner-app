import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Row, Section } from '@/components/controls';
import { PlantPicker } from '@/components/plant-picker';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import {
  badNeighbours,
  bedHistory,
  candidatesFor,
  plantingsOf,
  rotationHint,
  yearId,
} from '@/lib/garden';
import { needsText, plantById, relation, spacingText, type Relation } from '@/lib/plants';
import { newId, put, remove } from '@/lib/store';
import type { Item, Records, WithId } from '@/lib/types';

interface Props {
  bed: WithId<Item>;
  year: number;
  records: Records;
}

const RELATION_TEXT: Record<Exclude<Relation, 'neutral'>, string> = {
  great: 'Sehr gute Nachbarn',
  good: 'Gute Nachbarn',
  bad: 'Schlechte Nachbarn, besser trennen',
};

export function BedPlants({ bed, year, records }: Props) {
  const bedId = bed.id;
  const theme = useTheme();
  const [picking, setPicking] = useState(false);
  const plantings = plantingsOf(records, bedId);
  const plantIds = plantings.map((planting) => planting.plantId);
  const history = bedHistory(records, bedId, year);
  const distantBad = badNeighbours(plantIds.map((id) => [id])).filter((n) => !n.adjacent);
  const candidates = candidatesFor(records, bed);
  const suggestions = candidates
    .filter((c) => c.good.length && !c.bad.length && !c.rotation && !plantIds.includes(c.plant.id))
    .slice(0, 6);

  const add = (plantId: string) =>
    put({
      id: yearId(newId(), year),
      kind: 'planting',
      data: { bedId, plantId, position: (plantings.at(-1)?.position ?? -1) + 1 },
    });

  const swap = (i: number, j: number) => {
    const order = [...plantings];
    [order[i], order[j]] = [order[j], order[i]];
    put(
      ...order.map(({ id, ...data }, position) => ({
        id,
        kind: 'planting' as const,
        data: { ...data, position },
      })),
    );
  };

  return (
    <>
      <Section title={`Bepflanzung ${year}`}>
        {plantings.length === 0 && (
          <ThemedText type="small">Noch leer. Jede Pflanze bekommt eine eigene Reihe.</ThemedText>
        )}
        {plantings.map((planting, i) => {
          const plant = plantById(planting.plantId);
          const next = plantings[i + 1];
          const rel = next ? relation(planting.plantId, next.plantId) : 'neutral';
          const rotation = rotationHint(records, bed, planting.plantId);
          return (
            <View key={planting.id} style={styles.entry}>
              <View style={[styles.plant, { backgroundColor: theme.backgroundElement }]}>
                <View style={styles.name}>
                  <ThemedText type="smallBold">
                    {plant.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {needsText(plant)}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {spacingText(plant)}
                  </ThemedText>
                  {rotation && (
                    <ThemedText type="small" themeColor="bad">
                      ↻ {rotation}
                    </ThemedText>
                  )}
                </View>
                <Button
                  label="↑"
                  hint={`${plant.name} nach vorn`}
                  disabled={i === 0}
                  onPress={() => swap(i, i - 1)}
                />
                <Button
                  label="↓"
                  hint={`${plant.name} nach hinten`}
                  disabled={!next}
                  onPress={() => swap(i, i + 1)}
                />
                <Button
                  label="✕"
                  hint={`${plant.name} entfernen`}
                  onPress={() => remove(planting.id)}
                />
              </View>
              {rel !== 'neutral' && (
                <ThemedText
                  type="smallBold"
                  themeColor={rel === 'bad' ? 'bad' : 'good'}
                  style={styles.relation}>
                  {RELATION_TEXT[rel]}
                </ThemedText>
              )}
            </View>
          );
        })}
        {distantBad.length > 0 && (
          <View style={[styles.warning, { backgroundColor: theme.badBackground }]}>
            <ThemedText type="smallBold" themeColor="bad">
              Im selben Beet ungünstig
            </ThemedText>
            {distantBad.map(({ a, b }) => (
              <ThemedText key={`${a}|${b}`} type="small" themeColor="bad">
                {plantById(a).name} und {plantById(b).name}
              </ThemedText>
            ))}
          </View>
        )}
        <Button kind="primary" label="+ Pflanze" onPress={() => setPicking(true)} />
      </Section>
      {suggestions.length > 0 && (
        <Section title="Gute Nachbarn für dieses Beet">
          <Row>
            {suggestions.map(({ plant }) => (
              <Button
                key={plant.id}
                label={plant.name}
                hint={`${plant.name} hinzufügen`}
                onPress={() => add(plant.id)}
              />
            ))}
          </Row>
        </Section>
      )}
      {history.length > 0 && (
        <Section title="Frühere Jahre">
          {history.map((entry) => (
            <ThemedText key={entry.year} type="small">
              {entry.year}: {entry.plantIds.map((id) => plantById(id).name).join(', ')}
            </ThemedText>
          ))}
        </Section>
      )}
      <PlantPicker
        visible={picking}
        candidates={candidates}
        onClose={() => setPicking(false)}
        onPick={(plantId) => {
          add(plantId);
          setPicking(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  entry: { gap: 4 },
  plant: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, paddingLeft: 12 },
  name: { flex: 1, paddingVertical: 8 },
  relation: { paddingLeft: 12 },
  warning: { borderRadius: 12, padding: 12 },
});
