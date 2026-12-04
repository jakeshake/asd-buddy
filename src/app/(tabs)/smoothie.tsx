import { PLAY } from '../../edition';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  Empty,
  Field,
  H2,
  Half,
  Label,
  NumberField,
  P,
  Pill,
  Progress,
  Row,
  Screen,
  Segmented,
} from '../../components/ui';
import { Alert } from '../../lib/alert';
import { hasNutrients } from '../../data/ingredients';
import { presetFallback, SMOOTHIE_PRESETS, SmoothiePreset } from '../../data/presets';
import { lifeStageFor, NUTRIENTS, STAGE_LABEL } from '../../data/nutrients';
import { NutrientList } from '../../components/NutrientList';
import { lbToKg } from '../../lib/regimen';
import { toISODate, uid } from '../../lib/dates';
import { breakdown, fmtAmount, nutrientRows } from '../../lib/nutrition';
import { useStore } from '../../store';
import { colors, space } from '../../theme';
import { Ingredient, RecipeItem } from '../../types';

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');

export default function Smoothie() {
  const s = useStore();
  const byId = useMemo(() => Object.fromEntries(s.ingredients.map((i) => [i.id, i])), [s.ingredients]);
  const [items, setItems] = useState<RecipeItem[]>([]);
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [name, setName] = useState('Morning smoothie');
  const [picking, setPicking] = useState(false);
  const [filter, setFilter] = useState('');
  const [kind, setKind] = useState<'food' | 'supplement'>('food');
  const [showAll, setShowAll] = useState(false);

  const stage = lifeStageFor(s.profile.birthDate, s.profile.sex);
  const weightKg = s.profile.weightLb ? lbToKg(s.profile.weightLb) : undefined;
  const bd = breakdown(
    items.map((i) => ({ ...i, source: '' })),
    byId,
  );
  const recipeTotals = bd.total;
  const rows = nutrientRows(recipeTotals, stage, { includeEmpty: showAll, weightKg, supplemental: bd.supplemental }).filter(
    (r) => showAll || r.amount > 0,
  );

  const add = (ing: Ingredient) => {
    if (!byId[ing.id]) s.upsert('ingredients', { ...ing, portions: ing.portions ?? [{ label: '1 serving', amount: 1 }, { label: '½ serving', amount: 0.5 }, { label: '2 servings', amount: 2 }] });
    const amount = ing.portions?.[0]?.amount ?? 1;
    setItems((cur) => (cur.some((c) => c.ingredientId === ing.id) ? cur : [...cur, { ingredientId: ing.id, amount }]));
    setPicking(false);
    setFilter('');
  };
  const applyPreset = (p: SmoothiePreset) => {
    // virtual supplements that exist as a library supplement but have no nutrient panel are created on first use
    p.items.forEach((it) => {
      if (!byId[it.ingredientId]) s.upsert('ingredients', presetFallback(it));
    });
    setItems(p.items.map((it) => ({ ingredientId: it.ingredientId, amount: it.amount })));
    setRecipeId(null);
    setName(p.name);
  };
  const setAmount = (id: string, amount: number) => setItems((cur) => cur.map((c) => (c.ingredientId === id ? { ...c, amount } : c)));

  const saveRecipe = () => {
    const id = recipeId ?? uid();
    s.upsert('recipes', { id, name: name.trim() || 'Smoothie', items });
    setRecipeId(id);
    Alert.alert('Saved', `"${name}" saved to your recipes.`);
  };

  const logIt = () => {
    s.upsert('intake', {
      id: uid(),
      ts: new Date().toISOString(),
      label: name.trim() || 'Smoothie',
      items: items.map((it) => ({
        name: byId[it.ingredientId]?.name ?? it.ingredientId,
        ingredientId: it.ingredientId,
        amount: it.amount,
        unit: byId[it.ingredientId]?.unit,
      })),
      nutrients: recipeTotals,
    });
    Alert.alert('Logged', 'Added to today. It now counts toward daily totals and the gut trigger finder.');
  };

  // Every supplement in the library can go in a smoothie. Ones without a nutrient panel are added as plain servings.
  const panelless: Ingredient[] = s.supplements
    .filter((x) => !x.ingredientId)
    .map((x) => byId[`sup-${x.id}`] ?? { id: `sup-${x.id}`, name: x.name, kind: 'supplement', unit: 'serving', perUnit: {}, source: x.serving ?? 'No nutrient panel', custom: true });
  const pool = kind === 'supplement' ? [...s.ingredients.filter((i) => i.kind === 'supplement' && hasNutrients(i)), ...panelless] : s.ingredients;
  const seen = new Set<string>();
  const candidates = pool
    .filter((i) => (kind === 'supplement' || (i.kind === kind && hasNutrients(i))) && norm(i.name).includes(norm(filter)))
    .filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Screen>
      {s.recipes.length > 0 && (
        <>
          <Label>Saved recipes</Label>
          <Row wrap gap={2}>
            {s.recipes.map((r) => (
              <Chip
                key={r.id}
                label={r.name}
                selected={recipeId === r.id}
                onPress={() => {
                  setRecipeId(r.id);
                  setName(r.name);
                  setItems(r.items);
                }}
              />
            ))}
            <Chip
              label="+ New"
              onPress={() => {
                setRecipeId(null);
                setName('Smoothie');
                setItems([]);
              }}
            />
          </Row>
        </>
      )}

      {!PLAY && <Label>Start from a template</Label>}
      <Row wrap gap={2}>
        {(PLAY ? [] : SMOOTHIE_PRESETS).map((p) => (
          <Chip key={p.id} label={p.name} onPress={() => applyPreset(p)} />
        ))}
      </Row>
      {!PLAY && SMOOTHIE_PRESETS.some((p) => name === p.name) && (
        <P sub small>
          {SMOOTHIE_PRESETS.find((p) => p.name === name)?.description} Amounts are for about a 40 lb child — change any line, remove what you do not use, then save it as your
          own recipe.
        </P>
      )}

      <Card>
        <Field label="Name" value={name} onChangeText={setName} />
        {items.length === 0 && <Empty text="Add foods and supplements — tap + Add ingredient, then switch between Foods and Supplements." />}
        {items.map((it) => {
          const ing = byId[it.ingredientId];
          if (!ing) return null;
          return (
            <View key={it.ingredientId} style={{ gap: space(1.5), paddingVertical: space(2), borderTopWidth: 1, borderColor: colors.line }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '600', color: colors.ink, flex: 1 }}>{ing.name}</Text>
                <Pressable onPress={() => setItems(items.filter((x) => x.ingredientId !== it.ingredientId))} hitSlop={10}>
                  <Text style={{ color: colors.danger }}>Remove</Text>
                </Pressable>
              </Row>
              <Row wrap gap={2}>
                {ing.portions?.map((p) => (
                  <Chip key={p.label} label={p.label} selected={p.amount === it.amount} onPress={() => setAmount(ing.id, p.amount)} />
                ))}
              </Row>
              <Row gap={2}>
                <Half>
                  <NumberField label={`Amount (${ing.unit})`} value={it.amount} onChange={(v) => setAmount(ing.id, v ?? 0)} />
                </Half>
                <Half>
                  <P sub small>
                    {Math.round((ing.perUnit.kcal ?? 0) * it.amount)} kcal · {fmtAmount((ing.perUnit.protein ?? 0) * it.amount)} g protein
                  </P>
                </Half>
              </Row>
            </View>
          );
        })}
        {!picking ? (
          <Button kind="secondary" title="+ Add ingredient" onPress={() => setPicking(true)} />
        ) : (
          <View style={{ gap: space(2) }}>
            <Segmented
              value={kind}
              onChange={setKind}
              options={[
                { value: 'food', label: 'Foods' },
                { value: 'supplement', label: 'Supplements' },
              ]}
            />
            <Field placeholder="Search…" value={filter} onChangeText={setFilter} autoFocus />
            {candidates.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => add(c)}
                onLongPress={() => router.push({ pathname: '/ingredient', params: { id: c.id } })}
                style={{ paddingVertical: space(2.5), borderBottomWidth: 1, borderColor: colors.line }}
              >
                <Text style={{ color: colors.ink }}>{c.name}</Text>
                <Text style={{ color: colors.faint, fontSize: 12 }}>
                  {hasNutrients(c) && Object.keys(c.perUnit).length ? `per ${c.unit === 'g' ? '100 g' : c.unit} · ${c.source}` : 'no nutrient panel — counted as servings'}
                </Text>
              </Pressable>
            ))}
            <Row gap={2}>
              <Button small kind="ghost" title="Cancel" onPress={() => setPicking(false)} />
              <Button small kind="ghost" title="Create custom ingredient" onPress={() => router.push('/ingredient')} />
            </Row>
          </View>
        )}
        <Row gap={2}>
          <Button title="Log it" onPress={logIt} disabled={!items.length} style={{ flex: 1 }} />
          <Button kind="secondary" title={recipeId ? 'Update recipe' : 'Save recipe'} onPress={saveRecipe} disabled={!items.length} />
        </Row>
      </Card>

      <Card>
        <H2 right={<Button small kind="ghost" title="Daily totals →" onPress={() => router.push('/totals')} />}>This smoothie</H2>
        <P sub small>
          Compared with daily needs for {STAGE_LABEL[stage]}. Tap a nutrient for details. Daily totals adds up everything given in a day.
        </P>
        {rows.length === 0 ? <Empty text="Nothing to total yet." /> : <NutrientList rows={rows} contributions={bd.contributions} />}
        <Button
          small
          kind="ghost"
          title={showAll ? 'Hide empty nutrients' : `Show all ${NUTRIENTS.length} nutrients`}
          onPress={() => setShowAll(!showAll)}
        />
      </Card>
    </Screen>
  );
}
