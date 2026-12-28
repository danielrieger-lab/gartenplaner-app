import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { loadCatalog } from '@/lib/catalog';
import { load } from '@/lib/store';
import { useSync } from '@/lib/sync';

export default function RootLayout() {
  useSync();
  useEffect(() => {
    load();
    loadCatalog();
  }, []);

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
