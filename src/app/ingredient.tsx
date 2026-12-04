import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Field, Half, Label, NumberField, P, Row, Screen, Segmented } from '../components/ui';
import { NUTRIENT_BY_ID } from '../data/nutrients';
import { uid } from '../lib/dates';
import { useStore } from '../store';
import { NutrientMap } from '../types';

const EDITABLE = [
  'kcal',
  'protein',
  'fat',
  'carbs',
  'fiber',
  'sugar',
  'vitA',
  'vitC',
  'vitD',
  'vitK',
  'folate',
  'b12',
  'calcium',
  'iron',
  'magnesium',
  'zinc',
  'potassium',
  'sodium',
  'epa',
  'dha',
];

export default function IngredientForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.ingredients.find((i) => i.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);

  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<'food' | 'supplement'>(existing?.kind ?? 'food');
  const [unit, setUnit] = useState(existing?.kind === 'supplement' ? existing.unit : 'scoop');
  // foods measured in grams are entered per 100 g; everything else per unit
  const foodUnit = existing?.kind === 'food' ? existing.unit : 'g';
  const scale = kind === 'food' && foodUnit === 'g' ? 100 : 1;
  const [points, setPoints] = useState<number | undefined>(existing?.gi?.points);
  const [onsetH, setOnset] = useState<number | undefined>(existing?.gi?.onsetH ?? 4);
  const [endH, setEnd] = useState<number | undefined>(existing?.gi?.endH ?? 24);
  const [values, setValues] = useState<NutrientMap>(() =>
    Object.fromEntries(Object.entries(existing?.perUnit ?? {}).map(([k, v]) => [k, (v ?? 0) * (existing?.kind === 'food' ? 100 : 1)])),
  );
  const [fiberG, setFiber] = useState<number | undefined>(existing?.fiberG);
  const [fluidOz, setFluid] = useState<number | undefined>(existing?.fluidOz);
  const [binding, setBinding] = useState(!!existing?.binding);
  const [portion, setPortion] = useState<number | undefined>(existing?.portions?.[0]?.amount);

  const save = () => {
    const perUnit = Object.fromEntries(
      Object.entries(values)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, (v as number) / scale]),
    );
    upsert('ingredients', {
      id: existing?.id ?? `custom-${uid()}`,
      name: name.trim(),
      kind,
      unit: kind === 'food' ? foodUnit : unit.trim() || 'serving',
      perUnit,
      portions:
        existing?.portions && existing.portions[0]?.amount === portion
          ? existing.portions
          : portion
            ? [
                {
                  label: kind === 'food' && foodUnit === 'g' ? `${portion} g` : `${portion} ${kind === 'food' ? foodUnit : unit}`,
                  amount: portion,
                },
              ]
            : undefined,
      gi: points !== undefined ? { points, onsetH: onsetH ?? 4, endH: Math.max(endH ?? 24, (onsetH ?? 4) + 1) } : undefined,
      category: existing?.category ?? (kind === 'food' ? 'My foods' : undefined),
      source: existing?.source ?? 'Custom',
      fiberG,
      fluidOz,
      binding: binding || undefined,
      custom: existing ? existing.custom : true,
      edited: existing && !existing.custom ? true : undefined,
    });
    router.back();
  };

  return (
    <Screen>
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Coconut yogurt (brand)" />
      <Segmented
        value={kind}
        onChange={setKind}
        options={[
          { value: 'food', label: 'Food' },
          { value: 'supplement', label: 'Supplement' },
        ]}
      />
      {kind === 'supplement' && <Field label="Unit" value={unit} onChangeText={setUnit} placeholder="scoop, drop, softgel, capsule…" />}
      <NumberField
        label={kind === 'food' ? `Usual portion (${foodUnit})` : `Usual amount (${unit})`}
        value={portion}
        onChange={setPortion}
      />
      <Label>Gut load</Label>
      <P sub small>
        Points for one usual portion: 0 = gentle, 2–3 low, 4–6 moderate, 7+ high. The window is when it tends to show up in stools (sugars
        and polyols: ~2–10 h; fibre and fermentable carbs: ~6–24 h).
        {existing?.gi?.estimate ? ' The current value is a built-in estimate — adjust it to what you see.' : ''}
      </P>
      <Row gap={3}>
        <Half>
          <NumberField label="Points" value={points} onChange={setPoints} />
        </Half>
        <Half>
          <NumberField label="Window opens (h)" value={onsetH} onChange={setOnset} />
        </Half>
        <Half>
          <NumberField label="Window closes (h)" value={endH} onChange={setEnd} />
        </Half>
      </Row>
      <Label>Constipation and fluids (per usual portion)</Label>
      <Row gap={3}>
        <Half>
          <NumberField label="Fiber (g)" value={fiberG} onChange={setFiber} />
        </Half>
        <Half>
          <NumberField label="Drink (fl oz)" value={fluidOz} onChange={setFluid} />
        </Half>
      </Row>
      <Segmented
        value={binding ? 'yes' : 'no'}
        onChange={(v) => setBinding(v === 'yes')}
        options={[
          { value: 'no', label: 'Not binding' },
          { value: 'yes', label: 'Low-fiber / binding' },
        ]}
      />
      <Label>
        {scale === 100 ? 'Nutrients per 100 g (from the label or USDA)' : `Nutrients per 1 ${kind === 'food' ? foodUnit : unit || 'unit'}`}
      </Label>
      <P sub small>
        Leave blank what you don't know.
      </P>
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
      {existing && !existing.custom && (
        <P sub small>
          Built-in ingredient: your edits are kept unless you reset the library.
        </P>
      )}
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
