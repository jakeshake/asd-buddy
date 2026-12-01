import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, DateTimeField, Field, Label, P, Row, Screen, Segmented } from '../../components/ui';
import { uid } from '../../lib/dates';
import { useStore } from '../../store';
import { colors, scoreColor, space } from '../../theme';
import { Ingredient, IntakeEntry } from '../../types';

const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Drink'];
const PORTIONS = [0.25, 0.5, 1, 1.5, 2, 3];
const PORTION_LABEL: Record<number, string> = { 0.25: '¼×', 0.5: '½×', 1: '1×', 1.5: '1½×', 2: '2×', 3: '3×' };
const SCORE_OPTIONS = [
  { value: 0, label: 'Gentle' },
  { value: 2, label: 'Low' },
  { value: 5, label: 'Medium' },
  { value: 8, label: 'High' },
];

type Line = IntakeEntry['items'][number];

export default function FoodForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const s = useStore();
  const existing = s.intake.find((x) => x.id === id);

  const [ts, setTs] = useState(existing ? new Date(existing.ts) : new Date());
  const [label, setLabel] = useState(existing?.label ?? 'Snack');
  const [lines, setLines] = useState<Line[]>(existing?.items ?? []);
  const [q, setQ] = useState('');
  const [newScore, setNewScore] = useState(2);
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const foods = useMemo(() => s.ingredients.filter((i) => i.gi || i.kind === 'food'), [s.ingredients]);
  const recentIds = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of s.intake)
      for (const i of e.items) if (i.ingredientId) counts.set(i.ingredientId, (counts.get(i.ingredientId) ?? 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k)
      .slice(0, 10);
  }, [s.intake]);

  const byId = Object.fromEntries(s.ingredients.map((i) => [i.id, i]));
  const nq = q.toLowerCase().replace(/[^a-z0-9]/g, '');
  const matches = nq
    ? foods
        .filter((f) =>
          f.name
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '')
            .includes(nq),
        )
        .slice(0, 12)
    : [];
  const ORDER = [
    'My foods',
    'Fruit',
    'Grains',
    'Protein',
    'Vegetables',
    'Dairy',
    'Snacks',
    'Spreads',
    'Smoothie ingredients',
    'Supplements',
  ];
  const categories = [...new Set(foods.map((f) => f.category ?? (f.kind === 'supplement' ? 'Supplements' : 'Smoothie ingredients')))].sort(
    (a, b) => ((ORDER.indexOf(a) + 99) % 99) - ((ORDER.indexOf(b) + 99) % 99),
  );
  const [cat, setCat] = useState<string>(categories.includes('Fruit') ? 'Fruit' : categories[0]);

  const add = (ing: Ingredient) => {
    if (lines.some((l) => l.ingredientId === ing.id)) return;
    setLines([...lines, { name: ing.name, ingredientId: ing.id, portion: 1 }]);
    setQ('');
  };
  const createCustom = () => {
    const name = q.trim();
    if (!name) return;
    const ing: Ingredient = {
      id: `custom-${uid()}`,
      name,
      kind: 'food',
      unit: 'serving',
      perUnit: {},
      portions: [{ label: '1 serving', amount: 1 }],
      gi: { points: newScore, onsetH: 4, endH: 24 },
      category: 'My foods',
      custom: true,
    };
    s.upsert('ingredients', ing);
    add(ing);
  };
  const setPortion = (i: number, portion: number) => setLines(lines.map((l, j) => (j === i ? { ...l, portion } : l)));

  const totalPoints = lines.reduce((a, l) => a + (l.ingredientId ? (byId[l.ingredientId]?.gi?.points ?? 0) * (l.portion ?? 1) : 0), 0);

  return (
    <Screen>
      <DateTimeField label="When" value={ts} onChange={setTs} />
      <Segmented value={label} onChange={setLabel} options={MEALS.map((m) => ({ value: m, label: m }))} />

      {lines.length > 0 && (
        <Card>
          {lines.map((l, i) => {
            const ing = l.ingredientId ? byId[l.ingredientId] : undefined;
            const pts = (ing?.gi?.points ?? 0) * (l.portion ?? 1);
            return (
              <View
                key={`${l.name}-${i}`}
                style={{
                  gap: space(1.5),
                  paddingVertical: space(1.5),
                  borderBottomWidth: i < lines.length - 1 ? 1 : 0,
                  borderColor: colors.line,
                }}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '600', color: colors.ink, flex: 1 }}>{l.name}</Text>
                  <Text style={{ color: scoreColor(pts), fontWeight: '700' }}>{pts ? `${+pts.toFixed(1)} pts` : ''}</Text>
                  <Pressable hitSlop={10} onPress={() => setLines(lines.filter((_, j) => j !== i))}>
                    <Text style={{ color: colors.faint, marginLeft: 10, fontSize: 18 }}>✕</Text>
                  </Pressable>
                </Row>
                {ing?.portions?.[0] && (
                  <P sub small>
                    1× = {ing.portions[0].label}
                  </P>
                )}
                {ing && (
                  <Row wrap gap={1.5}>
                    {PORTIONS.map((p) => (
                      <Chip
                        key={p}
                        label={PORTION_LABEL[p] ?? `${p}×`}
                        selected={(l.portion ?? 1) === p}
                        onPress={() => setPortion(i, p)}
                      />
                    ))}
                  </Row>
                )}
              </View>
            );
          })}
          <P sub small>
            Gut load for this entry: {+totalPoints.toFixed(1)} pts
          </P>
        </Card>
      )}

      <Field placeholder="Search foods or type a new one…" value={q} onChangeText={setQ} />
      {q.trim() ? (
        <View style={{ gap: space(1) }}>
          {matches.map((f) => (
            <FoodRow key={f.id} f={f} onPress={() => add(f)} />
          ))}
          {!matches.some((m) => m.name.toLowerCase() === q.trim().toLowerCase()) && (
            <Card>
              <Text style={{ color: colors.ink, fontWeight: '600' }}>Add "{q.trim()}" as a new food</Text>
              <Label>How hard is it on the gut, as far as you know?</Label>
              <Segmented value={newScore} onChange={setNewScore} options={SCORE_OPTIONS} color={colors.gut} />
              <Button small title="Add" onPress={createCustom} />
            </Card>
          )}
        </View>
      ) : (
        <>
          {recentIds.length > 0 && (
            <>
              <Label>Frequent</Label>
              <Row wrap gap={2}>
                {recentIds
                  .filter((rid) => byId[rid])
                  .map((rid) => (
                    <Chip
                      key={rid}
                      label={byId[rid].name}
                      selected={lines.some((l) => l.ingredientId === rid)}
                      onPress={() => add(byId[rid])}
                    />
                  ))}
              </Row>
            </>
          )}
          <P sub small>
            Colored dot = gut score (green gentle → red high). Long-press a food to change its score.
          </P>
          <Row wrap gap={2}>
            {categories.map((c) => (
              <Chip key={c} label={c} selected={cat === c} onPress={() => setCat(c)} color={colors.ink} />
            ))}
          </Row>
          <View style={{ gap: space(1) }}>
            {foods
              .filter((f) => (f.category ?? (f.kind === 'supplement' ? 'Supplements' : 'Smoothie ingredients')) === cat)
              .map((f) => (
                <FoodRow key={f.id} f={f} onPress={() => add(f)} />
              ))}
          </View>
        </>
      )}

      <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
      <Button
        title={existing ? 'Save changes' : 'Save'}
        disabled={!lines.length}
        onPress={() => {
          s.upsert('intake', {
            id: existing?.id ?? uid(),
            ts: ts.toISOString(),
            label,
            items: lines,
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
            s.remove('intake', existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}

function FoodRow({ f, onPress }: { f: Ingredient; onPress: () => void }) {
  const pts = f.gi?.points;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={() => router.push({ pathname: '/ingredient', params: { id: f.id } })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space(3),
        padding: space(3),
        borderRadius: 12,
        backgroundColor: pressed ? colors.primarySoft : colors.card,
        borderWidth: 1,
        borderColor: colors.line,
      })}
    >
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: pts === undefined ? colors.line : scoreColor(pts) }} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.ink }}>{f.name}</Text>
        <Text style={{ color: colors.faint, fontSize: 12 }}>
          {f.portions?.[0]?.label ?? ''}
          {pts !== undefined ? ` · ${pts} pts${f.gi?.estimate ? ' (est.)' : ''}` : ''}
        </Text>
      </View>
      <Text style={{ color: colors.primary, fontSize: 20 }}>+</Text>
    </Pressable>
  );
}
