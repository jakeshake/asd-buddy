import { Text, View } from 'react-native';
import { Card, Empty, H2, P, Screen } from '../../components/ui';
import { formatTime12 } from '../../lib/dates';
import { childWeight } from '../../lib/dosing';
import { resolveAmount, resolveTime } from '../../lib/protocolEngine';
import { activeRun, useStore } from '../../store';
import { categoryColor, colors, space } from '../../theme';

export default function ProtocolGuide() {
  const s = useStore();
  const a = activeRun(s);
  const t = a?.template ?? s.templates[0];
  const w = childWeight(s.profile).lb;
  if (!t) return <Empty text="No protocol." />;
  return (
    <Screen>
      <H2>{t.name}</H2>
      <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
        <P small>{t.caution}</P>
      </Card>
      <Card>
        <H2>Spacing rules</H2>
        {t.spacingRules.map((r) => (
          <P key={r} small>
            • {r}
          </P>
        ))}
      </Card>
      <Card>
        <H2>How to give it</H2>
        {t.administrationNotes.map((r) => (
          <P key={r} small>
            • {r}
          </P>
        ))}
      </Card>
      {t.phases.map((p) => (
        <Card key={p.id}>
          <H2>
            Phase {p.label} · {p.startWeek === p.endWeek ? `Week ${p.startWeek}` : `Weeks ${p.startWeek}–${p.endWeek}`}
          </H2>
          <Text style={{ fontWeight: '600', color: colors.ink }}>{p.name}</Text>
          <P sub small>
            {p.summary}
          </P>
          {p.doses.map((d) => (
            <View key={d.id} style={{ flexDirection: 'row', gap: space(2), alignItems: 'flex-start' }}>
              <Text style={{ width: 70, color: colors.sub, fontSize: 13 }}>{formatTime12(resolveTime(d, a?.run.anchors))}</Text>
              <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: categoryColor[d.category] }} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.ink, fontSize: 14 }}>
                  {d.name} — {d.dosing?.ramp ? `${resolveAmount(d, d.dosing.ramp[0].fromDay, w)} → ${resolveAmount(d, 999, w)}` : d.titration ? d.titration.map((x) => x.amount).join(' → ') : resolveAmount(d, 999, w)}
                </Text>
                <Text style={{ color: colors.faint, fontSize: 12 }}>
                  {p.mode === 'pulse' ? (d.schedule === 'on' ? 'ON days only' : 'every day') : 'every day'}
                  {d.instructions ? ` · ${d.instructions}` : ''}
                </Text>
              </View>
            </View>
          ))}
        </Card>
      ))}
    </Screen>
  );
}
