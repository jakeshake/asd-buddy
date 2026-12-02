import { PLAY } from '../edition';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { RegimenChecklist } from '../components/RegimenChecklist';
import { Button, Card, Field, H2, P, Pill, Row, Screen } from '../components/ui';
import { formatDay, toISODate } from '../lib/dates';
import { regimenToday } from '../lib/regimen';
import { useStore } from '../store';
import { colors } from '../theme';

export default function Regimen() {
  const s = useStore();
  const today = toISODate();
  const [editing, setEditing] = useState<string | null>(null);
  const [override, setOverride] = useState('');
  const items = s.regimen
    .map((r) => ({ r, sup: s.supplements.find((x) => x.id === r.supplementId) }))
    .filter((x): x is { r: typeof x.r; sup: NonNullable<typeof x.sup> } => !!x.sup)
    .sort((a, b) => Number(b.r.active) - Number(a.r.active) || a.sup.name.localeCompare(b.sup.name));

  return (
    <Screen>
      <Card>
        <H2>Today</H2>
        <RegimenChecklist date={today} />
      </Card>
      <H2 right={<Button small title="+ Add" onPress={() => router.push('/supplements')} />}>Your supplements</H2>
      <P sub small>
        {PLAY ? 'Add what your child takes and type the amount your clinician or the product label directs.' : 'Supplements with a titration table step up automatically each week from their start date.'}
      </P>
      {items.map(({ r, sup }) => {
        const t = regimenToday(r, sup, today, s.profile.weightLb);
        return (
          <Card key={sup.id} style={{ opacity: r.active ? 1 : 0.55 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text
                style={{ fontWeight: '700', color: colors.ink, flex: 1 }}
                onPress={() => router.push({ pathname: '/supplements/[id]', params: { id: sup.id } })}
              >
                {sup.name}
              </Text>
              {!r.active ? (
                <Pill text="Stopped" color={colors.sub} bg={colors.line} />
              ) : t.atTarget ? (
                <Pill text="At target" />
              ) : sup.titration.length ? (
                <Pill text={`Week ${t.week}`} color={colors.accent} bg={colors.accentSoft} />
              ) : null}
            </Row>
            <P sub small>
              Started {formatDay(r.startDate)}
            </P>
            {r.active && (t.am || t.pm) ? <P small>{[t.am && `AM: ${t.am}`, t.pm && `PM: ${t.pm}`].filter(Boolean).join('   ')}</P> : null}
            {t.total ? (
              <P sub small>
                {t.total}
              </P>
            ) : null}
            {editing === sup.id ? (
              <View style={{ gap: 8 }}>
                <Field
                  label={PLAY ? 'Amount you give (as directed)' : 'Custom dose (replaces the titration table)'}
                  value={override}
                  onChangeText={setOverride}
                  placeholder="e.g. 1 capsule AM"
                />
                <Row gap={2}>
                  <Button
                    small
                    title="Save"
                    onPress={() => {
                      s.setRegimen({ ...r, doseOverride: override.trim() || undefined });
                      setEditing(null);
                    }}
                  />
                  <Button small kind="ghost" title="Cancel" onPress={() => setEditing(null)} />
                </Row>
              </View>
            ) : (
              <Row gap={2} wrap>
                <Button
                  small
                  kind="secondary"
                  title="Set dose"
                  onPress={() => {
                    setOverride(r.doseOverride ?? '');
                    setEditing(sup.id);
                  }}
                />
                {r.active ? (
                  <Button small kind="ghost" title="Stop" onPress={() => s.setRegimen({ ...r, active: false })} />
                ) : (
                  <Button small kind="ghost" title="Resume" onPress={() => s.setRegimen({ ...r, active: true })} />
                )}
                <Button small kind="ghost" title="Remove" onPress={() => s.removeRegimen(sup.id)} />
              </Row>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
