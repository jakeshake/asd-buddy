import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { Bars, Button, Card, Empty, P, Row, Screen } from '../../components/ui';
import { BRISTOL, CHECKIN_TAGS, MOODS } from '../../data/labels';
import { exportCsv } from '../../lib/backup';
import { formatClock, formatDay, toISODate } from '../../lib/dates';
import { sleepHours } from '../../lib/insights';
import { emo } from '../../components/Icon';
import { useStore } from '../../store';
import { colors } from '../../theme';

type Kind = 'sleep' | 'vitals' | 'bowel' | 'checkIns' | 'intake';
const TITLES: Record<Kind, string> = {
  sleep: 'Sleep history',
  vitals: 'Vitals history',
  bowel: 'Bowel history',
  checkIns: 'Check-ins',
  intake: 'Food & smoothies',
};
const EDIT: Record<Kind, string> = {
  sleep: '/log/sleep',
  vitals: '/log/vitals',
  bowel: '/log/bowel',
  checkIns: '/log/mood',
  intake: '/log/food',
};

interface RowData {
  id: string;
  sortKey: string;
  title: string;
  sub?: string;
  accent?: string;
}

export default function History() {
  const { kind = 'bowel' } = useLocalSearchParams<{ kind: Kind }>();
  const s = useStore();
  const tagLabel = (t: string) => CHECKIN_TAGS.find((x) => x.value === t)?.label ?? t;

  let rows: RowData[] = [];
  let chart: React.ReactNode = null;
  switch (kind) {
    case 'sleep':
      rows = s.sleep.map((x) => ({
        id: x.id,
        sortKey: x.bedtime,
        title: `${formatDay(x.night)} · ${sleepHours(x).toFixed(1)} h`,
        sub: `${formatClock(x.bedtime)} → ${formatClock(x.wakeTime)} · ${x.wakings} wakings · quality ${x.quality}/5${x.notes ? ' · ' + x.notes : ''}`,
      }));
      break;
    case 'vitals': {
      rows = s.vitals.map((x) => ({
        id: x.id,
        sortKey: x.ts,
        title: `${formatDay(toISODate(new Date(x.ts)))} ${formatClock(x.ts)}`,
        sub: [
          x.systolic &&
            x.diastolic &&
            `BP ${x.systolic}/${x.diastolic}${x.compliance && x.compliance !== 'full' ? ` (${x.compliance === 'partial' ? 'wiggly' : 'upset'})` : ''}`,
          x.waterOz && `${x.waterOz} oz water`,
          x.weightLb && `${x.weightLb} lb`,
          x.heightIn && `${x.heightIn} in`,
          x.tempF && `${x.tempF} °F`,
          x.heartRate && `${x.heartRate} bpm`,
          x.spo2 && `SpO₂ ${x.spo2}%`,
          x.notes,
        ]
          .filter(Boolean)
          .join(' · '),
      }));
      const weights = [...s.vitals]
        .filter((v) => v.weightLb)
        .sort((a, b) => a.ts.localeCompare(b.ts))
        .slice(-10);
      if (weights.length > 1) {
        const min = Math.min(...weights.map((w) => w.weightLb!)) - 2;
        chart = (
          <Card>
            <P sub small>
              Weight (last {weights.length} entries)
            </P>
            <Bars
              data={weights.map((w) => ({
                label: formatDay(toISODate(new Date(w.ts)), false).replace(' ', ' '),
                value: w.weightLb! - min,
              }))}
              color={colors.vitals}
              format={(v) => (v + min).toFixed(1)}
            />
          </Card>
        );
      }
      break;
    }
    case 'bowel':
      rows = s.bowel.map((x) =>
        x.kind === 'leak'
          ? {
              id: x.id,
              sortKey: x.ts,
              title: `${emo('💨')}Leak · ${['trace', 'small', 'medium', 'large', 'blowout'][(x.severity ?? 2) - 1]}`,
              sub: `${formatDay(toISODate(new Date(x.ts)))} ${formatClock(x.ts)}${x.notes ? ' · ' + x.notes : ''}`,
              accent: colors.accent,
            }
          : {
              id: x.id,
              sortKey: x.ts,
              title: `Type ${x.bristol} · ${BRISTOL[x.bristol - 1].title}`,
              sub: `${formatDay(toISODate(new Date(x.ts)))} ${formatClock(x.ts)} · ${x.color} · ${x.size}${x.flags.length ? ' · ' + x.flags.join(', ') : ''}${x.notes ? ' · ' + x.notes : ''}`,
              accent: x.bristol <= 2 ? colors.warn : x.bristol >= 6 ? colors.danger : colors.primary,
            },
      );
      break;
    case 'checkIns':
      rows = s.checkIns.map((x) => ({
        id: x.id,
        sortKey: x.date,
        title: `${MOODS[x.mood - 1]}  ${formatDay(x.date)}`,
        sub: [x.tags.map(tagLabel).join(', '), x.notes].filter(Boolean).join(' · '),
      }));
      break;
    case 'intake':
      rows = s.intake.map((x) => ({
        id: x.id,
        sortKey: x.ts,
        title: `${x.label} · ${formatDay(toISODate(new Date(x.ts)), false)} ${formatClock(x.ts)}`,
        sub: x.items.map((i) => (i.portion && i.portion !== 1 ? `${i.name} ×${i.portion}` : i.name)).join(', '),
      }));
      break;
  }
  rows.sort((a, b) => b.sortKey.localeCompare(a.sortKey));

  return (
    <Screen>
      <Stack.Screen options={{ title: TITLES[kind] }} />
      <Row gap={2}>
        <Button small title="+ Add" onPress={() => router.push(EDIT[kind])} />
        <Button small kind="secondary" title="Export CSV" disabled={!rows.length} onPress={() => exportCsv(kind).catch(() => {})} />
      </Row>
      {chart}
      {rows.length === 0 ? (
        <Empty text="Nothing logged yet." />
      ) : (
        rows.map((r) => (
          <Card key={r.id} onPress={() => router.push({ pathname: EDIT[kind], params: { id: r.id } })} style={{ gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {r.accent && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: r.accent }} />}
              <Text style={{ fontWeight: '600', color: colors.ink, flex: 1 }}>{r.title}</Text>
            </View>
            {r.sub ? (
              <P sub small>
                {r.sub}
              </P>
            ) : null}
          </Card>
        ))
      )}
    </Screen>
  );
}
