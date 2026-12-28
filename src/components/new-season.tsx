import { Pressable, StyleSheet } from 'react-native';

import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { SeasonMode } from '@/lib/garden';

interface Props {
  visible: boolean;
  from: number;
  year: number;
  onCreate: (mode: SeasonMode) => void;
  onClose: () => void;
}

const OPTIONS: { mode: SeasonMode; title: string; text: string }[] = [
  {
    mode: 'beds',
    title: 'Beete übernehmen, neu bepflanzen',
    text: 'Alle Beete bleiben an ihrem Platz und sind leer. Mehrjährige wie Erdbeeren bleiben stehen.',
  },
  {
    mode: 'everything',
    title: 'Beete und Bepflanzung übernehmen',
    text: 'Eine vollständige Kopie, die du dann anpasst. Bei Reihenmischkultur rücken die Reihen eine halbe Reihe weiter.',
  },
  {
    mode: 'empty',
    title: 'Beete ganz neu anlegen',
    text: 'Nur Haus, Wege, Bäume und alles andere Feste bleibt.',
  },
];

export function NewSeason({ visible, from, year, onCreate, onClose }: Props) {
  const theme = useTheme();
  return (
    <Sheet visible={visible} title={`Gartenjahr ${year} anlegen`} onClose={onClose}>
      <ThemedText type="small">
        Vorlage ist {from}. Das alte Jahr bleibt unverändert und jederzeit abrufbar.
      </ThemedText>
      {OPTIONS.map(({ mode, title, text }) => (
        <Pressable
          key={mode}
          accessibilityRole="button"
          onPress={() => onCreate(mode)}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.7 : 1 },
          ]}>
          <ThemedText type="smallBold">{title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {text}
          </ThemedText>
        </Pressable>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({ card: { borderRadius: 12, padding: 14, gap: 2 } });
