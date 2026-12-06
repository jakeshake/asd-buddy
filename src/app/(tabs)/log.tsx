import { PLAY } from '../../edition';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { HydrationCard } from '../../components/Hydration';
import { Bars, Button, Card, Columns, H2, P, Row, Screen } from '../../components/ui';
import { addDays, formatClock, formatDay, toISODate } from '../../lib/dates';
import { isStool } from '../../lib/gi';
import { dailySeries, sleepHours, sleepStats, summarizeStools } from '../../lib/insights';
import { useStore } from '../../store';
import { colors } from '../../theme';

export default function LogHub() {
  const s = useStore();
  const today = toISODate();

  const sleep7 = dailySeries(s.sleep, (x) => x.night, sleepHours, 7, today);
  const stools = s.bowel.filter(isStool);
  const leaks7 = s.bowel.filter((b) => b.kind === 'leak' && toISODate(new Date(b.ts)) >= addDays(today, -6)).length;
  const stools7 = dailySeries(
    stools,
    (b) => toISODate(new Date(b.ts)),
    () => 1,
    7,
    today,
    'count',
  );
  const bristol7 = dailySeries(
    stools,
    (b) => toISODate(new Date(b.ts)),
    (b) => b.bristol,
    7,
    today,
  );
  const weekStart = addDays(today, -6);
  const week = summarizeStools(s.bowel.filter((b) => toISODate(new Date(b.ts)) >= weekStart));
  const goal = s.profile.sleepGoalH ?? 11;
  const stats = sleepStats(s.sleep, goal);
  const lastVitals = [...s.vitals].sort((a, b) => b.ts.localeCompare(a.ts))[0];
  const label = (d: string) => formatDay(d).slice(0, 2);

  return (
    <Screen broad>
      <Columns
        left={
          <>
            <Card>
              <H2 icon="stool" iconColor={colors.gut} right={<Button small title="+ Log" onPress={() => router.push('/log/bowel')} />}>Bowel movements</H2>
              <P sub small>
                Last 7 days: {week.count} {week.count === 1 ? 'stool' : 'stools'}
                {week.avgBristol !== null
                  ? ` · avg Bristol ${week.avgBristol.toFixed(1)} · ${Math.round((week.offRate ?? 0) * 100)}% hard or loose`
                  : ''}
                {leaks7 ? ` · ${leaks7} leak${leaks7 > 1 ? 's' : ''}` : ''}
              </P>
              <Bars data={stools7.map((d) => ({ label: label(d.date), value: d.value }))} color={colors.gut} format={(v) => String(v)} />
              <P sub small>
                Average Bristol type per day (4 = ideal)
              </P>
              <Bars
                data={bristol7.map((d) => ({ label: label(d.date), value: d.value }))}
                color={colors.gut}
                max={7}
                refLine={4}
                format={(v) => v.toFixed(1)}
              />
              <Row gap={2}>
                <Button small kind="secondary" title="History" onPress={() => router.push('/history/bowel')} />
                <Button small kind="secondary" title={PLAY ? 'See patterns' : 'Find triggers'} onPress={() => router.push('/insights')} />
              </Row>
            </Card>

            <HydrationCard />

            <Card>
              <H2 icon="sleep" iconColor={colors.sleep} right={<Button small title="+ Log" onPress={() => router.push('/log/sleep')} />}>Sleep</H2>
              <Bars
                data={sleep7.map((d) => ({ label: label(d.date), value: d.value }))}
                color={colors.sleep}
                refLine={goal}
                format={(v) => v.toFixed(1)}
              />
              <P sub small>
                Hours asleep per night · dashed line = {goal} h goal
                {stats.avg4 !== null ? ` · 4-night avg ${stats.avg4.toFixed(1)} h · 8-night avg ${stats.avg8!.toFixed(1)} h` : ''}
              </P>
              <Button small kind="secondary" title="History" onPress={() => router.push('/history/sleep')} />
            </Card>
          </>
        }
        right={
          <>
            <Card>
              <H2 icon="milestones" iconColor={colors.primary} right={<Button small title="Open" onPress={() => router.push('/log/checkin')} />}>Milestones</H2>
              <P sub small>
                Social, language and play milestones for ages 3–4, weekly notes and a monthly review.
              </P>
              <Row gap={2}>
                <Button small kind="secondary" title="Mood & symptoms" onPress={() => router.push('/log/mood')} />
                <Button small kind="secondary" title="Mood history" onPress={() => router.push('/history/checkIns')} />
              </Row>
            </Card>

            <Card>
              <H2 icon="vitals" iconColor={colors.danger} right={<Button small title="+ Log" onPress={() => router.push('/log/vitals')} />}>Vitals</H2>
              {lastVitals ? (
                <View>
                  <P sub small>
                    Last: {formatDay(toISODate(new Date(lastVitals.ts)))} {formatClock(lastVitals.ts)}
                  </P>
                  <Text style={{ color: colors.ink, fontSize: 15 }}>
                    {[
                      lastVitals.systolic && lastVitals.diastolic && `BP ${lastVitals.systolic}/${lastVitals.diastolic}`,
                      lastVitals.weightLb && `${lastVitals.weightLb} lb`,
                      lastVitals.heightIn && `${lastVitals.heightIn} in`,
                      lastVitals.tempF && `${lastVitals.tempF} °F`,
                      lastVitals.heartRate && `${lastVitals.heartRate} bpm`,
                      lastVitals.spo2 && `SpO₂ ${lastVitals.spo2}%`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
              ) : (
                <P sub small>
                  No vitals yet.
                </P>
              )}
              <Button small kind="secondary" title="History" onPress={() => router.push('/history/vitals')} />
            </Card>

            <Card>
              <H2 icon="food" iconColor={colors.accent} right={<Button small title="+ Log" onPress={() => router.push('/log/food')} />}>Food & drinks</H2>
              <P sub small>
                Each food carries a gut-load score, so meals feed the gut-load meter and the trigger finder. Smoothies are logged from the
                Smoothie tab.
              </P>
              <Row gap={2}>
                <Button small kind="secondary" title="★ My menu" onPress={() => router.push('/menu')} />
                <Button small kind="secondary" title="History" onPress={() => router.push('/history/intake')} />
              </Row>
            </Card>
          </>
        }
      />
    </Screen>
  );
}
