import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { WeightNote } from '../../components/ProtocolPlan';
import { Button, Card, Check, Chip, DateTimeField, H2, NumberField, P, Pill, Row, Screen } from '../../components/ui';
import { addDays, daysBetween, formatClock, formatDay, parseISODate, toISODate } from '../../lib/dates';
import { childWeight } from '../../lib/dosing';
import { folinicDose, MG_PER_KG_OPTIONS, starterDrops } from '../../lib/folinic';
import { useStore } from '../../store';
import { colors, space } from '../../theme';

const Bullets = ({ items }: { items: string[] }) => (
  <View style={{ gap: space(1.5) }}>
    {items.map((t) => (
      <Text key={t} style={{ color: colors.ink, lineHeight: 20 }}>
        • {t}
      </Text>
    ))}
  </View>
);

export default function Folinic() {
  const s = useStore();
  const f = s.folinic;
  const w = childWeight(s.profile);
  const kg = w.lb / 2.20462;
  const dose = folinicDose(kg, f.mgPerKg, f.mcgPerDrop);
  const today = toISODate();
  const day = f.startDate ? daysBetween(f.startDate, today) + 1 : 0;
  const stage = day <= 0 ? 'notStarted' : day <= 7 ? 'starter' : 'full';

  const dayRows = Array.from({ length: 14 }, (_, i) => {
    const date = f.startDate ? addDays(f.startDate, i) : undefined;
    return { n: i + 1, date };
  });

  const doseCheck = (date: string, part: 'am' | 'pm', drops: number) => {
    const key = `${date}:${part}`;
    const at = f.given[key];
    return (
      <Check
        key={key}
        checked={!!at}
        onPress={() => s.markFolinic(key, at ? undefined : new Date().toISOString())}
        title={`${part === 'am' ? 'Morning' : 'Evening'}: ${drops} drop${drops === 1 ? '' : 's'}`}
        subtitle={at ? `Given ${formatClock(at)}` : undefined}
      />
    );
  };

  return (
    <Screen>
      <Card>
        <H2>Folinic acid calculator</H2>
        <P sub small>
          Folinic acid (leucovorin) can reach the brain through a different transporter than folic acid, which is why it is used when folate receptor antibodies
          block the usual route. Doses this high are prescribed — work with a clinician, and use this page to plan and keep track.
        </P>
        <WeightNote lb={w.lb} estimated={w.estimated} assumed={w.assumed} />
      </Card>

      <Card>
        <H2>Step 1 · Starter week (over-the-counter liquid)</H2>
        <P sub small>
          Start with 1 drop, then 2 drops the next day, then 3 drops, then 5 drops. Watch for behavior and bowel changes. If there are no concerns after the first
          week, move to the full protocol in week two.
        </P>
        {f.startDate ? (
          <DateTimeField mode="date" label="Start date" value={parseISODate(f.startDate)} onChange={(d) => s.setFolinic({ startDate: toISODate(d) })} />
        ) : (
          <Button title="Start today" onPress={() => s.setFolinic({ startDate: today })} />
        )}
      </Card>

      <Card>
        <H2>Step 2 · Full protocol</H2>
        <P sub small>
          Choose the daily amount per kilogram. It is split morning and evening because folinic acid only lasts about 6 hours.
        </P>
        <Row wrap gap={2}>
          {MG_PER_KG_OPTIONS.map((m) => (
            <Chip key={m} label={`${m.toFixed(1)} mg/kg`} selected={f.mgPerKg === m} onPress={() => s.setFolinic({ mgPerKg: m })} />
          ))}
        </Row>
        <View style={{ gap: space(1), paddingVertical: space(2) }}>
          <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700' }}>
            {dose.mgDay.toFixed(1)} mg/day · {dose.dropsDay} drops/day
          </Text>
          <P>
            Morning {dose.am} drops · Evening {dose.pm} drops
          </P>
          <P sub small>
            {w.lb} lb = {kg.toFixed(1)} kg × {f.mgPerKg} mg/kg. Drops = mg ÷ {(f.mcgPerDrop / 1000).toFixed(1)} mg per drop (rounded to a whole drop, about{' '}
            {dose.actualMgDay.toFixed(1)} mg/day).
          </P>
        </View>
        {dose.highDose && (
          <P small style={{ color: colors.danger }}>
            This is above 50 mg/day. Published protocols cap the total at roughly 50–100 mg/day divided; keep this under your prescriber’s direction.
          </P>
        )}
        <NumberField label="Drop strength (mcg per drop)" value={f.mcgPerDrop} onChange={(v) => s.setFolinic({ mcgPerDrop: v && v > 0 ? v : 400 })} />
        <P sub small>
          Most liquids are 400 mcg (0.4 mg) per drop — check your bottle. The usual blood-level target mentioned in protocols is about 4–7 mg/L, measured by your
          clinician.
        </P>
      </Card>

      <Card>
        <H2>Two-week checklist</H2>
        {!f.startDate ? (
          <P sub>Pick a start date above to get a day-by-day list.</P>
        ) : (
          dayRows.map(({ n, date }) => {
            if (!date) return null;
            const starter = n <= 7;
            const drops = starterDrops(n);
            return (
              <View key={date} style={{ paddingVertical: space(2), borderTopWidth: 1, borderColor: colors.line, gap: space(1) }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '600', color: colors.ink }}>
                    Day {n} · {formatDay(date)}
                  </Text>
                  <Pill text={starter ? 'Starter' : 'Full dose'} color={starter ? colors.primary : colors.accent} />
                </Row>
                {starter ? (
                  doseCheck(date, 'am', drops)
                ) : (
                  <>
                    {doseCheck(date, 'am', dose.am)}
                    {dose.pm > 0 && doseCheck(date, 'pm', dose.pm)}
                  </>
                )}
              </View>
            );
          })
        )}
        {f.startDate && stage !== 'notStarted' && (
          <P sub small>
            Today is day {day}. {stage === 'starter' ? 'Hold at 5 drops through day 7 unless you see a concern.' : 'Continue the full dose and keep watching for changes.'}
          </P>
        )}
      </Card>

      <Card>
        <H2>B12 matters</H2>
        <P sub small>
          High folate use needs enough B12 to go with it. Check B12 in Daily totals and ask your clinician which form (methyl-, hydroxo- or adenosylcobalamin) fits
          your child.
        </P>
      </Card>

      <Card>
        <H2>What to watch for</H2>
        <Bullets
          items={[
            'Give it 2–3 weeks. The main sign that extra folate was needed is more speech; better eye contact may follow.',
            'Early on, some children get hyperactive, irritable, have trouble sleeping or loose stools. Tell your clinician — the dose is often lowered or slowed.',
            'Keep notes in Milestones so you can see change over weeks instead of days.',
          ]}
        />
      </Card>

      <Card>
        <H2>Food rules during the protocol</H2>
        <Bullets
          items={[
            'Remove dairy while on folinic acid.',
            'Avoid foods and supplements with FOLIC acid (the synthetic form) — it can compete with folinic acid and block its use. Read labels: enriched flour, bread, pasta, rice, fortified cereals and many gluten-free mixes, snack bars and “fortified” plant milks.',
            'Folinic and methylfolate in a multivitamin or Spectrum Needs are different forms — count them in Daily totals.',
          ]}
        />
      </Card>

      <Card>
        <H2>Next stage: folate-transport support</H2>
        <P sub small>
          After the first stage is steady, parents often add supplements that help energy and transport in the brain. Discuss each with your clinician:
        </P>
        <Bullets
          items={[
            'CoQ10 (ubiquinol)',
            'A small dose of PQQ',
            'Vitamin D3 + K2',
            'Acetyl-L-carnitine (ALCAR)',
            'Butyrate',
            'Others in the Supplements list',
          ]}
        />
        <Row wrap gap={2}>
          <Button small kind="secondary" title="Open supplements" onPress={() => router.push('/regimen')} />
        </Row>
      </Card>

      <Card>
        <H2>Ask about FRAA testing</H2>
        <P sub small>
          Folate receptor alpha autoantibodies (FRAA) are the usual reason this protocol is tried. Ask your clinician about FRAA blood testing before or alongside
          starting, and about checking folate and B12 levels during it. A negative FRAA result can change the plan — for example, some families then limit methyl donors
          instead.
        </P>
      </Card>
    </Screen>
  );
}
