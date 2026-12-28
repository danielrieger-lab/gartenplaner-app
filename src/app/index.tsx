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
import { GardenPlan, type Drawing } from '@/components/plan/garden-plan';
import { ThemedText } from '@/components/themed-text';
import { ITEM_KINDS } from '@/constants/item-kinds';
import { useTheme } from '@/hooks/use-theme';
import { useCatalogVersion } from '@/lib/catalog';
import { confirmDelete } from '@/lib/confirm';
import { DEFAULT_FRANCK } from '@/lib/franck';
import {
  badNeighbours,
  bedRows,
  copyDrafts,
  gardenYear,
  innerBeds,
  isBed,
  itemDrafts,
  itemsOfYear,
  PLOT_ID,
  plantingsOf,
  plotOrigin,
  plotPoints,
  rootId,
  rowRemoval,
  rowsSideBySide,
  seasonDrafts,
  seasonIds,
  yearId,
  yearsOf,
} from '@/lib/garden';
import { bounds, rotate, round } from '@/lib/geometry';
import { change, newId, put, remove, removeItem, undo, useGarden } from '@/lib/store';
import { useSyncStatus, type SyncStatus } from '@/lib/sync';
import type { Item, ItemKind, Point, WithId } from '@/lib/types';

const STATUS: Record<SyncStatus, string> = {
  local: 'Nur auf diesem Gerät',
  syncing: 'Gleicht ab …',
  synced: 'Abgeglichen',
  offline: 'Offline, wird nachgeholt',
  error: 'Abgleich abgelehnt, Supabase prüfen',
};

/** Neue Pflanzendaten wirken überall, deshalb baut sich der Bildschirm dann neu auf. */
export default function Index() {
  return <GardenScreen key={useCatalogVersion()} />;
}

function GardenScreen() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const { loaded, records, history } = useGarden();
  const status = useSyncStatus();
  const [chosenYear, setChosenYear] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingPlot, setEditingPlot] = useState(false);
  const [drawing, setDrawing] = useState<{ bedId: string; mode: Drawing } | null>(null);
  const [creatingSeason, setCreatingSeason] = useState(false);

  if (!loaded) return <View style={[styles.fill, { backgroundColor: theme.background }]} />;

  const years = yearsOf(records);
  const lastYear = years[years.length - 1];
  const currentYear = years.includes(gardenYear()) ? gardenYear() : lastYear;
  const year = chosenYear !== null && years.includes(chosenYear) ? chosenYear : currentYear;
  const points = plotPoints(records);
  const origin = plotOrigin(records);
  const items = itemsOfYear(records, year);
  const plants = Object.fromEntries(
    items
      .filter((item) => isBed(item.type))
      .map((bed) => [bed.id, bedRows(bed, plantingsOf(records, bed.id))]),
  );
  const warnings = new Set(
    items
      .filter((x) => plants[x.id] && badNeighbours(rowsSideBySide(x, plants[x.id]), !!x.franck).length > 0)
      .map((x) => x.id),
  );
  const selected = items.find((item) => item.id === selectedId);
  const drawingNow = selected?.franck && drawing?.bedId === selected.id ? drawing.mode : null;
  const sideBySide = width >= 700 && width > height * 0.9;

  const saveItem = (item: WithId<Item>) => put(...itemDrafts(items, item));
  const savePlot = (next: Point[]) => put({ id: PLOT_ID, kind: 'plot', data: { points: next, origin } });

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
      ...(type === 'beet' && { franck: DEFAULT_FRANCK }),
    });
    setSelectedId(id);
  };

  /** Neues Beet in der Mitte des äußeren, höchstens halb so groß und gleich ausgerichtet. */
  const addInside = (outer: WithId<Item>) => {
    const id = yearId(newId(), year);
    const count = innerBeds(items, outer.id).length;
    const wide = outer.w >= outer.h;
    // Weitere Beete liegen versetzt entlang der längeren Seite.
    const shift = [0, 0.25, -0.25, 0.125, -0.125][count % 5] * Math.max(outer.w, outer.h);
    const p = rotate({ x: wide ? shift : 0, y: wide ? 0 : shift }, outer.rotation);
    const { w, h } = ITEM_KINDS.beet;
    const size = (limit: number, side: number) => Math.max(0.3, round(Math.min(limit, side / 2)));
    saveItem({
      id,
      type: 'beet',
      name: `${outer.name}, Beet ${count + 1}`,
      x: outer.x + p.x,
      y: outer.y + p.y,
      w: size(wide ? w : h, outer.w),
      h: size(wide ? h : w, outer.h),
      rotation: outer.rotation,
      year,
      inside: rootId(outer.id),
      franck: DEFAULT_FRANCK,
    });
    setSelectedId(id);
  };

  const copyItem = (item: WithId<Item>) => {
    const drafts = copyDrafts(items, item, newId);
    put(...drafts);
    setSelectedId(drafts[0].id);
  };

  const deleteRow = (bed: WithId<Item>, row: number) => {
    const { drafts, removed } = rowRemoval(records, bed, row);
    change(drafts, removed);
  };

  const deleteSelected = (item: WithId<Item>) =>
    confirmDelete(
      `${item.name || ITEM_KINDS[item.type].label} löschen?`,
      isBed(item.type)
        ? `Das Beet und seine Bepflanzung verschwinden aus ${year}. Beete darin bleiben stehen.`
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
          origin={origin}
          items={items}
          plants={plants}
          warnings={warnings}
          selectedId={selectedId}
          editingPlot={editingPlot}
          onSelect={setSelectedId}
          onChangeItem={saveItem}
          onChangePlot={savePlot}
          onUndo={history.length ? undo : null}
          drawing={drawingNow}
          onStopDrawing={() => setDrawing(null)}
          onDeleteRow={(row) => selected && deleteRow(selected, row)}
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
              onCopy={() => copyItem(selected)}
              onDraw={(mode) => setDrawing({ bedId: selected.id, mode })}
              onDeleteRow={(row) => deleteRow(selected, row)}
              onAddInside={() => addInside(selected)}
              onSelect={setSelectedId}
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
