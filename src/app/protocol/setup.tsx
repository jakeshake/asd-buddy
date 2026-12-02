import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { NeedsList, TypicalDay, WeekRoadmap, WeightNote } from '../../components/ProtocolPlan';
import { Button, Card, Chip, DateTimeField, H2, P, Progress, Row, Screen } from '../../components/ui';
import { addDays, formatDay, toISODate } from '../../lib/dates';
import { childWeight } from '../../lib/dosing';
import { DEFAULT_ANCHORS, toHHMM, toMin, withLength } from '../../lib/protocolEngine';
import { useStore } from '../../store';
import { colors, space } from '../../theme';
import { ScheduleAnchors } from '../../types';

const STEPS = ['Length & start', 'What you need', 'Week by week', 'Your day', 'Start'];

const toDate = (hhmm: string) => {
  const d = new Date();
  d.setHours(Math.floor(toMin(hhmm) / 60), toMin(hhmm) % 60, 0, 0);
  return d;
};
const fromDate = (d: Date) => toHHMM(d.getHours() * 60 + d.getMinutes());

export default function ProtocolSetup() {
  const { templateId } = useLocalSearchParams<{ templateId?: string }>();
  const templates = useStore((s) => s.templates);
  const profile = useStore((s) => s.profile);
  const startRun = useStore((s) => s.startRun);
  const activeRunId = useStore((s) => s.activeRunId);
  const [tid, setTid] = useState(templateId ?? templates[0]?.id);
  const t = templates.find((x) => x.id === tid);
  const [step, setStep] = useState(0);
  const [start, setStart] = useState(new Date());
  const [weeks, setWeeks] = useState(t?.defaultWeeks ?? 10);
  const [anchors, setAnchors] = useState<ScheduleAnchors>(DEFAULT_ANCHORS);
  const [agreed, setAgreed] = useState(false);
  if (!t) return null;
  const tpl = withLength(t, weeks);
  const w = childWeight(profile);
  const startISO = toISODate(start);
  const options = t.lengthOptions ?? [weeks];
  const last = step === STEPS.length - 1;

  return (
    <Screen>
      <View style={{ gap: space(1) }}>
        <Text style={{ color: colors.sub, fontSize: 13 }}>
          Step {step + 1} of {STEPS.length} · {STEPS[step]}
        </Text>
        <Progress pct={((step + 1) / STEPS.length) * 100} />
      </View>

      {step === 0 && (
        <>
          {templates.length > 1 && (
            <Row wrap gap={2}>
              {templates.map((x) => (
                <Chip key={x.id} label={x.shortName} selected={x.id === tid} onPress={() => setTid(x.id)} />
              ))}
            </Row>
          )}
          <H2>{t.name}</H2>
          <P sub>{t.description}</P>
          <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
            <P>{t.caution}</P>
          </Card>
          <Card>
            <H2>How long?</H2>
            <Row wrap gap={2}>
              {options.map((n) => (
                <Chip key={n} label={`${n} weeks`} selected={n === weeks} onPress={() => setWeeks(n)} />
              ))}
            </Row>
            <P small sub>
              {t.lengthNotes?.[weeks] ??
                'The pulse continues to the end of the course, with the final assessment in the last week. You can change the length later from the plan screen.'}
            </P>
          </Card>
          <DateTimeField label="Start date" value={start} onChange={setStart} mode="date" />
          <P sub small>
            {weeks} weeks · {formatDay(startISO, false)} → {formatDay(addDays(startISO, weeks * 7 - 1))}
          </P>
          <WeightNote lb={w.lb} estimated={w.estimated} assumed={w.assumed} />
          <Button kind="ghost" small title="Edit child profile (weight, age)" onPress={() => router.push('/profile')} />
        </>
      )}

      {step === 1 && (
        <>
          <H2>Everything you need for {weeks} weeks</H2>
          <WeightNote lb={w.lb} estimated={w.estimated} assumed={w.assumed} />
          <Card>
            <NeedsList template={tpl} weightLb={w.lb} />
          </Card>
          <P sub small>
            Totals are what you will use at these doses, so you can see how much to buy. Check the strength on each label (for example mg per capsule) and
            confirm the doses with your clinician first.
          </P>
        </>
      )}

      {step === 2 && (
        <>
          <H2>The plan, week by week</H2>
          <Card>
            <WeekRoadmap template={tpl} weightLb={w.lb} />
          </Card>
          {tpl.spacingRules.length > 0 && (
            <Card>
              <H2>Spacing rules</H2>
              {tpl.spacingRules.map((r) => (
                <P key={r} small>
                  • {r}
                </P>
              ))}
            </Card>
          )}
        </>
      )}

      {step === 3 && (
        <>
          <H2>Build your day</H2>
          <P sub small>
            Set three times and the whole day is spaced out from them — the binder is kept 2 hours from antimicrobials and vitamins. The app also moves the
            binder reminder later if a dose is given late.
          </P>
          <Card>
            <DateTimeField label="Wake-up (first empty-stomach dose)" value={toDate(anchors.wake)} onChange={(d) => setAnchors({ ...anchors, wake: fromDate(d) })} mode="time" />
            <DateTimeField label="Evening doses start (before dinner)" value={toDate(anchors.eve)} onChange={(d) => setAnchors({ ...anchors, eve: fromDate(d) })} mode="time" />
            <DateTimeField label="Bedtime" value={toDate(anchors.bed)} onChange={(d) => setAnchors({ ...anchors, bed: fromDate(d) })} mode="time" />
          </Card>
          <Card>
            <TypicalDay template={tpl} anchors={anchors} weightLb={w.lb} />
          </Card>
        </>
      )}

      {step === 4 && (
        <>
          <H2>Ready to start</H2>
          <Card>
            <P>
              {weeks} weeks from {formatDay(startISO)}. Doses scaled for {w.lb} lb. Day starts {anchors.wake}, evening doses {anchors.eve}, bedtime {anchors.bed}.
            </P>
            <P sub small>
              After you start you get a daily checklist with the time each dose was given, a "next up" card, a weekly schedule and optional reminders.
            </P>
          </Card>
          <Chip
            label={agreed ? '✓ Doses reviewed with our clinician' : 'Tap to confirm doses were reviewed with your clinician'}
            selected={agreed}
            onPress={() => setAgreed(!agreed)}
          />
          {activeRunId && (
            <P sub small>
              Starting this will replace the protocol that's running now (its history is kept).
            </P>
          )}
        </>
      )}

      <Row gap={2}>
        {step > 0 && <Button kind="secondary" title="Back" onPress={() => setStep(step - 1)} style={{ flex: 1 }} />}
        {!last ? (
          <Button title="Next" onPress={() => setStep(step + 1)} style={{ flex: 2 }} />
        ) : (
          <Button
            title="Start protocol"
            disabled={!agreed}
            style={{ flex: 2 }}
            onPress={() => {
              startRun(t.id, startISO, { weeks, anchors });
              router.replace('/protocol');
            }}
          />
        )}
      </Row>
    </Screen>
  );
}
