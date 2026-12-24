import { Linking } from 'react-native';

import { Section } from '@/components/controls';
import { ThemedText } from '@/components/themed-text';
import { COMPANION_SOURCES } from '@/lib/companions';
import { PLANT_SOURCES } from '@/lib/plants';

const list = [...COMPANION_SOURCES, ...PLANT_SOURCES];
const sources = list.filter((s, i) => list.findIndex((other) => other.url === s.url) === i);

export function Sources() {
  return (
    <Section title="Quellen">
      <ThemedText type="small">
        „ca.“ kennzeichnet übliche Erfahrungswerte, die in den Quellen nicht belegt sind. Bei „Quellen
        uneinig“ nennt eine Quelle das Paar gut, eine andere schlecht. „Reihen“ ist der Abstand zwischen den Reihen, „Pflanzen“ der in der Reihe.
      </ThemedText>
      {sources.map(({ name, url }) => (
        <ThemedText
          key={url}
          type="small"
          themeColor="textSecondary"
          accessibilityRole="link"
          onPress={() => Linking.openURL(url)}>
          {name}
        </ThemedText>
      ))}
    </Section>
  );
}
