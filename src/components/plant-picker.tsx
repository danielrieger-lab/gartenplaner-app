import { useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import { Field } from '@/components/controls';
import { Sheet } from '@/components/sheet';
import { Sources } from '@/components/sources';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { Candidate } from '@/lib/garden';
import { needsText, plantById, spacingText } from '@/lib/plants';

interface Props {
  visible: boolean;
  candidates: Candidate[];
  onPick: (plantId: string) => void;
  onClose: () => void;
}

const names = (ids: string[]) => ids.map((id) => plantById(id).name).join(', ');

export function PlantPicker({ visible, candidates, onPick, onClose }: Props) {
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const found = candidates.filter(({ plant }) =>
    `${plant.name} ${needsText(plant)}`.toLowerCase().includes(query),
  );

  return (
    <Sheet
      visible={visible}
      title="Pflanze wählen"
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
        ListHeaderComponent={<Field label="Suchen (Name, Starkzehrer, halbschattig …)" value={search} onChange={setSearch} />}
        ListFooterComponent={<Sources />}
        ListEmptyComponent={<ThemedText type="small">Keine Pflanze gefunden.</ThemedText>}
        renderItem={({ item: { plant, good, bad, disputed, rotation } }) => (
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
            {disputed.length > 0 && (
              <ThemedText type="small" themeColor="textSecondary">
                Quellen uneinig bei {names(disputed)}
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
