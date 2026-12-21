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
}

let state: State = { loaded: false, records: {}, cursor: null };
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
    state = { loaded: true, records: saved.records ?? {}, cursor: saved.cursor ?? null };
    listeners.forEach((listener) => listener());
  });
  return loading;
}

function write(changes: GardenRecord[]) {
  if (changes.length === 0) return;
  const records = { ...state.records };
  for (const change of changes) records[change.id] = change;
  update({ ...state, records });
  changeListeners.forEach((listener) => listener());
}

const stamp = (id: string) => Math.max(Date.now(), (state.records[id]?.changedAt ?? 0) + 1);

export function put(...drafts: Draft[]) {
  write(drafts.map((d) => ({ ...d, deleted: false, changedAt: stamp(d.id), dirty: true })));
}

export function remove(...ids: string[]) {
  write(
    ids.flatMap((id) => {
      const record = state.records[id];
      return record ? [{ ...record, deleted: true, changedAt: stamp(id), dirty: true }] : [];
    }),
  );
}

export function removeItem(id: string) {
  remove(id, ...plantingsOf(state.records, id).map((planting) => planting.id));
}

export const newId = () => randomUUID();

export function applyRemote(rows: GardenRecord[], cursor: string | null) {
  const records = mergeRemote(state.records, rows);
  if (records !== state.records || cursor !== state.cursor) update({ ...state, records, cursor });
}

/** Nur Stände abhaken, die seit dem Senden unverändert sind. */
export function markSynced(sent: GardenRecord[]) {
  const records = { ...state.records };
  for (const { id, changedAt } of sent) {
    if (records[id]?.changedAt === changedAt) records[id] = { ...records[id], dirty: false };
  }
  update({ ...state, records });
}
