import { Button, Field, NumberField, Row, Section } from '@/components/controls';
import { BedPlants } from '@/components/panel/bed-plants';
import { FranckRows } from '@/components/panel/franck-rows';
import type { Drawing } from '@/components/plan/garden-plan';
import { ThemedText } from '@/components/themed-text';
import { ITEM_KINDS } from '@/constants/item-kinds';
import { arrange, DEFAULT_FRANCK, rowCount } from '@/lib/franck';
import {
  innerBeds,
  isBed,
  itemsOfYear,
  outerBed,
  plantingsOf,
  possibleOuter,
  rootId,
} from '@/lib/garden';
import { plantById } from '@/lib/plants';
import { put } from '@/lib/store';
import type { Item, Records, WithId } from '@/lib/types';

interface Props {
  item: WithId<Item>;
  records: Records;
  onChange: (item: WithId<Item>) => void;
  onClose: () => void;
  onDelete: () => void;
  onCopy: () => void;
  onDraw: (drawing: Drawing) => void;
  onDeleteRow: (row: number) => void;
  onAddInside: () => void;
  onSelect: (id: string) => void;
}

export function ItemPanel(props: Props) {
  const { item, records, onChange, onClose, onDelete, onCopy, onSelect } = props;
  const items = item.year === null ? [] : itemsOfYear(records, item.year);
  const outer = outerBed(items, item);
  const below = possibleOuter(items, item);
  const inner = innerBeds(items, item.id).filter((x) => x.inside === rootId(item.id));
  const label = ITEM_KINDS[item.type].label;
  const turn = (degrees: number) =>
    onChange({ ...item, rotation: (item.rotation + degrees + 360) % 360 });

  /** Vorhandene Pflanzen kommen dabei in freie Reihen der passenden Art. */
  const startFranck = () => {
    const plantings = plantingsOf(records, item.id);
    const types = plantings.map((x) => plantById(x.plantId).franck);
    const rows = arrange(types, DEFAULT_FRANCK, rowCount(item, DEFAULT_FRANCK));
    const { id: bedId, ...data } = item;
    put(
      { id: bedId, kind: 'item', data: { ...data, franck: DEFAULT_FRANCK } },
      ...plantings.map(({ id, ...data }, i) => ({
        id,
        kind: 'planting' as const,
        data: { ...data, position: rows[i] },
      })),
    );
  };

  return (
    <>
      <Row>
        <Field
          label={`Name (${label})`}
          value={item.name}
          onChange={(name) => onChange({ ...item, name })}
        />
        <Button label="✕" hint="Auswahl schließen" onPress={onClose} />
      </Row>
      {isBed(item.type) &&
        item.year !== null &&
        (item.franck ? (
          <FranckRows
            bed={item}
            franck={item.franck}
            records={records}
            onChange={(franck) => onChange({ ...item, franck })}
            onDraw={props.onDraw}
            onDeleteRow={props.onDeleteRow}
          />
        ) : (
          <>
            <BedPlants bed={item} year={item.year} records={records} />
            <Button label="Als Reihenmischkultur planen" onPress={startFranck} />
          </>
        ))}
      {isBed(item.type) && (
        <Section title="Beete in diesem Beet">
          {inner.map((bed) => (
            <Button key={bed.id} label={bed.name} onPress={() => onSelect(bed.id)} />
          ))}
          <Button label="+ Beet hier hineinlegen" onPress={props.onAddInside} />
          {outer && (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                Liegt in „{outer.name}“ und wandert mit ihm.
              </ThemedText>
              <Row>
                <Button label={`${outer.name} öffnen`} onPress={() => onSelect(outer.id)} />
                <Button label="Lösen" onPress={() => onChange({ ...item, inside: undefined })} />
              </Row>
            </>
          )}
          {below && (
            <Button
              label={`In „${below.name}“ einfügen`}
              onPress={() => onChange({ ...item, inside: rootId(below.id) })}
            />
          )}
        </Section>
      )}
      <Section title="Größe und Lage">
        <Row>
          <NumberField label="Breite (m)" value={item.w} onChange={(w) => onChange({ ...item, w })} />
          <NumberField label="Länge (m)" value={item.h} onChange={(h) => onChange({ ...item, h })} />
          <NumberField
            label="Drehung (°)"
            value={item.rotation}
            min={0}
            onChange={(rotation) => onChange({ ...item, rotation: rotation % 360 })}
          />
        </Row>
        <Row>
          <Button label="↺ 1°" hint="Ein Grad nach links drehen" onPress={() => turn(-1)} />
          <Button label="↻ 1°" hint="Ein Grad nach rechts drehen" onPress={() => turn(1)} />
          <Button label="↺ 15°" hint="Nach links drehen" onPress={() => turn(-15)} />
          <Button label="↻ 15°" hint="Nach rechts drehen" onPress={() => turn(15)} />
          <Button label="↻ 90°" hint="Um 90 Grad drehen" onPress={() => turn(90)} />
        </Row>
      </Section>
      <ThemedText type="small" themeColor="textSecondary">
        Im Plan: ziehen zum Verschieben, weiße Punkte für die Größe, blauer Punkt zum Drehen.
      </ThemedText>
      <Button label={`${label} kopieren`} onPress={onCopy} />
      <Button kind="danger" label={`${label} löschen`} onPress={onDelete} />
    </>
  );
}
