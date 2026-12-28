/** Lokaler Speicher: Änderungen gelten sofort und überleben Neustarts; sync.ts gleicht sie ab. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { useSyncExternalStore } from 'react';

import { mergeRemote, plantingsOf } from './garden';
import type { Draft, GardenRecord, Records } from './types';

const STORAGE_KEY = 'garten.v1';

export interface State {
  loaded: boolean;
  records: Records;
  /** Höchster bekannter Server-Zeitstempel. */
  cursor: string | null;
  /** Frühere Stände je Änderung auf diesem Gerät, für das Zurücknehmen bis zum Schließen der App. */
  history: GardenRecord[][];
}

const HISTORY = 50;
let state: State = { loaded: false, records: {}, cursor: null, history: [] };
let lastWrite = 0;
let loading: Promise<void> | null = null;
let saving: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();
const changeListeners = new Set<() => void>();

const listen = (set: Set<() => void>) => (listener: () => void) => {
  set.add(listener);
  return () => {
    set.delete(listener);
  };
};
const subscribe = listen(listeners);
/** Meldet nur Änderungen, die auf diesem Gerät gemacht wurden. */
export const onLocalChange = listen(changeListeners);

function update(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
  const { records, cursor } = next;
  saving = saving
    .then(() => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ records, cursor })))
    .catch((error) => console.warn('Speichern fehlgeschlagen', error));
}

export const getState = () => state;
export const useGarden = () => useSyncExternalStore(subscribe, getState, getState);

export function load(): Promise<void> {
  loading ??= AsyncStorage.getItem(STORAGE_KEY).then((text) => {
    const saved = text ? JSON.parse(text) : {};
    state = { ...state, loaded: true, records: saved.records ?? {}, cursor: saved.cursor ?? null };
    listeners.forEach((listener) => listener());
  });
  return loading;
}

/** Schnelle Folgen am selben Datensatz, etwa beim Tippen, zählen als eine Änderung. */
function remember(changes: GardenRecord[]): GardenRecord[][] {
  const { history, records } = state;
  const last = history[history.length - 1];
  const quick = Date.now() - lastWrite < 1000;
  lastWrite = Date.now();
  if (quick && last?.length === 1 && changes.length === 1 && last[0].id === changes[0].id) {
    return history;
  }
  // Neues hatte vorher keinen Stand; zurückgenommen heißt dann gelöscht.
  const before = changes.map((x) => records[x.id] ?? { ...x, deleted: true });
  return [...history.slice(1 - HISTORY), before];
}

function write(changes: GardenRecord[], history = remember(changes)) {
  if (changes.length === 0) return;
  const records = { ...state.records };
  for (const change of changes) records[change.id] = change;
  update({ ...state, records, history });
  changeListeners.forEach((listener) => listener());
}

const stamp = (id: string) => Math.max(Date.now(), (state.records[id]?.changedAt ?? 0) + 1);

/** Speichert und löscht in einem Schritt, der sich auch als einer zurücknehmen lässt. */
export function change(drafts: Draft[], removed: string[] = []) {
  const changes: GardenRecord[] = [
    ...drafts.map((d) => ({ ...d, deleted: false, changedAt: stamp(d.id), dirty: true })),
    ...removed.flatMap((id) => {
      const record = state.records[id];
      return record ? [{ ...record, deleted: true, changedAt: stamp(id), dirty: true }] : [];
    }),
  ];
  if (changes.length) write(changes);
}

export const put = (...drafts: Draft[]) => change(drafts);
export const remove = (...ids: string[]) => change([], ids);

export function undo() {
  const last = state.history[state.history.length - 1];
  if (!last) return;
  lastWrite = 0;
  write(
    last.map((x) => ({ ...x, changedAt: stamp(x.id), dirty: true })),
    state.history.slice(0, -1),
  );
}

export function removeItem(id: string) {
  remove(id, ...plantingsOf(state.records, id).map((planting) => planting.id));
}

export const newId = () => randomUUID();

export function applyRemote(rows: GardenRecord[], cursor: string | null) {
  const records = mergeRemote(state.records, rows);
  if (records === state.records && cursor === state.cursor) return;
  // Was ein anderes Gerät inzwischen geändert hat, darf das Zurücknehmen nicht überschreiben.
  const history = state.history.filter((step) =>
    step.every(({ id }) => records[id] === state.records[id]),
  );
  update({ ...state, records, cursor, history });
}

/** Nur Stände abhaken, die seit dem Senden unverändert sind. */
export function markSynced(sent: GardenRecord[]) {
  const records = { ...state.records };
  for (const { id, changedAt } of sent) {
    if (records[id]?.changedAt === changedAt) records[id] = { ...records[id], dirty: false };
  }
  update({ ...state, records });
}
