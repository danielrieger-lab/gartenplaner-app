import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Text } from 'react-native-svg';

import { Button } from '@/components/controls';
import { PlanItem } from '@/components/plan/plan-item';
import { layerOf } from '@/constants/item-kinds';
import { useTheme } from '@/hooks/use-theme';
import {
  bounds,
  contains,
  distance,
  midpoint,
  resizeHandle,
  resizeTo,
  round,
} from '@/lib/geometry';
import type { Item, Point, WithId } from '@/lib/types';

type PlanItemData = WithId<Item>;

interface Props {
  points: Point[];
  items: PlanItemData[];
  plants: Record<string, string[]>;
  warnings: Set<string>;
  selectedId: string | null;
  editingPlot: boolean;
  onSelect: (id: string | null) => void;
  onChangeItem: (item: PlanItemData) => void;
  onChangePlot: (points: Point[]) => void;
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
  | { mode: 'resize'; item: PlanItemData }
  | { mode: 'corner'; points: Point[]; index: number }
);

const TOUCH = 26;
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
  const { points, items, plants, warnings, selectedId, editingPlot } = props;
  const theme = useTheme();
  const [size, setSize] = useState<Size | null>(null);
  // null = automatisch eingepasst, bis der Ausschnitt von Hand verändert wird
  const [manualView, setManualView] = useState<Viewport | null>(null);
  const [draftItem, setDraftItem] = useState<PlanItemData | null>(null);
  const [draftPoints, setDraftPoints] = useState<Point[] | null>(null);
  const drag = useRef<Drag | null>(null);

  const view = manualView ?? (size ? fit(points, size) : { scale: 20, x: 0, y: 0 });
  const toWorld = (p: Point): Point => ({
    x: (p.x - view.x) / view.scale,
    y: (p.y - view.y) / view.scale,
  });

  const shownPoints = draftPoints ?? points;
  const shownItems = items
    .map((item) => (draftItem?.id === item.id ? draftItem : item))
    .sort((a, b) => layerOf(a.type) - layerOf(b.type) || a.id.localeCompare(b.id));
  const selected = editingPlot ? undefined : shownItems.find((item) => item.id === selectedId);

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
    } else if (selected) {
      if (distance(resizeHandle(selected), p) < near) {
        return { ...base, mode: 'resize', item: selected };
      }
      if (contains(selected, p)) return { ...base, mode: 'move', item: selected };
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
      setDraftItem(resizeTo(current.item, toWorld(at)));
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
    if (current && !current.moved && !editingPlot) {
      const p = toWorld(current.start);
      const hit = [...shownItems].reverse().find((item) => contains(item, p, 8 / view.scale));
      props.onSelect(hit?.id ?? null);
    }
  };

  const zoomBy = (factor: number) => {
    if (size) setManualView(zoomAt(view, factor, { x: size.width / 2, y: size.height / 2 }));
  };

  const toPlan = (p: Point) => ({ x: p.x * view.scale, y: p.y * view.scale });
  const handle = selected && toPlan(resizeHandle(selected));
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
          {size && (
            <Svg width={size.width} height={size.height}>
              <G transform={`translate(${view.x} ${view.y})`}>
                <Polygon
                  points={shownPoints
                    .map((p) => `${p.x * view.scale},${p.y * view.scale}`)
                    .join(' ')}
                  fill={theme.plot}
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
                    plantIds={plants[item.id] ?? []}
                    warning={warnings.has(item.id)}
                    selected={item.id === selected?.id}
                  />
                ))}
                {handle && (
                  <Circle
                    cx={handle.x}
                    cy={handle.y}
                    r={9}
                    fill="#FFFFFF"
                    stroke={BLUE}
                    strokeWidth={3}
                  />
                )}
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
      <View style={styles.zoom}>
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
  zoom: { position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', gap: 8 },
});
