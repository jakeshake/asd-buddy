import { PLAY } from '../edition';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { NutrientList } from '../components/NutrientList';
import { Button, Card, Chip, Empty, Field, H2, Half, NumberField, P, Row, Screen, Segmented } from '../components/ui';
import { hasNutrients } from '../data/ingredients';
import { lifeStageFor, STAGE_LABEL } from '../data/nutrients';
import { toISODate } from '../lib/dates';
import { Breakdown, breakdown, Contribution, nutrientRows, NutrientRow } from '../lib/nutrition';
import { nutrientFlags, methylLoad } from '../lib/flags';
import { lbToKg } from '../lib/regimen';
import { useStore } from '../store';
import { colors, space } from '../theme';
import { NutrientMap, RecipeItem } from '../types';

type Mode = 'planned' | 'today';
type Filter = 'all' | 'overUl' | 'aboveRda' | 'below';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Fold a bare nutrient map (older log entries without ingredient amounts) into a breakdown. */
function addMap(bd: Breakdown, m: NutrientMap, source: string) {
  for (const [k, v] of Object.entries(m)) {
    if (!v) continue;
    bd.total[k] = (bd.total[k] ?? 0) + v;
    (bd.contributions[k] ??= []).push({ name: source, source: '', amount: v, supplement: false } as Contribution);
  }
}

export default function DailyTotals() {
  const s = useStore();
  const byId = useMemo(() => Object.fromEntries(s.ingredients.map((i) => [i.id, i])), [s.ingredients]);
  const [mode, setMode] = useState<Mode>('planned');
  const [filter, setFilter] = useState<Filter>('all');
  const [includeStack, setIncludeStack] = useState(true);
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState('');

  const stage = lifeStageFor(s.profile.birthDate, s.profile.sex);
  const weightKg = s.profile.weightLb ? lbToKg(s.profile.weightLb) : undefined;
  const today = toISODate();

  // ---- collect sources ----
  const stackItems = s.dailyStack.map((it) => ({ ...it, source: 'daily supplements' }));
  let bd: Breakdown;
  if (mode === 'planned') {
    const recipes = s.recipes.filter((r) => s.dailyRecipeIds.includes(r.id));
    bd = breakdown([...stackItems, ...recipes.flatMap((r) => r.items.map((it) => ({ ...it, source: r.name })))], byId);
  } else {
    const logged = s.intake.filter((e) => toISODate(new Date(e.ts)) === today);
    const items: (RecipeItem & { source: string })[] = [];
    const bare: { m: NutrientMap; label: string }[] = [];
    for (const e of logged) {
      const withAmounts = e.items.filter(
        (i) => i.ingredientId && i.amount !== undefined && byId[i.ingredientId!] && hasNutrients(byId[i.ingredientId!]),
      );
      if (withAmounts.length) withAmounts.forEach((i) => items.push({ ingredientId: i.ingredientId!, amount: i.amount!, source: e.label }));
      else if (Object.keys(e.nutrients).length) bare.push({ m: e.nutrients, label: e.label });
    }
    bd = breakdown([...items, ...(includeStack ? stackItems : [])], byId);
    bare.forEach((b) => addMap(bd, b.m, b.label));
  }

  const rows = nutrientRows(bd.total, stage, { weightKg, supplemental: bd.supplemental }).filter(
    (r) => r.amount > 0 || r.rda !== undefined,
  );
  const overUl = rows.filter((r) => r.level === 'aboveUL');
  const aboveRda = rows.filter((r) => r.level === 'high' || r.level === 'met' || r.level === 'aboveTarget');
  const below = rows.filter(
    (r) => r.level === 'low' || r.level === 'partial' || r.level === 'belowTarget' || (r.level === 'none' && r.rda !== undefined),
  );
  const shown: NutrientRow[] =
    filter === 'overUl'
      ? overUl
      : filter === 'aboveRda'
        ? rows.filter((r) => r.overRda > 0 || r.level === 'aboveTarget')
        : filter === 'below'
          ? below
          : rows;
  const empty = Object.keys(bd.total).length === 0;
  const flags = nutrientFlags(rows);
  const ml = methylLoad(bd.total);
  const showMethyl = !!s.profile.limitMethyl || ml.bypass;

  const setAmount = (id: string, amount: number) =>
    s.setDailyStack(s.dailyStack.map((x) => (x.ingredientId === id ? { ...x, amount } : x)));
  const addToStack = (id: string) => {
    if (!s.dailyStack.some((x) => x.ingredientId === id))
      s.setDailyStack([...s.dailyStack, { ingredientId: id, amount: byId[id]?.portions?.[0]?.amount ?? 1 }]);
    setPicking(false);
    setQ('');
  };
  const importRegimen = () => {
    const ids = s.regimen
      .filter((r) => r.active)
      .map((r) => s.supplements.find((x) => x.id === r.supplementId)?.ingredientId)
      .filter((id): id is string => !!id && !!byId[id] && !s.dailyStack.some((x) => x.ingredientId === id));
    s.setDailyStack([...s.dailyStack, ...ids.map((id) => ({ ingredientId: id, amount: byId[id].portions?.[0]?.amount ?? 1 }))]);
  };
  const candidates = s.ingredients
    .filter((i) => i.kind === 'supplement' && hasNutrients(i) && norm(i.name).includes(norm(q)))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Screen>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'planned', label: 'Planned day' },
          { value: 'today', label: 'Today so far' },
        ]}
      />
      <P sub small>
        {mode === 'planned'
          ? 'Your daily supplements plus the smoothies you pick below — what a normal day adds up to.'
          : 'Everything logged today (smoothies and foods with nutrient data), plus daily supplements if you turn them on.'}
      </P>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <P small sub style={{ flex: 1 }}>
            Compared with {STAGE_LABEL[stage]}
            {weightKg ? ` · ${s.profile.weightLb} lb (${weightKg.toFixed(1)} kg)` : ''}
            {!s.profile.birthDate ? ' (no birth date — assumed 4–8)' : ''}
            {stage.match(/9|14|19/) && !s.profile.sex ? ' (no sex set — male values)' : ''}
          </P>
          <Button small kind="ghost" title="Profile" onPress={() => router.push('/profile')} />
        </Row>
        <Row gap={2}>
          <Pressable style={{ flex: 1 }} onPress={() => setFilter(filter === 'overUl' ? 'all' : 'overUl')}>
            <Tile n={overUl.length} label="over upper limit" color={colors.danger} bg={colors.dangerSoft} active={filter === 'overUl'} />
          </Pressable>
          <Pressable style={{ flex: 1 }} onPress={() => setFilter(filter === 'aboveRda' ? 'all' : 'aboveRda')}>
            <Tile
              n={rows.filter((r) => r.overRda > 0 || r.level === 'aboveTarget').length}
              label="above RDA"
              color="#3F7AB0"
              bg="#E1EDF7"
              active={filter === 'aboveRda'}
            />
          </Pressable>
          <Pressable style={{ flex: 1 }} onPress={() => setFilter(filter === 'below' ? 'all' : 'below')}>
            <Tile n={below.length} label="below RDA" color={colors.warn} bg={colors.warnSoft} active={filter === 'below'} />
          </Pressable>
        </Row>
      </Card>

      {flags.length > 0 && (
        <Card>
          <H2>{PLAY ? 'Compared with reference values' : 'Watch list'}</H2>
          {flags.map((f) => (
            <View key={f.id} style={{ gap: space(1), paddingVertical: space(1.5), borderTopWidth: 1, borderColor: colors.line }}>
              <Text style={{ color: f.severity === 'over' ? colors.danger : colors.ink, fontWeight: '600' }}>
                {f.severity === 'over' ? '⚠ ' : 'ℹ '}
                {f.line}
              </Text>
              {f.tip && <P sub small>{f.tip}</P>}
            </View>
          ))}
        </Card>
      )}

      <Card>
        <H2 right={<Chip label={s.profile.limitMethyl ? (PLAY ? '✓ Shown' : '✓ Limiting') : PLAY ? 'Show' : 'Limit methyl'} selected={!!s.profile.limitMethyl} onPress={() => s.setProfile({ limitMethyl: !s.profile.limitMethyl })} />}>
          Methyl load
        </H2>
        {!showMethyl ? (
          <P sub small>
            {PLAY
              ? 'Optional: lists methylfolate, methyl-B12, choline and creatine from the products you log, if your clinician asked you to keep track of them.'
              : 'Turn this on if your clinician advised limiting methyl donors (for example when a gene needs a middle-range methylation level). It lists methylfolate, methyl-B12, choline and creatine from everything above.'}
          </P>
        ) : (
          <>
            {[
              ['Methylfolate', ml.methylfolate, 'mcg'],
              ['Methyl-B12 (methylcobalamin)', ml.methylB12, 'mcg'],
              ['Choline (all sources)', ml.choline, 'mg'],
              ['Creatine', ml.creatine, 'mg'],
            ].map(([label, v, unit]) => (
              <Row key={label as string} style={{ justifyContent: 'space-between' }}>
                <P>{label as string}</P>
                <Text style={{ color: (v as number) > 0 && (label as string).startsWith('Methyl') ? colors.warn : colors.ink, fontWeight: '600' }}>
                  {Math.round(v as number)} {unit as string}
                </Text>
              </Row>
            ))}
            {!PLAY && s.profile.limitMethyl && ml.bypass && (
              <P small style={{ color: colors.danger }}>
                Methyl forms of folate or B12 are in the plan. They skip the body’s own control over how much methyl it makes. Folinic acid and hydroxo- or adenosyl-B12 let the body
                add methyl only as needed.
              </P>
            )}
            <P sub small>
              Choline and creatine use methyl groups too, so they count here. Spectrum Needs folate is a methylfolate + folinate blend, and the label does not give the split, so the methylfolate line may
              read low. Methyl-B12 is counted from Spectrum Needs and methyl-B12 drops.
            </P>
          </>
        )}
      </Card>

      <Card>
        <H2 right={<Button small kind="ghost" title="+ Add" onPress={() => setPicking(!picking)} />}>Daily supplements</H2>
        {mode === 'today' && (
          <Row gap={2}>
            <Chip
              label={includeStack ? '✓ Counted in today' : 'Not counted in today'}
              selected={includeStack}
              onPress={() => setIncludeStack(!includeStack)}
            />
          </Row>
        )}
        <P sub small>
          Drops, softgels and powders given outside the smoothie each day, as total units per day.
        </P>
        {s.dailyStack.length === 0 && <Empty text="Nothing here yet." />}
        {s.dailyStack.map((it) => {
          const ing = byId[it.ingredientId];
          if (!ing) return null;
          return (
            <View
              key={it.ingredientId}
              style={{ gap: space(1.5), paddingVertical: space(1.5), borderTopWidth: 1, borderColor: colors.line }}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: colors.ink, fontWeight: '600', flex: 1 }}>{ing.name}</Text>
                <Pressable hitSlop={10} onPress={() => s.setDailyStack(s.dailyStack.filter((x) => x.ingredientId !== it.ingredientId))}>
                  <Text style={{ color: colors.faint, fontSize: 18 }}>✕</Text>
                </Pressable>
              </Row>
              <Row gap={2}>
                <Half>
                  <NumberField label={`${ing.unit}s per day`} value={it.amount} onChange={(v) => setAmount(it.ingredientId, v ?? 0)} />
                </Half>
                <Half>
                  <Row wrap gap={1.5}>
                    {[1, 2, 3, 4].map((n) => (
                      <Chip key={n} label={String(n)} selected={it.amount === n} onPress={() => setAmount(it.ingredientId, n)} />
                    ))}
                  </Row>
                </Half>
              </Row>
            </View>
          );
        })}
        {picking && (
          <View style={{ gap: space(1.5) }}>
            <Field placeholder="Search supplements…" value={q} onChangeText={setQ} autoFocus />
            {candidates.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => addToStack(c.id)}
                style={{ paddingVertical: space(2.5), borderBottomWidth: 1, borderColor: colors.line }}
              >
                <Text style={{ color: colors.ink }}>{c.name}</Text>
                <Text style={{ color: colors.faint, fontSize: 12 }}>
                  per {c.unit} · {c.source}
                </Text>
              </Pressable>
            ))}
            <Button small kind="ghost" title="Add a product that isn't listed" onPress={() => router.push('/ingredient')} />
          </View>
        )}
        {s.regimen.some((r) => r.active) && (
          <Button small kind="secondary" title="Add everything from Daily supplements" onPress={importRegimen} />
        )}
      </Card>

      {mode === 'planned' && (
        <Card>
          <H2>Smoothies in a normal day</H2>
          {s.recipes.length === 0 ? (
            <P sub small>
              Save a smoothie in the Smoothie tab to count it here.
            </P>
          ) : (
            <Row wrap gap={2}>
              {s.recipes.map((r) => (
                <Chip
                  key={r.id}
                  label={r.name}
                  selected={s.dailyRecipeIds.includes(r.id)}
                  onPress={() =>
                    s.setDailyRecipeIds(
                      s.dailyRecipeIds.includes(r.id) ? s.dailyRecipeIds.filter((x) => x !== r.id) : [...s.dailyRecipeIds, r.id],
                    )
                  }
                />
              ))}
            </Row>
          )}
        </Card>
      )}

      <Card>
        <H2>
          {filter === 'all'
            ? 'All nutrients'
            : filter === 'overUl'
              ? 'Over the upper limit'
              : filter === 'aboveRda'
                ? 'Above the RDA'
                : 'Below the RDA'}
        </H2>
        {empty ? (
          <Empty
            text={mode === 'planned' ? 'Add daily supplements or pick a smoothie above.' : 'Nothing with nutrient data logged today.'}
          />
        ) : shown.length === 0 ? (
          <Empty text="None." />
        ) : (
          <NutrientList rows={shown} contributions={bd.contributions} grouped={filter === 'all'} />
        )}
      </Card>

      <P sub small>
        RDA = Recommended Dietary Allowance (AI where no RDA exists). UL = Tolerable Upper Intake Level: the most that is unlikely to cause
        harm for nearly everyone of that age. Some ULs cover only supplements (magnesium, niacin, vitamin E) or only folic acid; the app
        applies them that way. Clinicians sometimes go above a UL on purpose for a short period — the app flags it so you can check, not to
        say it is wrong. Tap a nutrient to see where it comes from.
      </P>
    </Screen>
  );
}

function Tile({ n, label, color, bg, active }: { n: number; label: string; color: string; bg: string; active: boolean }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 12, padding: space(3), borderWidth: 2, borderColor: active ? color : 'transparent' }}>
      <Text style={{ color: colors.ink, fontSize: 24, fontWeight: '800' }}>{n}</Text>
      <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}
