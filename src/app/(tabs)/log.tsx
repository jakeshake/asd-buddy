import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Bars, Button, Card, H2, P, Row, Screen } from '../../components/ui';
import { addDays, formatClock, formatDay, toISODate } from '../../lib/dates';
import { dailySeries, sleepHours, summarizeStools } from '../../lib/insights';
import { useStore } from '../../store';
import { colors } from '../../theme';

export default function LogHub() {
  const s = useStore();
  const today = toISODate();

  const sleep7 = dailySeries(s.sleep, (x) => x.night, sleepHours, 7, today);
  const stools7 = dailySeries(s.bowel, (b) => toISODate(new Date(b.ts)), () => 1, 7, today, 'count');
  const bristol7 = dailySeries(s.bowel, (b) => toISODate(new Date(b.ts)), (b) => b.bristol, 7, today);
  const weekStart = addDays(today, -6);
  const week = summarizeStools(s.bowel.filter((b) => toISODate(new Date(b.ts)) >= weekStart));
  const lastVitals = [...s.vitals].sort((a, b) => b.ts.localeCompare(a.ts))[0];
  const label = (d: string) => formatDay(d).slice(0, 2);

  return (
    <Screen>
      <Card>
        <H2 right={<Button small title="+ Log" onPress={() => router.push('/log/bowel')} />}>💩 Bowel movements</H2>
        <P sub small>
          Last 7 days: {week.count} {week.count === 1 ? "stool" : "stools"}
          {week.avgBristol !== null ? ` · avg Bristol ${week.avgBristol.toFixed(1)} · ${Math.round((week.offRate ?? 0) * 100)}% hard or loose` : ''}
        </P>
        <Bars data={stools7.map((d) => ({ label: label(d.date), value: d.value }))} color={colors.gut} format={(v) => String(v)} />
        <P sub small>Average Bristol type per day (4 = ideal)</P>
        <Bars data={bristol7.map((d) => ({ label: label(d.date), value: d.value }))} color={colors.gut} max={7} refLine={4} format={(v) => v.toFixed(1)} />
        <Row gap={2}>
          <Button small kind="secondary" title="History" onPress={() => router.push('/history/bowel')} />
          <Button small kind="secondary" title="Find triggers" onPress={() => router.push('/insights')} />
        </Row>
      </Card>

      <Card>
        <H2 right={<Button small title="+ Log" onPress={() => router.push('/log/sleep')} />}>😴 Sleep</H2>
        <Bars data={sleep7.map((d) => ({ label: label(d.date), value: d.value }))} color={colors.sleep} refLine={10} format={(v) => v.toFixed(1)} />
        <P sub small>Hours asleep per night (dashed line = 10 h; most kids 3–5 need 10–13 h including naps)</P>
        <Button small kind="secondary" title="History" onPress={() => router.push('/history/sleep')} />
      </Card>

      <Card>
        <H2 right={<Button small title="+ Log" onPress={() => router.push('/log/checkin')} />}>🙂 Daily check-in</H2>
        <P sub small>Mood, behavior and symptoms like die-off, rashes or red ears.</P>
        <Button small kind="secondary" title="History" onPress={() => router.push('/history/checkIns')} />
      </Card>

      <Card>
        <H2 right={<Button small title="+ Log" onPress={() => router.push('/log/vitals')} />}>❤️ Vitals</H2>
        {lastVitals ? (
          <View>
            <P sub small>
              Last: {formatDay(toISODate(new Date(lastVitals.ts)))} {formatClock(lastVitals.ts)}
            </P>
            <Text style={{ color: colors.ink, fontSize: 15 }}>
              {[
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
          <P sub small>No vitals yet.</P>
        )}
        <Button small kind="secondary" title="History" onPress={() => router.push('/history/vitals')} />
      </Card>

      <Card>
        <H2 right={<Button small title="+ Log" onPress={() => router.push('/log/food')} />}>🍎 Food & drinks</H2>
        <P sub small>Log meals and snacks so the trigger finder can compare them with stools. Smoothies are logged from the Smoothie tab.</P>
        <Button small kind="secondary" title="History" onPress={() => router.push('/history/intake')} />
      </Card>
    </Screen>
  );
}
