import { Linking } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { PLANT_SOURCE } from '@/lib/plants';

export function Sources() {
  return (
    <ThemedText
      type="small"
      themeColor="textSecondary"
      accessibilityRole="link"
      onPress={() => Linking.openURL(PLANT_SOURCE.url)}>
      Pflanzendaten: {PLANT_SOURCE.name}, mit freundlicher Genehmigung
    </ThemedText>
  );
}
