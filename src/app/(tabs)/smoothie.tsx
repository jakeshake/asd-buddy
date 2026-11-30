import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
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
import { hasNutrients } from '../../data/ingredients';
import { ageGroupFor, NUTRIENTS } from '../../data/nutrients';
import { toISODate, uid } from '../../lib/dates';
import { addMaps, fmtAmount, Level, nutrientRows, totalsFor } from '../../lib/nutrition';
import { useStore } from '../../store';
import { colors, space } from '../../theme';
import { Ingredient, RecipeItem } from '../../types';

const LEVEL_STYLE: Record<Level, { color: string; bg: string; text: string }> = {
  none: { color: colors.faint, bg: colors.line, text: '—' },
  low: { color: colors.warn, bg: colors.warnSoft, text: 'Low' },
  ok: { color: colors.primary, bg: colors.primarySoft, text: 'OK' },
  high: { color: '#4C8BBF', bg: '#E1EDF7', text: 'High' },
  aboveUL: { color: colors.danger, bg: colors.dangerSoft, text: 'Above UL' },
};

export default function Smoothie() {
  const s = useStore();
  const byId = useMemo(() => Object.fromEntries(s.ingredients.map((i) => [i.id, i])), [s.ingredients]);
  const [items, setItems] = useState<RecipeItem[]>([]);
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [name, setName] = useState('Morning smoothie');
  const [picking, setPicking] = useState(false);
  const [filter, setFilter] = useState('');
  const [kind, setKind] = useState<'food' | 'supplement'>('food');
  const [scope, setScope] = useState<'recipe' | 'day'>('recipe');
  const [showAll, setShowAll] = useState(false);

  const age = ageGroupFor(s.profile.birthDate);
  const recipeTotals = totalsFor(items, byId);
  const today = toISODate();
  const loggedToday = addMaps(...s.intake.filter((i) => toISODate(new Date(i.ts)) === today).map((i) => i.nutrients));
  const totals = scope === 'recipe' ? recipeTotals : addMaps(loggedToday, recipeTotals);
  const rows = nutrientRows(totals, age, showAll).filter((r) => showAll || r.amount > 0);

  const add = (ing: Ingredient) => {
    const amount = ing.portions?.[0]?.amount ?? 1;
    setItems((cur) => (cur.some((c) => c.ingredientId === ing.id) ? cur : [...cur, { ingredientId: ing.id, amount }]));
    setPicking(false);
    setFilter('');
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

  const candidates = s.ingredients
    .filter((i) => i.kind === kind && hasNutrients(i) && i.name.toLowerCase().includes(filter.toLowerCase()))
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

      <Card>
        <Field label="Name" value={name} onChangeText={setName} />
        {items.length === 0 && <Empty text="Add fruit, greens, seeds and supplement powders." />}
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
                  per {c.unit === 'g' ? '100 g' : c.unit} · {c.source}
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
        <H2>Nutrients</H2>
        <Segmented
          value={scope}
          onChange={setScope}
          options={[
            { value: 'recipe', label: 'This smoothie' },
            { value: 'day', label: 'Today incl. logged' },
          ]}
        />
        <P sub small>
          % of daily need for ages {age} (set birth date in More → Child profile). "Above UL" means above the tolerable upper intake level
          for that age — therapeutic protocols sometimes go over on purpose, so check with your clinician.
        </P>
        {rows.length === 0 && <Empty text="Nothing to total yet." />}
        {(['Macros', 'Vitamins', 'Minerals', 'Fats & lipids', 'Other'] as const).map((g) => {
          const gr = rows.filter((r) => r.group === g);
          if (!gr.length) return null;
          return (
            <View key={g} style={{ gap: space(2) }}>
              <Label>{g}</Label>
              {gr.map((r) => {
                const st = LEVEL_STYLE[r.level];
                return (
                  <View key={r.id} style={{ gap: 3 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text style={{ color: colors.ink, flex: 1 }}>{r.name}</Text>
                      <Text style={{ color: colors.sub, fontSize: 13 }}>
                        {fmtAmount(r.amount)} {r.unit}
                        {r.pctRda !== undefined ? ` · ${Math.round(r.pctRda)}%` : ''}
                      </Text>
                      {r.rda !== undefined || r.ul !== undefined ? (
                        <View style={{ marginLeft: 6 }}>
                          <Pill text={st.text} color={st.color} bg={st.bg} />
                        </View>
                      ) : null}
                    </Row>
                    {r.rda !== undefined && <Progress pct={r.pctRda ?? 0} color={st.color} height={5} />}
                    {r.level === 'aboveUL' && r.ulNote ? (
                      <P sub small>
                        {r.ulNote}
                      </P>
                    ) : null}
                  </View>
                );
              })}
            </View>
          );
        })}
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
