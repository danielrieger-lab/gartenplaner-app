import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/controls';
import { NewSeason } from '@/components/new-season';
import { ItemPanel } from '@/components/panel/item-panel';
import { OverviewPanel } from '@/components/panel/overview-panel';
import { PlotPanel } from '@/components/panel/plot-panel';
import { GardenPlan } from '@/components/plan/garden-plan';
import { ThemedText } from '@/components/themed-text';
import { ITEM_KINDS } from '@/constants/item-kinds';
import { useTheme } from '@/hooks/use-theme';
import { confirmDelete } from '@/lib/confirm';
import {
  badNeighbours,
  gardenYear,
  isBed,
  itemsOfYear,
  PLOT_ID,
  plantingsOf,
  plotPoints,
  seasonDrafts,
  seasonIds,
  yearId,
  yearsOf,
} from '@/lib/garden';
import { bounds, round } from '@/lib/geometry';
import { newId, put, remove, removeItem, useGarden } from '@/lib/store';
import { useSyncStatus, type SyncStatus } from '@/lib/sync';
import type { Item, ItemKind, Point, WithId } from '@/lib/types';

const STATUS: Record<SyncStatus, string> = {
  local: 'Nur auf diesem Gerät',
  syncing: 'Gleicht ab …',
  synced: 'Abgeglichen',
  offline: 'Offline, wird nachgeholt',
  error: 'Abgleich abgelehnt, Supabase prüfen',
};

export default function GardenScreen() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const { loaded, records } = useGarden();
  const status = useSyncStatus();
  const [chosenYear, setChosenYear] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingPlot, setEditingPlot] = useState(false);
  const [creatingSeason, setCreatingSeason] = useState(false);

  if (!loaded) return <View style={[styles.fill, { backgroundColor: theme.background }]} />;

  const years = yearsOf(records);
  const lastYear = years[years.length - 1];
  const currentYear = years.includes(gardenYear()) ? gardenYear() : lastYear;
  const year = chosenYear !== null && years.includes(chosenYear) ? chosenYear : currentYear;
  const points = plotPoints(records);
  const items = itemsOfYear(records, year);
  const plants = Object.fromEntries(
    items
      .filter((item) => isBed(item.type))
      .map((bed) => [bed.id, plantingsOf(records, bed.id).map((x) => x.plantId)]),
  );
  const warnings = new Set(
    Object.keys(plants).filter((bedId) => badNeighbours(plants[bedId]).length > 0),
  );
  const selected = items.find((item) => item.id === selectedId);
  const sideBySide = width >= 700 && width > height * 0.9;

  const saveItem = ({ id, ...data }: WithId<Item>) => put({ id, kind: 'item', data });
  const savePlot = (next: Point[]) => put({ id: PLOT_ID, kind: 'plot', data: { points: next } });

  const addItem = (type: ItemKind) => {
    const kind = ITEM_KINDS[type];
    const bed = isBed(type);
    const same = items.filter((item) => item.type === type).length;
    const box = bounds(points);
    const id = bed ? yearId(newId(), year) : newId();
    const offset = (items.length % 5) * 0.5;
    saveItem({
      id,
      type,
      name: bed || same ? `${kind.label} ${same + 1}` : kind.label,
      x: round(box.x + box.w / 2 + offset),
      y: round(box.y + box.h / 2 + offset),
      w: kind.w,
      h: kind.h,
      rotation: 0,
      year: bed ? year : null,
    });
    setSelectedId(id);
  };

  const deleteSelected = (item: WithId<Item>) =>
    confirmDelete(
      `${item.name || ITEM_KINDS[item.type].label} löschen?`,
      isBed(item.type)
        ? `Das Beet und seine Bepflanzung verschwinden aus ${year}.`
        : 'Es verschwindet aus allen Gartenjahren.',
      () => {
        setSelectedId(null);
        removeItem(item.id);
      },
    );

  const deleteYear = () =>
    confirmDelete(
      `Jahr ${year} löschen?`,
      'Alle Beete und Pflanzungen dieses Jahres gehen verloren, auf allen Geräten.',
      () => {
        setChosenYear(null);
        remove(...seasonIds(records, year));
      },
    );

  const createSeason = (mode: Parameters<typeof seasonDrafts>[3]) => {
    const next = lastYear + 1;
    put(
      // Das bisherige Jahr mitspeichern, damit es auch ohne Beete erhalten bleibt.
      { id: `season@${year}`, kind: 'season', data: { year } },
      ...seasonDrafts(records, year, next, mode),
    );
    setChosenYear(next);
    setSelectedId(null);
    setCreatingSeason(false);
  };

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.years}>
          <View style={styles.yearRow}>
            {years.map((y) => (
              <Button
                key={y}
                label={String(y)}
                selected={y === year}
                onPress={() => {
                  setChosenYear(y);
                  setSelectedId(null);
                }}
              />
            ))}
            <Button label="+ Neues Jahr" onPress={() => setCreatingSeason(true)} />
          </View>
        </ScrollView>
        <ThemedText
          type="small"
          themeColor={status === 'error' ? 'bad' : 'textSecondary'}
          style={styles.status}>
          {STATUS[status]}
        </ThemedText>
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.fill, sideBySide && styles.horizontal]}>
        <GardenPlan
          points={points}
          items={items}
          plants={plants}
          warnings={warnings}
          selectedId={selectedId}
          editingPlot={editingPlot}
          onSelect={setSelectedId}
          onChangeItem={saveItem}
          onChangePlot={savePlot}
        />
        <ScrollView
          key={editingPlot ? 'plot' : (selected?.id ?? 'overview')}
          keyboardShouldPersistTaps="handled"
          style={[sideBySide ? styles.side : styles.bottom, { borderColor: theme.border }]}
          contentContainerStyle={styles.panel}>
          {editingPlot ? (
            <PlotPanel points={points} onChange={savePlot} onDone={() => setEditingPlot(false)} />
          ) : selected ? (
            <ItemPanel
              item={selected}
              records={records}
              onChange={saveItem}
              onClose={() => setSelectedId(null)}
              onDelete={() => deleteSelected(selected)}
            />
          ) : (
            <OverviewPanel
              year={year}
              items={items}
              plants={plants}
              onAdd={addItem}
              onSelect={setSelectedId}
              onEditPlot={() => setEditingPlot(true)}
              onDeleteYear={years.length > 1 ? deleteYear : null}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      <NewSeason
        visible={creatingSeason}
        from={year}
        year={lastYear + 1}
        onClose={() => setCreatingSeason(false)}
        onCreate={createSeason}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  horizontal: { flexDirection: 'row' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  years: { flex: 1 },
  yearRow: { flexDirection: 'row', gap: 8 },
  status: { maxWidth: 150, textAlign: 'right' },
  side: { flexGrow: 0, flexShrink: 0, width: 340, borderLeftWidth: 1 },
  bottom: { flexGrow: 0, flexShrink: 0, height: '46%', borderTopWidth: 1 },
  panel: { padding: 16, gap: 20 },
});
