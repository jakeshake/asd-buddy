import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { FluidProgress, WaterButtons } from '../../components/Hydration';
import { Bars, Button, Card, Chip, DateTimeField, Empty, H2, Half, Label, NumberField, P, Row, Screen } from '../../components/ui';
import { addDays, formatClock, formatDay, toISODate, uid } from '../../lib/dates';
import { dayIntake, DEHYDRATION_SIGNS, fluidGoal } from '../../lib/hydration';
import { useStore } from '../../store';
import { emo } from '../../components/Icon';
import { colors } from '../../theme';
import { Ingredient } from '../../types';

const COMMON = ['gi-cow-milk', 'gi-diluted-juice', 'gi-apple-juice', 'gi-juice-box', 'gi-electrolyte', 'gi-popsicle', 'gi-broth'];

export default function WaterLog() {
  const s = useStore();
  const [picked, setPicked] = useState<Date | null>(null);
  const [custom, setCustom] = useState<number | undefined>();
  const [added, setAdded] = useState(0); // remounts the amount box so it clears
  const at = () => picked ?? new Date();
  const date = toISODate(at());
  const goal = fluidGoal(s.profile);
  const byId = Object.fromEntries(s.ingredients.map((i) => [i.id, i]));

  const mine = s.myFoods.map((id) => byId[id]).filter((i): i is Ingredient => !!i?.fluidOz && i.id !== 'gi-water');
  const drinks = mine.length ? mine : COMMON.map((id) => byId[id]).filter(Boolean);
  const addDrink = (d: Ingredient) =>
    s.upsert('intake', {
      id: uid(),
      ts: at().toISOString(),
      label: 'Drink',
      items: [{ name: d.name, ingredientId: d.id, portion: 1 }],
      nutrients: {},
    });

  const entries = [
    ...s.fluids.map((f) => ({ id: f.id, ts: f.ts, text: `${emo('💧')}Water · ${f.oz} oz`, water: true })),
    ...s.intake
      .filter((e) => e.items.some((i) => byId[i.ingredientId ?? '']?.fluidOz))
      .map((e) => ({
        id: e.id,
        ts: e.ts,
        text: `${emo('🥛')}${e.items.filter((i) => byId[i.ingredientId ?? '']?.fluidOz).map((i) => i.name).join(', ')}`,
        water: false,
      })),
  ]
    .filter((e) => toISODate(new Date(e.ts)) === date)
    .sort((a, b) => b.ts.localeCompare(a.ts));

  const week = Array.from({ length: 7 }, (_, i) => dayIntake(s, addDays(toISODate(), i - 6)));

  return (
    <Screen>
      <Card>
        <H2>{date === toISODate() ? 'Today' : formatDay(date)}</H2>
        <FluidProgress date={date} />
        <Label>Add plain water</Label>
        <WaterButtons at={at} />
        <Row gap={2} style={{ alignItems: 'flex-end' }}>
          <Half>
            <NumberField key={added} label="Other amount (oz)" value={custom} onChange={setCustom} />
          </Half>
          <Button
            small
            title="Add"
            disabled={!custom || custom <= 0}
            onPress={() => {
              s.upsert('fluids', { id: uid(), ts: at().toISOString(), oz: custom! });
              setCustom(undefined);
              setAdded(added + 1);
            }}
          />
        </Row>
        <Label>Other drinks (one portion, also counts toward gut load)</Label>
        <Row wrap gap={2}>
          {drinks.map((d) => (
            <Chip key={d.id} label={`${d.name} · ${d.fluidOz} oz`} onPress={() => addDrink(d)} />
          ))}
          <Chip label="More…" onPress={() => router.push('/log/food')} />
        </Row>
        <DateTimeField label="Logging for" value={at()} onChange={setPicked} />
      </Card>

      <Card>
        <H2>Drinks that day</H2>
        {entries.length === 0 ? (
          <Empty text="Nothing logged yet." />
        ) : (
          entries.map((e) => (
            <Row key={e.id} style={{ justifyContent: 'space-between' }}>
              <Text style={{ color: colors.ink, flex: 1 }}>
                {formatClock(e.ts)} · {e.text}
              </Text>
              <Pressable
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={e.water ? 'Remove' : 'Edit'}
                onPress={() => (e.water ? s.remove('fluids', e.id) : router.push({ pathname: '/log/food', params: { id: e.id } }))}
              >
                <Text style={{ color: e.water ? colors.faint : colors.primary, fontSize: 16, marginLeft: 10 }}>{e.water ? '✕' : 'Edit'}</Text>
              </Pressable>
            </Row>
          ))
        )}
      </Card>

      <Card>
        <H2>Last 7 days (oz)</H2>
        <Bars
          data={week.map((d) => ({ label: formatDay(d.date).slice(0, 2), value: d.tracked || d.totalOz ? d.totalOz : null }))}
          color="#3B8EC2"
          refLine={goal ?? undefined}
          format={(v) => String(Math.round(v))}
        />
        <P sub small>
          {goal
            ? `Dashed line = ${goal} oz of drinks a day${s.profile.fluidGoalOz ? ' (your goal)' : s.profile.birthDate ? ' (typical for this age)' : ' (assumes age 4–8; add a birth date in the profile)'}. Hot days, fever, vomiting and loose stools raise needs.`
            : 'No drink goal under age 1. Ask your child’s doctor about water.'}
        </P>
        <Button small kind="secondary" title="Change goal" onPress={() => router.push('/profile')} />
      </Card>
      <P sub small>
        {DEHYDRATION_SIGNS}
      </P>
    </Screen>
  );
}
