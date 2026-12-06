import { PLAY } from '../../edition';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { DoseList, PulseStrip } from '../../components/DoseList';
import { ConstipationFactors, HydrationCard } from '../../components/Hydration';
import { DEHYDRATION_SIGNS } from '../../lib/hydration';
import { RegimenChecklist } from '../../components/RegimenChecklist';
import { Button, Card, Chip, Columns, H2, P, Pill, Progress, Row, Screen, Stat, Tile, ZoneMeter } from '../../components/ui';
import { MOODS } from '../../data/labels';
import { lifeStageFor } from '../../data/nutrients';
import { lbToKg } from '../../lib/regimen';
import { addDays, formatClock, formatDay, toISODate, uid } from '../../lib/dates';
import { constipationSignal, CONSTIPATION_SHORT, CONSTIPATION_TITLE } from '../../lib/bowelAlert';
import { giStatus, isStool, LOAD_THRESHOLDS } from '../../lib/gi';
import { sleepStats } from '../../lib/insights';
import { addMaps, nutrientRows, totalsFor } from '../../lib/nutrition';
import { childWeight } from '../../lib/dosing';
import { refreshReminders } from '../../lib/notifications';
import { dayStatus, scheduleForDate, totalDays, upcomingPattern } from '../../lib/protocolEngine';
import { activeRun, useStore } from '../../store';
import { SyncBanner } from '../../components/SyncBanner';
import { colors, look, space, themed } from '../../theme';

const RISK_STYLE = themed(() => ({
  Low: { color: colors.primary, bg: colors.primarySoft, text: 'Calm' },
  Moderate: { color: colors.warn, bg: colors.warnSoft, text: 'Watch' },
  High: { color: colors.danger, bg: colors.dangerSoft, text: 'High load' },
} as const));

const BRISTOL_COLOR = (b: number) => (b <= 2 ? colors.warn : b >= 6 ? colors.danger : colors.primary);

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Today() {
  const today = toISODate();
  const s = useStore();
  const a = activeRun(s);
  const name = s.profile.name;
  const byId = useMemo(() => Object.fromEntries(s.ingredients.map((i) => [i.id, i])), [s.ingredients]);

  const gi = giStatus(s.intake, s.bowel, byId);
  const risk = RISK_STYLE[gi.risk];
  const sleep = sleepStats(s.sleep, s.profile.sleepGoalH ?? 11);
  const bowelToday = s.bowel.filter((b) => toISODate(new Date(b.ts)) === today);
  const stoolsToday = bowelToday.filter(isStool);
  const constipation = constipationSignal(s.bowel);
  const leaksToday = bowelToday.length - stoolsToday.length;
  const checkIn = s.checkIns.find((c) => c.date === today);
  const intakeToday = s.intake.filter((i) => toISODate(new Date(i.ts)) === today);
  const nutrients = nutrientRows(addMaps(...intakeToday.map((i) => i.nutrients)), lifeStageFor(s.profile.birthDate, s.profile.sex), {
    weightKg: s.profile.weightLb ? lbToKg(s.profile.weightLb) : undefined,
  }).filter((r) => ['protein', 'fiber', 'folate', 'iron', 'calcium', 'vitD'].includes(r.id));
  const lastRecipe = s.recipes[0];

  const repeatSmoothie = () => {
    if (!lastRecipe) return router.push('/smoothie');
    Alert.alert(`Log "${lastRecipe.name}"?`, 'Adds your saved smoothie to today.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Edit first', onPress: () => router.push('/smoothie') },
      {
        text: 'Log it',
        onPress: () =>
          s.upsert('intake', {
            id: uid(),
            ts: new Date().toISOString(),
            label: lastRecipe.name,
            items: lastRecipe.items.map((it) => ({
              name: byId[it.ingredientId]?.name ?? it.ingredientId,
              ingredientId: it.ingredientId,
              amount: it.amount,
              unit: byId[it.ingredientId]?.unit,
            })),
            nutrients: totalsFor(lastRecipe.items, byId),
          }),
      },
    ]);
  };

  const sinceLeak =
    gi.hoursSinceLeak === null
      ? '—'
      : gi.hoursSinceLeak < 1
        ? '<1 h'
        : gi.hoursSinceLeak < 48
          ? `${Math.round(gi.hoursSinceLeak)} h`
          : `${Math.round(gi.hoursSinceLeak / 24)} d`;

  return (
    <Screen topInset broad>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <P sub small>
            {formatDay(today)}
          </P>
          <Text style={{ fontSize: 28, fontWeight: look.icons === 'drawn' ? '600' : '800', color: colors.ink }}>
            {greeting()}
            {name ? `, ${name}` : ''}
          </Text>
        </View>
        <Text
          onPress={() => router.push('/profile')}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.primary,
            color: '#fff',
            fontSize: 20,
            fontWeight: '700',
            textAlign: 'center',
            lineHeight: 44,
            overflow: 'hidden',
          }}
        >
          {(name || '•').slice(0, 1).toUpperCase()}
        </Text>
      </Row>

      <Row wrap style={{ justifyContent: 'space-between', rowGap: space(2.5) }}>
        <Tile icon="stool" iconColor={colors.gut} label="Stool" onPress={() => router.push('/log/bowel')} tint={colors.gutSoft} />
        <Tile
          icon="leak" iconColor={colors.sleep}
          label="Leak"
          onPress={() => router.push({ pathname: '/log/bowel', params: { leak: '1' } })}
          tint={colors.gutSoft}
        />
        <Tile icon="food" iconColor={colors.accent} label="Food" onPress={() => router.push('/log/food')} tint={colors.accentSoft} />
        <Tile icon="smoothie" iconColor={colors.accent} label="Smoothie" onPress={repeatSmoothie} tint={colors.accentSoft} />
        <Tile icon="sleep" iconColor={colors.sleep} label="Sleep" onPress={() => router.push('/log/sleep')} tint={colors.sleepSoft} />
        <Tile icon="vitals" iconColor={colors.danger} label="Vitals" onPress={() => router.push('/log/vitals')} tint={colors.dangerSoft} />
        <Tile icon="milestones" iconColor={colors.primary} label="Milestones" onPress={() => router.push('/log/checkin')} tint={colors.primarySoft} />
        <Tile icon="insights" iconColor={colors.primary} label="Insights" onPress={() => router.push('/insights')} tint={colors.primarySoft} />
      </Row>

      <SyncBanner />

      <Columns
        left={
          <>
            <HydrationCard />

            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <H2>Gut load</H2>
                <Pill text={risk.text} color={risk.color} bg={risk.bg} />
              </Row>
              <ZoneMeter label="Last 4 hours" value={gi.load4} {...LOAD_THRESHOLDS[4]} />
              <ZoneMeter label="Last 24 hours" value={gi.load24} {...LOAD_THRESHOLDS[24]} />
              <Row gap={3}>
                <Stat label="6 h load" value={String(gi.load6)} />
                <Stat label="12 h load" value={String(gi.load12)} />
                <Stat label="Last leak" value={sinceLeak} sub={gi.hoursSinceLeak === null ? 'none logged' : 'ago'} />
              </Row>
              {gi.overflow && (
                <View style={{ backgroundColor: colors.warnSoft, borderRadius: 10, padding: space(3) }}>
                  <Text style={{ color: colors.warn, fontWeight: '700' }}>Possible overflow</Text>
                  <P small>{gi.overflowNote}</P>
                </View>
              )}
              {gi.active.length > 0 && (
                <>
                  <P sub small>
                    Acting now
                  </P>
                  <Row wrap gap={1.5}>
                    {gi.active.slice(0, 6).map((e, i) => (
                      <Chip key={i} label={`${e.name} · ${+e.points.toFixed(1)}`} />
                    ))}
                  </Row>
          </>
        )}
        {gi.upcoming.length > 0 && (
          <P sub small>
            Coming up:{' '}
            {gi.upcoming
              .slice(0, 4)
              .map((e) => `${e.name} (~${formatClock(new Date(e.windowStart).toISOString())})`)
              .join(', ')}
          </P>
        )}
        <Row gap={1.5} wrap>
          {stoolsToday.map((b) => (
            <Pill key={b.id} text={`Type ${b.bristol} · ${formatClock(b.ts)}`} color="#fff" bg={BRISTOL_COLOR(b.bristol)} />
          ))}
          {leaksToday > 0 && <Pill text={`${leaksToday} leak${leaksToday > 1 ? 's' : ''}`} color="#fff" bg={colors.accent} />}
          {bowelToday.length === 0 && (
            <P sub small>
              No stools logged today.
            </P>
          )}
        </Row>
      </Card>

      {constipation && (
        <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
          <H2>{CONSTIPATION_TITLE}</H2>
          <P>{constipation.text}</P>
          <ConstipationFactors />
          {CONSTIPATION_SHORT.map((t) => (
            <P key={t} sub small>
              {t}
            </P>
          ))}
        </Card>
      )}

      {stoolsToday.filter((b) => b.bristol >= 6).length >= 3 && (
        <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
          <H2>Several loose stools today</H2>
          <P>Loose stools lose water, so keep offering fluids.</P>
          <P sub small>
            {DEHYDRATION_SIGNS}
          </P>
        </Card>
      )}

      {PLAY ? null : a ? (
        <ProtocolCard today={today} />
      ) : (
        <Card onPress={() => router.push('/protocol/setup')}>
          <H2>No protocol running</H2>
          <P sub>Start a timed protocol (like the Clostridia pulse) to get a daily checklist and reminders.</P>
        </Card>
      )}
          </>
        }
        right={
          <>
            <Card>
              <H2 right={<Button small kind="ghost" title="History" onPress={() => router.push('/history/sleep')} />}>Sleep & mood</H2>
              <Row gap={3}>
                <Stat
                  label={sleep.last?.night === addDays(today, -1) ? 'Last night' : 'Last logged'}
                  value={sleep.lastHours !== null ? `${sleep.lastHours.toFixed(1)} h` : '—'}
                  sub={sleep.pctOfGoal !== null ? `${Math.round(sleep.pctOfGoal)}% of ${s.profile.sleepGoalH ?? 11} h goal` : 'not logged'}
                />
                <Stat label="4-night avg" value={sleep.avg4 !== null ? `${sleep.avg4.toFixed(1)} h` : '—'} />
                <Stat label="8-night avg" value={sleep.avg8 !== null ? `${sleep.avg8.toFixed(1)} h` : '—'} />
              </Row>
              {sleep.pctOfGoal !== null && <Progress pct={sleep.pctOfGoal} color={colors.sleep} />}
              <Row gap={2}>
                <Text style={{ fontSize: 26 }}>{checkIn ? MOODS[checkIn.mood - 1] : '·'}</Text>
                <View style={{ flex: 1 }}>
                  <P sub small>
                    {checkIn ? checkIn.notes || `${checkIn.tags.length} things noted today` : 'No mood logged yet today.'}
                  </P>
                </View>
                <Button small kind="secondary" title={checkIn ? 'Edit mood' : 'Log mood'} onPress={() => router.push('/log/mood')} />
              </Row>
            </Card>

            <Card>
              <H2 right={<Button small kind="ghost" title="Daily totals →" onPress={() => router.push('/totals')} />}>Nutrition today</H2>
              {intakeToday.every((i) => !Object.keys(i.nutrients).length) ? (
                <P sub small>
                  Log a smoothie to see nutrient totals.
                </P>
              ) : (
                nutrients.map((r) => (
                  <View key={r.id} style={{ gap: 3 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <P small>{r.name}</P>
                      <P small sub>
                        {r.pctRda !== undefined ? `${Math.round(r.pctRda)}% of daily need` : ''}
                      </P>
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
          </>
        }
      />
    </Screen>
  );
}

function ProtocolCard({ today }: { today: string }) {
  const s = useStore();
  const a = activeRun(s)!;
  const status = dayStatus(a.template, a.run, today);
  const doses = scheduleForDate(a.template, a.run, today, childWeight(s.profile).lb);
  const checks = a.run.checks[today] ?? {};
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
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
          {nextTimes[0] < hhmm && (
            <P small style={{ color: colors.warn }}>
              Due now
            </P>
          )}
          <DoseList doses={visible} checks={checks} onToggle={(id) => {
              s.toggleDose(a.run.id, today, id);
              setTimeout(() => refreshReminders().catch(() => {}), 0);
            }}
            showInstructions={false}
          />
        </>
      ) : (
        <P>All done for today{look.icons === 'emoji' ? ' 🎉' : ''}</P>
      )}
      <Button kind="secondary" small title="Full day checklist" onPress={() => router.push('/protocol')} />
    </Card>
  );
}
