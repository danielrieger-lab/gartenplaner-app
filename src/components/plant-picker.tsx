import { useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import { Field } from '@/components/controls';
import { Sheet } from '@/components/sheet';
import { Sources } from '@/components/sources';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { Candidate } from '@/lib/garden';
import { hasPlants } from '@/lib/catalog';
import { needsText, plantById, spacingText, timesText } from '@/lib/plants';

interface Props {
  visible: boolean;
  title?: string;
  candidates: Candidate[];
  onPick: (plantId: string) => void;
  onClose: () => void;
}

const names = (ids: string[]) => ids.map((id) => plantById(id).name).join(', ');

export function PlantPicker({ visible, title = 'Pflanze wählen', candidates, onPick, onClose }: Props) {
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const found = candidates.filter(({ plant }) =>
    [plant.name, ...(plant.names ?? []), needsText(plant), plant.family]
      .join(' ')
      .toLowerCase()
      .includes(query),
  );

  return (
    <Sheet
      visible={visible}
      title={title}
      onClose={() => {
        setSearch('');
        onClose();
      }}>
      <FlatList
        data={found}
        keyExtractor={(c) => c.plant.id}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<Field label="Suchen (Name, Starkzehrer, C-Reihe …)" value={search} onChange={setSearch} />}
        ListFooterComponent={<Sources />}
        ListEmptyComponent={
          <ThemedText type="small">
            {hasPlants()
              ? 'Keine Pflanze gefunden.'
              : 'Die Pflanzendaten kommen beim ersten Abgleich mit dem Internet auf dieses Gerät.'}
          </ThemedText>
        }
        renderItem={({ item: { plant, good, bad, rotation, fits } }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setSearch('');
              onPick(plant.id);
            }}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: bad.length ? theme.badBackground : theme.backgroundElement,
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            <ThemedText type="smallBold">
              {plant.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {needsText(plant)}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {spacingText(plant)}
            </ThemedText>
            {timesText(plant).map((line) => (
              <ThemedText key={line} type="small" themeColor="textSecondary">
                {line}
              </ThemedText>
            ))}
            {!fits && (
              <ThemedText type="small" themeColor="bad">
                Gehört in eine {plant.franck.join('- oder ')}-Reihe
              </ThemedText>
            )}
            {good.length > 0 && (
              <ThemedText type="small" themeColor="good">
                Gut neben {names(good)}
              </ThemedText>
            )}
            {bad.length > 0 && (
              <ThemedText type="small" themeColor="bad">
                Schlecht neben {names(bad)}
              </ThemedText>
            )}
            {rotation && (
              <ThemedText type="small" themeColor="bad">
                ↻ {rotation}
              </ThemedText>
            )}
          </Pressable>
        )}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // Feste Höhe, damit der Dialog beim Suchen nicht springt; kleinere Bildschirme kürzen sie.
  scroll: { flexGrow: 0, flexShrink: 1, height: 640 },
  list: { gap: 8 },
  card: { borderRadius: 12, padding: 12, gap: 2 },
});
