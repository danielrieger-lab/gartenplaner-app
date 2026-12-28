/** Abgleich mit Supabase über die REST-Schnittstelle. Ohne Zugangsdaten bleibt die App rein lokal. */
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { catalogVersion, hasPlants, loadCatalog, saveCatalog } from './catalog';
import type { Plant } from './plants';
import { applyRemote, getState, load, markSynced, onLocalChange } from './store';
import type { GardenRecord } from './types';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const API_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const GARDEN_KEY = process.env.EXPO_PUBLIC_GARTEN_KEY;
const PAGE = 500;
const POLL_MS = 30_000;
const TIMEOUT_MS = 15_000;
/** Pflanzendaten ändern sich selten, daher nur ab und zu nachfragen. */
const PLANTS_MS = 6 * 60 * 60_000;

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline' | 'error';

let status: SyncStatus = URL && API_KEY && GARDEN_KEY ? 'syncing' : 'local';
const listeners = new Set<() => void>();

function setStatus(next: SyncStatus) {
  status = next;
  listeners.forEach((listener) => listener());
}

export const useSyncStatus = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => status,
    () => status,
  );

class ServerError extends Error {}

async function request(query: string, init: RequestInit = {}, table = 'garten_records') {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${URL}/rest/v1/${table}?${query}`, {
      ...init,
      signal: abort.signal,
      headers: {
        apikey: API_KEY ?? '',
        'x-garten-key': GARDEN_KEY ?? '',
        'Content-Type': 'application/json',
        ...init.headers,
      },
    });
    if (!response.ok) throw new ServerError(`${response.status} ${await response.text()}`);
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function push() {
  const dirty = Object.values(getState().records).filter((record) => record.dirty);
  for (let i = 0; i < dirty.length; i += PAGE) {
    const batch = dirty.slice(i, i + PAGE);
    await request('on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(
        batch.map(({ id, kind, data, deleted, changedAt }) => ({
          id,
          kind,
          data,
          deleted,
          changed_at: changedAt,
        })),
      ),
    });
    markSynced(batch);
  }
}

async function pull() {
  const since = getState().cursor;
  // Eine Minute Überlappung, falls Schreibvorgänge gleichzeitig liefen. Doppeltes ist harmlos.
  const from = since
    ? `&server_at=gte.${encodeURIComponent(new Date(Date.parse(since) - 60_000).toISOString())}`
    : '';
  const rows: GardenRecord[] = [];
  let cursor = since;
  for (let offset = 0; ; offset += PAGE) {
    const response = await request(
      `select=*&order=server_at,id&limit=${PAGE}&offset=${offset}${from}`,
    );
    const page = await response.json();
    for (const row of page) {
      rows.push({
        id: row.id,
        kind: row.kind,
        data: row.data,
        deleted: row.deleted,
        changedAt: Number(row.changed_at),
        dirty: false,
      });
      cursor = row.server_at;
    }
    if (page.length < PAGE) break;
  }
  applyRemote(rows, cursor);
}

let plantsChecked = 0;

/** Lädt die Pflanzendaten, wenn es in der Datenbank neuere gibt als auf dem Gerät. */
async function pullPlants() {
  await loadCatalog();
  if (hasPlants() && Date.now() - plantsChecked < PLANTS_MS) return;
  const get = async (query: string) => (await request(query, {}, 'garten_plants')).json();
  const [newest] = await get('select=updated_at&order=updated_at.desc&limit=1');
  if (newest && newest.updated_at !== catalogVersion()) {
    const plants: Plant[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const page = await get(`select=data&order=id&limit=${PAGE}&offset=${offset}`);
      plants.push(...page.map((row: { data: Plant }) => row.data));
      if (page.length < PAGE) break;
    }
    await saveCatalog(plants, newest.updated_at);
  }
  plantsChecked = Date.now();
}

let running = false;
let again = false;

export async function syncNow() {
  if (status === 'local') return;
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    await load();
    do {
      again = false;
      await push();
      await pull();
    } while (again);
    await pullPlants();
    setStatus('synced');
  } catch (error) {
    console.warn('Abgleich fehlgeschlagen', error);
    setStatus(error instanceof ServerError ? 'error' : 'offline');
  } finally {
    running = false;
  }
}

/** Gleicht beim Start, nach Änderungen, beim Zurückkehren in die App und alle 30 Sekunden ab. */
export function useSync() {
  useEffect(() => {
    let debounce: ReturnType<typeof setTimeout> | undefined;
    syncNow();
    const stopListening = onLocalChange(() => {
      clearTimeout(debounce);
      debounce = setTimeout(syncNow, 1500);
    });
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') syncNow();
    });
    const poll = setInterval(() => {
      if (AppState.currentState === 'active') syncNow();
    }, POLL_MS);
    return () => {
      clearTimeout(debounce);
      stopListening();
      appState.remove();
      clearInterval(poll);
    };
  }, []);
}
