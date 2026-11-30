import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Chip, DateTimeField, H2, P, Row, Screen } from '../../components/ui';
import { addDays, formatDay, toISODate } from '../../lib/dates';
import { useStore } from '../../store';
import { colors, space } from '../../theme';

export default function ProtocolSetup() {
  const { templateId } = useLocalSearchParams<{ templateId?: string }>();
  const templates = useStore((s) => s.templates);
  const startRun = useStore((s) => s.startRun);
  const activeRunId = useStore((s) => s.activeRunId);
  const [tid, setTid] = useState(templateId ?? templates[0]?.id);
  const [start, setStart] = useState(new Date());
  const [agreed, setAgreed] = useState(false);
  const t = templates.find((x) => x.id === tid);
  if (!t) return null;
  const startISO = toISODate(start);
  const weeks = Math.max(...t.phases.map((p) => p.endWeek));

  return (
    <Screen>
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
        <H2>Timeline</H2>
        {t.phases.map((p) => (
          <View key={p.id} style={{ flexDirection: 'row', gap: space(3) }}>
            <Text style={{ fontWeight: '700', color: colors.primary, width: 18 }}>{p.label}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600', color: colors.ink }}>
                {p.startWeek === p.endWeek ? `Week ${p.startWeek}` : `Weeks ${p.startWeek}–${p.endWeek}`} · {p.name}
              </Text>
              <Text style={{ color: colors.sub, fontSize: 13 }}>
                {formatDay(addDays(startISO, (p.startWeek - 1) * 7), false)} – {formatDay(addDays(startISO, p.endWeek * 7 - 1), false)}
                {p.mode === 'pulse' ? ` · ${p.pulse?.on} ON / ${p.pulse?.off} OFF` : ' · every day'}
              </Text>
            </View>
          </View>
        ))}
      </Card>
      <DateTimeField label="Start date" value={start} onChange={setStart} mode="date" />
      <P sub small>
        {weeks} weeks · ends {formatDay(addDays(startISO, weeks * 7 - 1))}
      </P>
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
      <Button
        title="Start protocol"
        disabled={!agreed}
        onPress={() => {
          startRun(t.id, startISO);
          router.replace('/protocol');
        }}
      />
    </Screen>
  );
}
