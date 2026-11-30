import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Button, Chip, DateTimeField, Field, Label, P, Row, Screen, Segmented } from '../../components/ui';
import { uid } from '../../lib/dates';
import { useStore } from '../../store';

const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Drink'];

export default function FoodForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const intake = useStore((s) => s.intake);
  const existing = intake.find((x) => x.id === id);
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);

  const [ts, setTs] = useState(existing ? new Date(existing.ts) : new Date());
  const [label, setLabel] = useState(existing?.label ?? 'Snack');
  const [items, setItems] = useState<string[]>(existing?.items.map((i) => i.name) ?? []);
  const [text, setText] = useState('');
  const [notes, setNotes] = useState(existing?.notes ?? '');

  // most-used item names for one-tap re-entry
  const recent = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of intake) for (const i of e.items) counts.set(i.name, (counts.get(i.name) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n).slice(0, 18);
  }, [intake]);

  const addText = () => {
    const parts = text.split(',').map((t) => t.trim()).filter(Boolean);
    if (parts.length) setItems([...new Set([...items, ...parts])]);
    setText('');
  };
  const toggle = (n: string) => setItems(items.includes(n) ? items.filter((x) => x !== n) : [...items, n]);

  return (
    <Screen>
      <DateTimeField label="When" value={ts} onChange={setTs} />
      <Segmented value={label} onChange={setLabel} options={MEALS.map((m) => ({ value: m, label: m }))} />
      <Field label="Add foods (comma-separated)" value={text} onChangeText={setText} onSubmitEditing={addText} returnKeyType="done" placeholder="chicken nuggets, apple sauce" />
      <Button small kind="secondary" title="Add" onPress={addText} disabled={!text.trim()} />
      {items.length > 0 && (
        <>
          <Label>In this entry (tap to remove)</Label>
          <Row wrap gap={2}>
            {items.map((n) => (
              <Chip key={n} label={n} selected onPress={() => toggle(n)} />
            ))}
          </Row>
        </>
      )}
      {recent.length > 0 && (
        <>
          <Label>Recent</Label>
          <Row wrap gap={2}>
            {recent.filter((n) => !items.includes(n)).map((n) => (
              <Chip key={n} label={n} onPress={() => toggle(n)} />
            ))}
          </Row>
        </>
      )}
      <P sub small>Use the same names each time (e.g. "gluten-free waffle") so the trigger finder can match them.</P>
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
      <Button
        title={existing ? 'Save changes' : 'Save'}
        disabled={!items.length}
        onPress={() => {
          upsert('intake', {
            id: existing?.id ?? uid(),
            ts: ts.toISOString(),
            label,
            items: items.map((name) => existing?.items.find((i) => i.name === name) ?? { name }),
            nutrients: existing?.nutrients ?? {},
            notes: notes.trim() || undefined,
          });
          router.back();
        }}
      />
      {existing && (
        <Button
          kind="danger"
          title="Delete"
          onPress={() => {
            remove('intake', existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}
