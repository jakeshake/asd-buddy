import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Field, Half, Label, NumberField, P, Row, Screen, Segmented } from '../components/ui';
import { NUTRIENT_BY_ID } from '../data/nutrients';
import { uid } from '../lib/dates';
import { useStore } from '../store';
import { NutrientMap } from '../types';

const EDITABLE = ['kcal', 'protein', 'fat', 'carbs', 'fiber', 'sugar', 'vitA', 'vitC', 'vitD', 'vitK', 'folate', 'b12', 'calcium', 'iron', 'magnesium', 'zinc', 'potassium', 'sodium', 'epa', 'dha'];

export default function IngredientForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.ingredients.find((i) => i.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);

  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<'food' | 'supplement'>(existing?.kind ?? 'food');
  const [unit, setUnit] = useState(existing?.kind === 'supplement' ? existing.unit : 'scoop');
  // foods are entered per 100 g; supplements per unit
  const scale = kind === 'food' ? 100 : 1;
  const [values, setValues] = useState<NutrientMap>(() =>
    Object.fromEntries(Object.entries(existing?.perUnit ?? {}).map(([k, v]) => [k, (v ?? 0) * (existing?.kind === 'food' ? 100 : 1)])),
  );
  const [portion, setPortion] = useState<number | undefined>(existing?.portions?.[0]?.amount);

  const save = () => {
    const perUnit = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined).map(([k, v]) => [k, (v as number) / scale]));
    upsert('ingredients', {
      id: existing?.id ?? `custom-${uid()}`,
      name: name.trim(),
      kind,
      unit: kind === 'food' ? 'g' : unit.trim() || 'serving',
      perUnit,
      portions: portion ? [{ label: kind === 'food' ? `${portion} g` : `${portion} ${unit}`, amount: portion }] : undefined,
      source: 'Custom',
      custom: true,
    });
    router.back();
  };

  return (
    <Screen>
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Coconut yogurt (brand)" />
      <Segmented value={kind} onChange={setKind} options={[{ value: 'food', label: 'Food' }, { value: 'supplement', label: 'Supplement' }]} />
      {kind === 'supplement' && <Field label="Unit" value={unit} onChangeText={setUnit} placeholder="scoop, drop, softgel, capsule…" />}
      <NumberField label={kind === 'food' ? 'Usual portion (g)' : `Usual amount (${unit})`} value={portion} onChange={setPortion} />
      <Label>{kind === 'food' ? 'Nutrients per 100 g (from the label or USDA)' : `Nutrients per 1 ${unit || 'unit'}`}</Label>
      <P sub small>Leave blank what you don't know.</P>
      {Array.from({ length: Math.ceil(EDITABLE.length / 2) }, (_, i) => EDITABLE.slice(i * 2, i * 2 + 2)).map((pair) => (
        <Row key={pair.join()} gap={3}>
          {pair.map((k) => (
            <Half key={k}>
              <NumberField
                label={`${NUTRIENT_BY_ID[k].name} (${NUTRIENT_BY_ID[k].unit})`}
                value={values[k]}
                onChange={(v) => setValues({ ...values, [k]: v })}
              />
            </Half>
          ))}
        </Row>
      ))}
      <Button title="Save ingredient" onPress={save} disabled={!name.trim()} />
      {existing?.custom && (
        <Button
          kind="danger"
          title="Delete"
          onPress={() => {
            remove('ingredients', existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}
