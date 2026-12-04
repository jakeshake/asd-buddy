import { router } from 'expo-router';
import { Text } from 'react-native';
import { Alert } from '../../lib/alert';
import { NeedsList, TypicalDay, WeekRoadmap, WeightNote } from '../../components/ProtocolPlan';
import { Button, Card, Chip, Empty, H2, P, Row, Screen } from '../../components/ui';
import { formatDay } from '../../lib/dates';
import { childWeight } from '../../lib/dosing';
import { refreshReminders } from '../../lib/notifications';
import { dayStatus, endDate, withLength } from '../../lib/protocolEngine';
import { toISODate } from '../../lib/dates';
import { activeRun, useStore } from '../../store';
import { colors } from '../../theme';

/** The whole plan for the running protocol: length, shopping list, weeks and a typical day. */
export default function ProtocolPlan() {
  const s = useStore();
  const a = activeRun(s);
  if (!a) return <Empty text="No protocol is running." />;
  const { run, template, baseTemplate } = a;
  const w = childWeight(s.profile);
  const weeks = Math.max(...template.phases.map((p) => p.endWeek));
  const currentWeek = Math.max(1, Math.ceil(dayStatus(template, run, toISODate()).day / 7));
  const options = (baseTemplate.lengthOptions ?? [weeks]).filter((n) => n >= currentWeek);

  const change = (n: number) => {
    if (n === weeks) return;
    Alert.alert(`Change to ${n} weeks?`, 'Your checklist history is kept. The schedule after this week follows the new length.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Change',
        onPress: () => {
          s.updateRun(run.id, { weeks: n });
          setTimeout(() => refreshReminders().catch(() => {}), 0);
        },
      },
    ]);
  };

  return (
    <Screen>
      <H2>{baseTemplate.name}</H2>
      <P sub>
        {weeks} weeks · {formatDay(run.startDate, false)} → {formatDay(endDate(template, run), false)}
      </P>
      <WeightNote lb={w.lb} estimated={w.estimated} assumed={w.assumed} />
      {(baseTemplate.lengthOptions?.length ?? 0) > 1 && (
        <Card>
          <H2>Length</H2>
          <Row wrap gap={2}>
            {options.map((n) => (
              <Chip key={n} label={`${n} weeks`} selected={n === weeks} onPress={() => change(n)} />
            ))}
          </Row>
          <P sub small>
            {baseTemplate.lengthNotes?.[weeks] ?? 'Pick a longer course if you want to give it more time; the final assessment moves to the last week.'}
          </P>
        </Card>
      )}
      <Card>
        <H2>Everything you need</H2>
        <NeedsList template={withLength(baseTemplate, weeks)} weightLb={w.lb} />
      </Card>
      <Card>
        <H2>Week by week</H2>
        <WeekRoadmap template={template} weightLb={w.lb} />
      </Card>
      <Card>
        <H2>A day, clock time by clock time</H2>
        <TypicalDay template={template} anchors={run.anchors} weightLb={w.lb} />
      </Card>
      <Text style={{ color: colors.faint, fontSize: 12 }}>{baseTemplate.caution}</Text>
      <Button kind="secondary" title="Spacing rules and how to give each dose" onPress={() => router.push('/protocol/guide')} />
    </Screen>
  );
}
