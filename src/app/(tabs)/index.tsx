import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { DoseList, PulseStrip } from '../../components/DoseList';
import { RegimenChecklist } from '../../components/RegimenChecklist';
import { Button, Card, H1, H2, P, Pill, Progress, Row, Screen, Stat } from '../../components/ui';
import { ageGroupFor } from '../../data/nutrients';
import { addDays, formatDay, toISODate } from '../../lib/dates';
import { sleepHours } from '../../lib/insights';
import { addMaps, nutrientRows } from '../../lib/nutrition';
import { dayStatus, dosesForDate, totalDays, upcomingPattern } from '../../lib/protocolEngine';
import { activeRun, useStore } from '../../store';
import { colors, space } from '../../theme';

const QUICK = [
  { label: 'Bowel', emoji: '💩', href: '/log/bowel' },
  { label: 'Sleep', emoji: '😴', href: '/log/sleep' },
  { label: 'Check-in', emoji: '🙂', href: '/log/checkin' },
  { label: 'Vitals', emoji: '❤️', href: '/log/vitals' },
  { label: 'Food', emoji: '🍎', href: '/log/food' },
] as const;

const BRISTOL_COLOR = (b: number) => (b <= 2 ? colors.warn : b >= 6 ? colors.danger : colors.primary);

export default function Today() {
  const today = toISODate();
  const s = useStore();
  const a = activeRun(s);
  const name = s.profile.name;

  const lastSleep = [...s.sleep].sort((x, y) => y.night.localeCompare(x.night))[0];
  const yesterday = addDays(today, -1);
  const stoolsToday = s.bowel.filter((b) => toISODate(new Date(b.ts)) === today);
  const checkIn = s.checkIns.find((c) => c.date === today);
  const intakeToday = s.intake.filter((i) => toISODate(new Date(i.ts)) === today);
  const nutrients = nutrientRows(addMaps(...intakeToday.map((i) => i.nutrients)), ageGroupFor(s.profile.birthDate)).filter((r) =>
    ['protein', 'fiber', 'folate', 'iron', 'calcium', 'vitD'].includes(r.id),
  );

  return (
    <Screen topInset>
        <View>
          <P sub>{formatDay(today)}</P>
          <H1>{name ? `${name}'s day` : 'Today'}</H1>
        </View>

        <Row gap={2} style={{ justifyContent: 'space-between' }}>
          {QUICK.map((q) => (
            <Pressable
              key={q.label}
              onPress={() => router.push(q.href)}
              style={({ pressed }) => ({
                flex: 1,
                alignItems: 'center',
                paddingVertical: space(3),
                backgroundColor: colors.card,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.line,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ fontSize: 22 }}>{q.emoji}</Text>
              <Text style={{ fontSize: 11, color: colors.sub, marginTop: 2 }}>{q.label}</Text>
            </Pressable>
          ))}
        </Row>

        {a ? <ProtocolCard today={today} /> : (
          <Card onPress={() => router.push('/protocol/setup')}>
            <H2>No protocol running</H2>
            <P sub>Start a timed protocol (like the Clostridia pulse) to get a daily checklist and reminders.</P>
          </Card>
        )}

        <Card>
          <H2>Snapshot</H2>
          <Row gap={3}>
            <Stat
              label="Last sleep"
              value={lastSleep ? `${sleepHours(lastSleep).toFixed(1)} h` : '—'}
              sub={lastSleep ? (lastSleep.night === yesterday ? 'last night' : formatDay(lastSleep.night, false)) : 'not logged'}
            />
            <Stat label="Stools today" value={String(stoolsToday.length)} sub={stoolsToday.length ? 'Bristol ' + stoolsToday.map((b) => b.bristol).join(', ') : ' '} />
            <Stat label="Mood" value={checkIn ? ['😣', '🙁', '😐', '🙂', '😄'][checkIn.mood - 1] : '—'} sub={checkIn ? `${checkIn.tags.length} tags` : 'no check-in'} />
          </Row>
          {stoolsToday.length > 0 && (
            <Row gap={1} wrap>
              {stoolsToday.map((b) => (
                <Pill key={b.id} text={`Type ${b.bristol}`} color="#fff" bg={BRISTOL_COLOR(b.bristol)} />
              ))}
            </Row>
          )}
        </Card>

        <Card>
          <H2 right={<Button small kind="ghost" title="Smoothie →" onPress={() => router.push('/smoothie')} />}>Nutrition today</H2>
          {intakeToday.length === 0 ? (
            <P sub small>Log a smoothie or food to see nutrient totals.</P>
          ) : (
            nutrients.map((r) => (
              <View key={r.id} style={{ gap: 3 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <P small>{r.name}</P>
                  <P small sub>{r.pctRda !== undefined ? `${Math.round(r.pctRda)}% of daily need` : ''}</P>
                </Row>
                <Progress pct={r.pctRda ?? 0} color={r.level === 'low' ? colors.warn : colors.primary} />
              </View>
            ))
          )}
        </Card>

        <Card>
          <H2 right={<Button small kind="ghost" title="Manage" onPress={() => router.push('/regimen')} />}>Daily supplements</H2>
          <RegimenChecklist date={today} />
        </Card>
    </Screen>
  );
}

function ProtocolCard({ today }: { today: string }) {
  const s = useStore();
  const a = activeRun(s)!;
  const status = dayStatus(a.template, a.run, today);
  const doses = dosesForDate(a.template, a.run, today);
  const checks = a.run.checks[today] ?? {};
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  // show what's still open: overdue or next slots
  const open = doses.filter((d) => !checks[d.id]);
  const nextTimes = [...new Set(open.map((d) => d.time))].slice(0, 2);
  const visible = open.filter((d) => nextTimes.includes(d.time));
  const strip = upcomingPattern(a.template, a.run, addDays(today, -1), 7).map(({ date, status: st }) => ({
    date,
    label: formatDay(date).slice(0, 3),
    on: st.mode === 'pulse' ? st.isOn : st.mode === 'continuous' ? true : null,
    today: date === today,
  }));

  if (status.mode === 'notStarted') {
    return (
      <Card onPress={() => router.push('/protocol')}>
        <H2>{a.template.shortName}</H2>
        <P sub>Starts {formatDay(a.run.startDate)}.</P>
      </Card>
    );
  }
  if (status.mode === 'finished') {
    return (
      <Card onPress={() => router.push('/protocol')}>
        <H2>{a.template.shortName} complete</H2>
        <P sub>Log your retest under Protocol → Lab results.</P>
      </Card>
    );
  }
  const given = doses.filter((d) => checks[d.id]).length;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <H2>{a.template.shortName}</H2>
          <P sub small>
            Week {status.week} · Phase {status.phase?.label} · Day {status.day} of {totalDays(a.template)}
          </P>
        </View>
        <Pill
          text={status.mode === 'continuous' ? 'DAILY' : status.isOn ? 'ON DAY' : 'OFF DAY'}
          color="#fff"
          bg={status.mode === 'pulse' && !status.isOn ? colors.off : colors.on}
        />
      </Row>
      <PulseStrip days={strip} />
      <Progress pct={(given / Math.max(1, doses.length)) * 100} />
      <P sub small>
        {given} of {doses.length} doses given today
      </P>
      {visible.length ? (
        <>
          {nextTimes[0] < hhmm && <P small style={{ color: colors.warn }}>Overdue items first</P>}
          <DoseList doses={visible} checks={checks} onToggle={(id) => s.toggleDose(a.run.id, today, id)} showInstructions={false} />
        </>
      ) : (
        <P>All done for today 🎉</P>
      )}
      <Button kind="secondary" small title="Full day checklist" onPress={() => router.push('/protocol')} />
    </Card>
  );
}
