import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Text } from 'react-native-svg';

import { Button } from '@/components/controls';
import { ThemedText } from '@/components/themed-text';
import { PlanItem } from '@/components/plan/plan-item';
import { layerOf } from '@/constants/item-kinds';
import { useTheme } from '@/hooks/use-theme';
import { AERIAL_SOURCE, aerialImage } from '@/lib/aerial';
import { alignRows, drawRow, keepRows, moveRow, type RowPart } from '@/lib/franck';
import { carriedBeds, depthOf, innerBeds } from '@/lib/garden';
import {
  bounds,
  contains,
  CORNERS,
  distance,
  midpoint,
  resizeHandle,
  resizeTo,
  rotate,
  round,
  segmentDistance,
  toLocal,
  turnHandle,
  turnTo,
} from '@/lib/geometry';
import type { Item, Point, UtmOrigin, WithId } from '@/lib/types';

type PlanItemData = WithId<Item>;

/** Striche im gewählten Beet: Richtung aller Reihen vorgeben oder Reihen einzeln zeichnen. */
export type Drawing = 'direction' | 'rows';

interface Props {
  points: Point[];
  origin: UtmOrigin | undefined;
  items: PlanItemData[];
  plants: Record<string, string[][]>;
  warnings: Set<string>;
  selectedId: string | null;
  editingPlot: boolean;
  drawing: Drawing | null;
  onStopDrawing: () => void;
  onDeleteRow: (row: number) => void;
  onSelect: (id: string | null) => void;
  onChangeItem: (item: PlanItemData) => void;
  onChangePlot: (points: Point[]) => void;
  /** null, wenn es nichts zurückzunehmen gibt. */
  onUndo: (() => void) | null;
}

interface Size {
  width: number;
  height: number;
}

/** Ausschnitt: Bildschirmpunkte pro Meter und Verschiebung. */
interface Viewport {
  scale: number;
  x: number;
  y: number;
}

type Drag = { start: Point; moved: boolean } & (
  | { mode: 'pan'; view: Viewport }
  | { mode: 'pinch'; view: Viewport; gap: number }
  | { mode: 'move'; item: PlanItemData }
  | { mode: 'resize'; item: PlanItemData; corner: Point }
  | { mode: 'turn'; item: PlanItemData }
  | { mode: 'direction' | 'row'; item: PlanItemData }
  | { mode: 'line'; item: PlanItemData; row: number; part: RowPart }
  | { mode: 'corner'; points: Point[]; index: number }
);

const TOUCH = 26;
/** Abstand des Drehgriffs vom Element in Bildschirmpunkten. */
const TURN_GAP = 34;
/** Höhe des Hinweises über dem Plan beim Zeichnen; das Beet liegt darunter frei. */
const BANNER = 64;
const BLUE = '#1D4ED8';

function fit(points: Point[], size: Size): Viewport {
  const box = bounds(points);
  const margin = 36;
  const controls = 32; // Platz für die Zoom-Knöpfe am unteren Rand
  const scale = Math.max(
    1,
    Math.min(
      (size.width - 2 * margin) / Math.max(box.w, 1),
      (size.height - 2 * margin - controls) / Math.max(box.h, 1),
    ),
  );
  return {
    scale,
    x: size.width / 2 - (box.x + box.w / 2) * scale,
    y: (size.height - controls) / 2 - (box.y + box.h / 2) * scale,
  };
}

function zoomAt(view: Viewport, factor: number, at: Point): Viewport {
  const scale = Math.min(400, Math.max(2, view.scale * factor));
  const f = scale / view.scale;
  return { scale, x: at.x - (at.x - view.x) * f, y: at.y - (at.y - view.y) * f };
}

function touchesOf({ nativeEvent }: GestureResponderEvent): Point[] {
  const { touches, locationX, locationY } = nativeEvent;
  if (touches.length < 2) return [{ x: locationX, y: locationY }];
  return touches.map((touch) => ({ x: touch.locationX, y: touch.locationY }));
}

export function GardenPlan(props: Props) {
  const { points, origin, items, plants, warnings, selectedId, editingPlot, drawing } = props;
  const theme = useTheme();
  const [size, setSize] = useState<Size | null>(null);
  // null = automatisch eingepasst, bis der Ausschnitt von Hand verändert wird
  const [manualView, setManualView] = useState<Viewport | null>(null);
  const [showPhoto, setShowPhoto] = useState(false);
  const [draftItem, setDraftItem] = useState<PlanItemData | null>(null);
  const [draftPoints, setDraftPoints] = useState<Point[] | null>(null);
  const [activeRow, setActiveRow] = useState<number | null>(null);
  const [drawingBefore, setDrawingBefore] = useState<string | null>(null);
  const drag = useRef<Drag | null>(null);

  // Beim Start des Zeichnens füllt das Beet den Plan.
  const drawingNow = drawing && `${drawing} ${selectedId}`;
  if (drawingNow !== drawingBefore) {
    setDrawingBefore(drawingNow);
    setActiveRow(null);
    const bed = items.find((item) => item.id === selectedId);
    if (drawingNow && bed && size) {
      const corners = CORNERS.map((corner) => resizeHandle(bed, corner));
      const next = fit(corners, { ...size, height: size.height - BANNER });
      setManualView({ ...next, y: next.y + BANNER });
    }
  }

  const view = manualView ?? (size ? fit(points, size) : { scale: 20, x: 0, y: 0 });
  const toWorld = (p: Point): Point => ({
    x: (p.x - view.x) / view.scale,
    y: (p.y - view.y) / view.scale,
  });

  const shownPoints = draftPoints ?? points;
  const drafts = draftItem ? [draftItem, ...carriedBeds(items, draftItem)] : [];
  const shownItems = items
    .map((item) => drafts.find((draft) => draft.id === item.id) ?? item)
    .sort(
      (a, b) =>
        layerOf(a.type) - layerOf(b.type) ||
        depthOf(items, a) - depthOf(items, b) ||
        a.id.localeCompare(b.id),
    );
  const selected = editingPlot ? undefined : shownItems.find((item) => item.id === selectedId);
  const lines = selected?.franck?.lines ?? [];
  const activeLine = drawing === 'rows' && activeRow !== null ? lines[activeRow] : undefined;

  const clearDrafts = () => {
    setDraftItem(null);
    setDraftPoints(null);
  };

  const begin = (at: Point): Drag => {
    const base = { start: at, moved: false };
    const p = toWorld(at);
    const near = TOUCH / view.scale;
    if (editingPlot) {
      const index = points.findIndex((corner) => distance(corner, p) < near);
      if (index >= 0) return { ...base, mode: 'corner', points, index };
      const edge = points.findIndex(
        (corner, i) => distance(midpoint(corner, points[(i + 1) % points.length]), p) < near,
      );
      if (edge >= 0) {
        const added = [...points.slice(0, edge + 1), p, ...points.slice(edge + 1)];
        return { ...base, mode: 'corner', points: added, index: edge + 1 };
      }
    } else if (selected && drawing === 'direction') {
      return { ...base, mode: 'direction', item: selected };
    } else if (selected && drawing === 'rows') {
      const line = activeRow === null ? undefined : lines[activeRow];
      if (line && activeRow !== null) {
        const local = toLocal(selected, p);
        const end = distance(line.a, local) < distance(line.b, local) ? 'a' : 'b';
        const part =
          distance(line[end], local) < near
            ? end
            : segmentDistance(local, line.a, line.b) < near / 2 && 'both';
        if (part) return { ...base, mode: 'line', item: selected, row: activeRow, part };
      }
      return { ...base, mode: 'row', item: selected };
    } else if (selected) {
      const move: Drag = { ...base, mode: 'move', item: selected };
      const inside = contains(selected, p);
      // Kleine Elemente bestünden sonst nur aus Griffen und ließen sich nicht verschieben.
      if (inside && Math.min(selected.w, selected.h) * view.scale < 2 * TOUCH) return move;
      if (distance(turnHandle(selected, TURN_GAP / view.scale), p) < near) {
        return { ...base, mode: 'turn', item: selected };
      }
      const gap = (corner: Point) => distance(resizeHandle(selected, corner), p);
      const corner = CORNERS.reduce((a, b) => (gap(b) < gap(a) ? b : a));
      if (gap(corner) < near) return { ...base, mode: 'resize', item: selected, corner };
      if (inside) return move;
    }
    return { ...base, mode: 'pan', view };
  };

  const onMove = (event: GestureResponderEvent) => {
    const touches = touchesOf(event);
    const current = drag.current;

    if (touches.length > 1) {
      const at = midpoint(touches[0], touches[1]);
      const gap = Math.max(1, distance(touches[0], touches[1]));
      if (current?.mode !== 'pinch') {
        clearDrafts();
        drag.current = { mode: 'pinch', start: at, moved: true, view, gap };
        return;
      }
      const zoomed = zoomAt(current.view, gap / current.gap, current.start);
      setManualView({
        ...zoomed,
        x: zoomed.x + at.x - current.start.x,
        y: zoomed.y + at.y - current.start.y,
      });
      return;
    }

    const at = touches[0];
    if (!current || current.mode === 'pinch') return;
    if (!current.moved && distance(at, current.start) < 6) return;
    current.moved = true;
    const dx = at.x - current.start.x;
    const dy = at.y - current.start.y;
    if (current.mode === 'pan') {
      setManualView({ ...current.view, x: current.view.x + dx, y: current.view.y + dy });
    } else if (current.mode === 'move') {
      setDraftItem({
        ...current.item,
        x: round(current.item.x + dx / view.scale),
        y: round(current.item.y + dy / view.scale),
      });
    } else if (current.mode === 'resize') {
      setDraftItem(
        keepRows(current.item, resizeTo(current.item, toWorld(at), current.corner)),
      );
    } else if (current.mode === 'turn') {
      setDraftItem(turnTo(current.item, toWorld(at)));
    } else if (current.mode !== 'corner') {
      const { item } = current;
      if (!item.franck) return;
      const [from, to] = [toWorld(current.start), toWorld(at)];
      const franck =
        current.mode === 'line'
          ? moveRow(item, item.franck, current.row, current.part, {
              x: dx / view.scale,
              y: dy / view.scale,
            })
          : (current.mode === 'row' ? drawRow : alignRows)(item, item.franck, from, to);
      setDraftItem(franck && { ...item, franck });
    } else {
      const p = toWorld(at);
      const moved = { x: round(p.x), y: round(p.y) };
      setDraftPoints(current.points.map((corner, i) => (i === current.index ? moved : corner)));
    }
  };

  const onEnd = () => {
    const current = drag.current;
    drag.current = null;
    if (draftItem) props.onChangeItem(draftItem);
    if (draftPoints) props.onChangePlot(draftPoints);
    clearDrafts();
    if (current?.mode === 'direction' && draftItem) props.onStopDrawing();
    if (current && !current.moved && !editingPlot) {
      const p = toWorld(current.start);
      if (drawing && selected) {
        const local = toLocal(selected, p);
        const gaps = lines.map((line) => segmentDistance(local, line.a, line.b));
        const nearest = gaps.indexOf(Math.min(...gaps));
        setActiveRow(gaps[nearest] < TOUCH / view.scale ? nearest : null);
        return;
      }
      const hit = [...shownItems].reverse().find((item) => contains(item, p, 8 / view.scale));
      props.onSelect(hit?.id ?? null);
    }
  };

  const zoomBy = (factor: number) => {
    if (!size) return;
    const middle = { x: size.width / 2, y: size.height / 2 };
    const next = zoomAt(view, factor, middle);
    // Ist etwas gewählt, rückt es beim Zoomen in die Mitte.
    if (selected) {
      next.x = middle.x - selected.x * next.scale;
      next.y = middle.y - selected.y * next.scale;
    }
    setManualView(next);
  };

  // Am PC zoomt das Mausrad auf die Stelle unter dem Zeiger.
  const wheel = Platform.OS === 'web' && {
    onWheel: (event: { deltaY: number; clientX: number; clientY: number; currentTarget: unknown }) => {
      const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const at = { x: event.clientX - box.left, y: event.clientY - box.top };
      setManualView(zoomAt(view, Math.exp(-event.deltaY / 500), at));
    },
  };

  const toPlan = (p: Point) => ({ x: p.x * view.scale, y: p.y * view.scale });
  const handles = selected && !drawing ? CORNERS.map((corner) => toPlan(resizeHandle(selected, corner))) : [];
  const turn = selected && !drawing && toPlan(turnHandle(selected, TURN_GAP / view.scale));
  const top = selected && toPlan(turnHandle(selected, 0));
  const rowEnds =
    selected && activeLine
      ? [activeLine.a, activeLine.b].map((p) => {
          const turned = rotate(p, selected.rotation);
          return toPlan({ x: selected.x + turned.x, y: selected.y + turned.y });
        })
      : [];
  const photo = showPhoto && origin ? aerialImage(points, origin) : null;
  const gridStep = view.scale > 18 ? 1 : 5;
  const box = bounds(shownPoints);
  const gridLines = (from: number, length: number) =>
    Array.from(
      { length: Math.min(300, Math.floor(length / gridStep) + 1) },
      (_, i) => from + i * gridStep,
    );
  const gridStroke = { stroke: '#FFFFFF', strokeOpacity: 0.25 };

  return (
    <View
      style={[styles.fill, { backgroundColor: theme.outside }]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}>
      <View
        {...wheel}
        accessibilityLabel="Gartenplan"
        style={styles.fill}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event) => {
          drag.current = begin(touchesOf(event)[0]);
        }}
        onResponderMove={onMove}
        onResponderRelease={onEnd}
        onResponderTerminate={() => {
          drag.current = null;
          clearDrafts();
        }}>
        {/* Ohne eigene Treffer, damit Berührungen immer relativ zum ganzen Plan gemeldet werden. */}
        <View style={[styles.fill, styles.untouchable]}>
          {photo && (
            <Image
              source={photo.uri}
              cachePolicy="disk"
              contentFit="fill"
              accessibilityLabel="Luftbild"
              style={[
                styles.photo,
                {
                  left: view.x + photo.x * view.scale,
                  top: view.y + photo.y * view.scale,
                  width: photo.w * view.scale,
                  height: photo.h * view.scale,
                },
              ]}
            />
          )}
          {size && (
            <Svg width={size.width} height={size.height} style={styles.photo}>
              <G transform={`translate(${view.x} ${view.y})`}>
                <Polygon
                  points={shownPoints
                    .map((p) => `${p.x * view.scale},${p.y * view.scale}`)
                    .join(' ')}
                  fill={theme.plot}
                  fillOpacity={photo ? 0 : 1}
                  stroke={editingPlot ? BLUE : theme.primary}
                  strokeWidth={3}
                  strokeLinejoin="round"
                />
                {gridLines(box.x, box.w).map((x) => (
                  <Line
                    key={`x${x}`}
                    x1={x * view.scale}
                    x2={x * view.scale}
                    y1={box.y * view.scale}
                    y2={(box.y + box.h) * view.scale}
                    {...gridStroke}
                  />
                ))}
                {gridLines(box.y, box.h).map((y) => (
                  <Line
                    key={`y${y}`}
                    x1={box.x * view.scale}
                    x2={(box.x + box.w) * view.scale}
                    y1={y * view.scale}
                    y2={y * view.scale}
                    {...gridStroke}
                  />
                ))}
                {shownItems.map((item) => (
                  <PlanItem
                    key={item.id}
                    item={item}
                    scale={view.scale}
                    rows={plants[item.id] ?? []}
                    warning={warnings.has(item.id)}
                    selected={item.id === selected?.id}
                    seeThrough={!!photo}
                    inner={depthOf(items, item) > 0}
                    outer={innerBeds(items, item.id).length > 0}
                    drawing={
                      drawing && item.id === selected?.id
                        ? { active: drawing === 'rows' ? activeRow : null }
                        : undefined
                    }
                  />
                ))}
                {turn && top && (
                  <>
                    <Line x1={top.x} y1={top.y} x2={turn.x} y2={turn.y} stroke={BLUE} strokeWidth={2} />
                    <Circle cx={turn.x} cy={turn.y} r={11} fill={BLUE} />
                    <Text x={turn.x} y={turn.y + 5} fontSize={14} fill="#FFFFFF" textAnchor="middle">
                      ↻
                    </Text>
                  </>
                )}
                {[...handles, ...rowEnds].map((p, i) => (
                  <Circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={7}
                    fill="#FFFFFF"
                    stroke={BLUE}
                    strokeWidth={3}
                  />
                ))}
                {editingPlot &&
                  shownPoints.map((corner, i) => {
                    const next = shownPoints[(i + 1) % shownPoints.length];
                    const a = toPlan(corner);
                    const m = toPlan(midpoint(corner, next));
                    return (
                      <G key={i}>
                        <Circle cx={m.x} cy={m.y} r={6} fill={BLUE} fillOpacity={0.45} />
                        <Text
                          x={m.x}
                          y={m.y - 10}
                          fontSize={12}
                          fill={theme.text}
                          textAnchor="middle">
                          {`${distance(corner, next).toFixed(1).replace('.', ',')} m`}
                        </Text>
                        <Circle
                          cx={a.x}
                          cy={a.y}
                          r={10}
                          fill="#FFFFFF"
                          stroke={BLUE}
                          strokeWidth={3}
                        />
                        <Text x={a.x} y={a.y + 4} fontSize={11} fill={BLUE} textAnchor="middle">
                          {i + 1}
                        </Text>
                      </G>
                    );
                  })}
              </G>
            </Svg>
          )}
        </View>
      </View>
      {photo && (
        <ThemedText type="small" style={styles.source}>
          {AERIAL_SOURCE}
        </ThemedText>
      )}
      <View style={styles.top}>
        {drawing && (
          <View style={[styles.banner, { backgroundColor: theme.background }]}>
            <ThemedText type="small" style={styles.hint}>
              {drawing === 'direction'
                ? 'Zieh einen Strich in Richtung der Reihen.'
                : activeLine
                  ? 'Reihe oder weiße Enden ziehen.'
                  : 'Jeder Strich wird eine Reihe. Antippen zum Ändern.'}
            </ThemedText>
            {activeLine && activeRow !== null && (
              <Button
                kind="danger"
                label="Löschen"
                hint="Gewählte Reihe löschen"
                onPress={() => {
                  setActiveRow(null);
                  props.onDeleteRow(activeRow);
                }}
              />
            )}
            <Button kind="primary" label="Fertig" onPress={props.onStopDrawing} />
          </View>
        )}
      </View>
      <View style={styles.zoom}>
        {props.onUndo && <Button label="↶" hint="Letzte Änderung zurücknehmen" onPress={props.onUndo} />}
        {origin && (
          <Button
            label="Luftbild"
            selected={showPhoto}
            onPress={() => setShowPhoto(!showPhoto)}
          />
        )}
        <Button label="+" hint="Vergrößern" onPress={() => zoomBy(1.4)} />
        <Button label="−" hint="Verkleinern" onPress={() => zoomBy(1 / 1.4)} />
        <Button label="⤢" hint="Ganzes Grundstück zeigen" onPress={() => setManualView(null)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  untouchable: { pointerEvents: 'none' },
  // Bild und Zeichnung liegen übereinander, beide aus dem Fluss genommen.
  photo: { position: 'absolute', left: 0, top: 0 },
  top: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: 8,
    gap: 8,
    alignItems: 'flex-start',
    pointerEvents: 'box-none',
  },
  banner: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 12,
  },
  hint: { flex: 1 },
  source: {
    position: 'absolute',
    left: 8,
    bottom: 60,
    paddingHorizontal: 6,
    borderRadius: 6,
    color: '#FFFFFF',
    backgroundColor: '#00000099',
    pointerEvents: 'none',
  },
  zoom: { position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', gap: 8 },
});
