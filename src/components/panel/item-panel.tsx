import { Button, Field, NumberField, Row, Section } from '@/components/controls';
import { BedPlants } from '@/components/panel/bed-plants';
import { ITEM_KINDS } from '@/constants/item-kinds';
import { isBed } from '@/lib/garden';
import type { Item, Records, WithId } from '@/lib/types';

interface Props {
  item: WithId<Item>;
  records: Records;
  onChange: (item: WithId<Item>) => void;
  onClose: () => void;
  onDelete: () => void;
}

export function ItemPanel({ item, records, onChange, onClose, onDelete }: Props) {
  const label = ITEM_KINDS[item.type].label;
  const turn = (degrees: number) =>
    onChange({ ...item, rotation: (item.rotation + degrees + 360) % 360 });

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
      {isBed(item.type) && item.year !== null && (
        <BedPlants bedId={item.id} year={item.year} records={records} />
      )}
      <Section title="Größe und Lage">
        <Row>
          <NumberField label="Breite (m)" value={item.w} onChange={(w) => onChange({ ...item, w })} />
          <NumberField label="Länge (m)" value={item.h} onChange={(h) => onChange({ ...item, h })} />
        </Row>
        <Row>
          <Button label="↺ 15°" hint="Nach links drehen" onPress={() => turn(-15)} />
          <Button label="↻ 15°" hint="Nach rechts drehen" onPress={() => turn(15)} />
          <Button label="↻ 90°" hint="Um 90 Grad drehen" onPress={() => turn(90)} />
        </Row>
      </Section>
      <Button kind="danger" label={`${label} löschen`} onPress={onDelete} />
    </>
  );
}
