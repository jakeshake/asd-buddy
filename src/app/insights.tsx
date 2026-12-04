import { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Empty, H2, P, Progress, Row, Screen, Segmented, Stat } from '../components/ui';
import { addDays, formatDay, toISODate } from '../lib/dates';
import { beforeAfterStarts, findTriggers, summarizeStools } from '../lib/insights';
import { hydrationVsStools } from '../lib/hydration';
import { dayStatus } from '../lib/protocolEngine';
import { useStore } from '../store';
import { colors } from '../theme';

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`);

export default function Insights() {
  const s = useStore();
  const [days, setDays] = useState(30);
  const today = toISODate();
  const from = addDays(today, -(days - 1));
  const inRange = <T extends { ts: string }>(xs: T[]) => xs.filter((x) => toISODate(new Date(x.ts)) >= from);
  const stools = inRange(s.bowel);
  // include intake from 2 days earlier so early stools can be matched
  const intake = s.intake.filter((x) => toISODate(new Date(x.ts)) >= addDays(from, -2));
  const summary = summarizeStools(stools);
  const triggers = findTriggers(intake, stools);
  const suspects = triggers.filter((t) => t.lift > 0.1).slice(0, 6);
  const fine = triggers
    .filter((t) => t.lift <= 0)
    .slice(-4)
    .reverse();

  const water = hydrationVsStools(s, stools);
  const hardPct = (g: { stools: number; hard: number }) => pct(g.stools ? g.hard / g.stools : null);

  // protocol ON vs OFF
  const run = s.runs.find((r) => r.id === s.activeRunId) ?? s.runs[0];
  const template = run ? s.templates.find((t) => t.id === run.templateId) : undefined;
  let onOff: { on: ReturnType<typeof summarizeStools>; off: ReturnType<typeof summarizeStools> } | null = null;
  if (run && template) {
    const on = stools.filter((b) => {
      const st = dayStatus(template, run, toISODate(new Date(b.ts)));
      return st.mode === 'pulse' && st.isOn;
    });
    const off = stools.filter((b) => {
      const st = dayStatus(template, run, toISODate(new Date(b.ts)));
      return st.mode === 'pulse' && !st.isOn;
    });
    if (on.length + off.length > 0) onOff = { on: summarizeStools(on), off: summarizeStools(off) };
  }

  const starts = beforeAfterStarts(
    s.regimen.filter((r) => r.startDate >= addDays(today, -120)),
    s.bowel,
    s.checkIns,
  ).filter((b) => b.before.count + b.after.count >= 4);

  return (
    <Screen>
      <Segmented
        value={days}
        onChange={setDays}
        options={[
          { value: 14, label: '14 days' },
          { value: 30, label: '30 days' },
          { value: 90, label: '90 days' },
        ]}
      />
      <Card>
        <Row gap={3}>
          <Stat label="Stools" value={String(summary.count)} sub={`${(summary.count / days).toFixed(1)} / day`} />
          <Stat label="Avg Bristol" value={summary.avgBristol?.toFixed(1) ?? '—'} sub="4 is ideal" />
          <Stat label="Hard or loose" value={pct(summary.offRate)} sub="types 1–2 or 6–7" />
        </Row>
      </Card>

      <Card>
        <H2>Possible triggers</H2>
        <P sub small>
          Stools 6–48 hours after each logged food or supplement, compared with all other stools. Needs at least 3 exposures. These are
          patterns to discuss, not proof — many things change at once.
        </P>
        {suspects.length === 0 ? (
          <Empty
            text={
              stools.length < 6
                ? 'Keep logging stools and food — patterns appear after a couple of weeks.'
                : 'Nothing stands out right now.'
            }
          />
        ) : (
          suspects.map((t) => (
            <View key={t.item} style={{ gap: 4, marginBottom: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: colors.ink, fontWeight: '600', flex: 1, textTransform: 'capitalize' }}>{t.item}</Text>
                <Text style={{ color: colors.danger, fontWeight: '700' }}>+{Math.round(t.lift * 100)} pts</Text>
              </Row>
              <Progress pct={t.offRateAfter * 100} color={colors.danger} height={6} />
              <P sub small>
                {pct(t.offRateAfter)} off after ({t.after} stools, {t.exposures}× eaten) vs {pct(t.offRateOther)} otherwise
              </P>
            </View>
          ))
        )}
        {fine.length > 0 && (
          <P sub small>
            Seems fine: {fine.map((f) => f.item).join(', ')}
          </P>
        )}
      </Card>

      {water && (
        <Card>
          <H2>Fluids vs hard stools</H2>
          {water.low.stools + water.ok.stools === 0 ? (
            <Empty text="Track water for a few days to compare." />
          ) : (
            <>
              <Row gap={3}>
                <Stat label="After low-fluid days" value={hardPct(water.low)} sub={`hard · ${water.low.stools} stools`} />
                <Stat label="After better days" value={hardPct(water.ok)} sub={`hard · ${water.ok.stools} stools`} />
              </Row>
              <P sub small>
                Share of stools that were type 1–2, by drinks on the 2 days before (low = under 75% of goal).
                {water.low.stools < 5 || water.ok.stools < 5 ? ' Too few stools in one group to read much into it yet.' : ' A pattern, not proof.'}
              </P>
            </>
          )}
        </Card>
      )}

      {onOff && (
        <Card>
          <H2>Pulse ON vs OFF days</H2>
          <Row gap={3}>
            <Stat
              label="ON days"
              value={onOff.on.avgBristol?.toFixed(1) ?? '—'}
              sub={`${onOff.on.count} stools · ${pct(onOff.on.offRate)} off`}
            />
            <Stat
              label="OFF days"
              value={onOff.off.avgBristol?.toFixed(1) ?? '—'}
              sub={`${onOff.off.count} stools · ${pct(onOff.off.offRate)} off`}
            />
          </Row>
          <P sub small>
            Average Bristol type. Looser stools on ON days can be antimicrobial or die-off related — note it for your clinician.
          </P>
        </Card>
      )}

      <Card>
        <H2>Before vs after starting a supplement</H2>
        <P sub small>
          2 weeks before vs 2 weeks after each start date (last 4 months).
        </P>
        {starts.length === 0 ? (
          <Empty text="Not enough data around any start date yet." />
        ) : (
          starts.map((b) => {
            const sup = s.supplements.find((x) => x.id === b.supplementId);
            return (
              <View key={b.supplementId} style={{ marginBottom: 8 }}>
                <Text style={{ color: colors.ink, fontWeight: '600' }}>
                  {sup?.name ?? b.supplementId} · {formatDay(b.startDate, false)}
                </Text>
                <P sub small>
                  Bristol {b.before.avgBristol?.toFixed(1) ?? '—'} → {b.after.avgBristol?.toFixed(1) ?? '—'} · off {pct(b.before.offRate)} →{' '}
                  {pct(b.after.offRate)} · mood {b.before.avgMood?.toFixed(1) ?? '—'} → {b.after.avgMood?.toFixed(1) ?? '—'}
                </P>
              </View>
            );
          })
        )}
      </Card>
    </Screen>
  );
}
