import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { toISODate, uid } from '../lib/dates';
import { constipationFactors, dayIntake, factorDate, fluidGoal, Level } from '../lib/hydration';
import { useStore } from '../store';
import { colors, space, themed } from '../theme';
import { emo } from './Icon';
import { Button, Card, H2, P, Progress, Row } from './ui';

export const WATER_SIZES = [2, 4, 6, 8];

export function WaterButtons({ at }: { at?: () => Date }) {
  const upsert = useStore((s) => s.upsert);
  return (
    <Row wrap gap={2}>
      {WATER_SIZES.map((oz) => (
        <Button
          key={oz}
          small
          kind="secondary"
          title={`${emo('💧')}+${oz} oz`}
          onPress={() => upsert('fluids', { id: uid(), ts: (at?.() ?? new Date()).toISOString(), oz })}
        />
      ))}
    </Row>
  );
}

export function FluidProgress({ date }: { date: string }) {
  const s = useStore();
  const day = dayIntake(s, date);
  const goal = fluidGoal(s.profile);
  return (
    <View style={{ gap: space(1.5) }}>
      <Text style={{ color: colors.ink, fontSize: 24, fontWeight: '800' }}>
        {day.totalOz} oz{goal ? <Text style={{ color: colors.sub, fontSize: 15, fontWeight: '400' }}> of {goal} oz</Text> : null}
      </Text>
      {goal ? <Progress pct={(day.totalOz / goal) * 100} color="#3B8EC2" /> : null}
      <P sub small>
        {day.waterOz} oz water · {day.otherOz} oz from other drinks, popsicles and soup
      </P>
    </View>
  );
}

export function HydrationCard() {
  return (
    <Card>
      <H2 icon="water" iconColor="#3B8EC2" right={<Button small kind="ghost" title="Details →" onPress={() => router.push('/log/water')} />}>Fluids today</H2>
      <FluidProgress date={toISODate()} />
      <WaterButtons />
    </Card>
  );
}

const MARK = themed((): Record<Level, { icon: string; color: string }> => ({
  flag: { icon: '▲', color: colors.warn },
  ok: { icon: '✓', color: colors.primary },
  unknown: { icon: '?', color: colors.faint },
}));

/** Possible diet-related reasons for hard or infrequent stools, from the logs. */
export function ConstipationFactors() {
  const s = useStore();
  const factors = constipationFactors(s, factorDate(s.bowel));
  if (!factors.length) return null;
  return (
    <View style={{ gap: space(1.5) }}>
      <Text style={{ color: colors.ink, fontWeight: '700' }}>What the logs show (3 days before)</Text>
      {factors.map((f) => (
        <Row key={f.id} gap={2} style={{ alignItems: 'flex-start' }}>
          <Text style={{ color: MARK[f.id === 'binding' ? 'flag' : f.level].color, width: 16, fontWeight: '800' }}>{MARK[f.level].icon}</Text>
          <Text style={{ color: colors.ink, flex: 1, lineHeight: 20 }}>{f.text}</Text>
        </Row>
      ))}
    </View>
  );
}
