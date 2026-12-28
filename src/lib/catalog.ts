/** Hält die Pflanzendaten aus Supabase auf dem Gerät vor, damit sie auch ohne Netz da sind. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { allPlants, setPlants, type Plant } from './plants';

const STORAGE_KEY = 'pflanzen.v1';

/** Zeitstempel der neuesten Änderung in der Datenbank; ändert er sich, wird neu geladen. */
let version = '';
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function activate(next: Plant[], nextVersion: string) {
  setPlants(next);
  version = nextVersion;
  listeners.forEach((listener) => listener());
}

export const catalogVersion = () => version;
export const hasPlants = () => allPlants().length > 0;

export const useCatalogVersion = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    catalogVersion,
    catalogVersion,
  );

export function loadCatalog(): Promise<void> {
  loading ??= AsyncStorage.getItem(STORAGE_KEY).then((text) => {
    if (!text) return;
    const saved = JSON.parse(text);
    activate(saved.plants, saved.version);
  });
  return loading;
}

export async function saveCatalog(plants: Plant[], nextVersion: string) {
  const sorted = [...plants].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  activate(sorted, nextVersion);
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ plants: sorted, version: nextVersion }),
  );
}
