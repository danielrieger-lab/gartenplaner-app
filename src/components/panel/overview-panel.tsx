import { Pressable, StyleSheet } from 'react-native';

import { Button, Row, Section } from '@/components/controls';
import { ThemedText } from '@/components/themed-text';
import { ITEM_KINDS, STRUCTURE_KINDS } from '@/constants/item-kinds';
import { useTheme } from '@/hooks/use-theme';
import { badNeighbours, isBed, outerBed, rowsSideBySide } from '@/lib/garden';
import { plantById } from '@/lib/plants';
import type { Item, ItemKind, WithId } from '@/lib/types';

interface Props {
  year: number;
  items: WithId<Item>[];
  /** Pflanzen je Beet und Reihe. */
  plants: Record<string, string[][]>;
  onAdd: (type: ItemKind) => void;
  onSelect: (id: string) => void;
  onEditPlot: () => void;
  onDeleteYear: (() => void) | null;
}

export function OverviewPanel(props: Props) {
  const { year, items, plants, onAdd, onSelect } = props;
  const theme = useTheme();
  const beds = items.filter((item) => isBed(item.type));

  return (
    <>
      <Section title={`Beete ${year}`}>
        {beds.length === 0 && (
          <ThemedText type="small">
            Noch keine Beete. Leg eins an, verschiebe es auf dem Plan und bepflanze es.
          </ThemedText>
        )}
        {beds.map((bed) => {
          const rows = plants[bed.id] ?? [];
          const ids = [...new Set(rows.flat())];
          const bad = badNeighbours(rowsSideBySide(bed, rows), !!bed.franck).length;
          const outer = outerBed(beds, bed);
          return (
            <Pressable
              key={bed.id}
              accessibilityRole="button"
              onPress={() => onSelect(bed.id)}
              style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold">{bed.name}</ThemedText>
              {outer && (
                <ThemedText type="small" themeColor="textSecondary">
                  in {outer.name}
                </ThemedText>
              )}
              <ThemedText type="small" themeColor="textSecondary">
                {ids.length ? ids.map((id) => plantById(id).name).join(', ') : 'Noch leer'}
              </ThemedText>
              {bad > 0 && (
                <ThemedText type="small" themeColor="bad">
                  {bad === 1 ? 'Ein Paar verträgt' : `${bad} Paare vertragen`} sich nicht
                </ThemedText>
              )}
            </Pressable>
          );
        })}
        <Row>
          <Button kind="primary" label="+ Beet" onPress={() => onAdd('beet')} />
          <Button kind="primary" label="+ Hochbeet" onPress={() => onAdd('hochbeet')} />
        </Row>
      </Section>
      <Section title="Grundstück">
        <Button label="Form und Maße ändern" onPress={props.onEditPlot} />
        <Row>
          {STRUCTURE_KINDS.map((kind) => (
            <Button key={kind} label={`+ ${ITEM_KINDS[kind].label}`} onPress={() => onAdd(kind)} />
          ))}
        </Row>
      </Section>
      {props.onDeleteYear && (
        <Section title="Gartenjahr">
          <Button kind="danger" label={`Jahr ${year} löschen`} onPress={props.onDeleteYear} />
        </Section>
      )}
    </>
  );
}

const styles = StyleSheet.create({ card: { borderRadius: 12, padding: 12, gap: 2 } });
