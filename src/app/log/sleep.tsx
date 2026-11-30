import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Button, Card, DateTimeField, Field, Half, Label, Row, Screen, Segmented, Stepper } from '../../components/ui';
import { toISODate, uid } from '../../lib/dates';
import { sleepHours } from '../../lib/insights';
import { useStore } from '../../store';
import { colors } from '../../theme';
import { SleepEntry } from '../../types';

function defaultTimes() {
  const bed = new Date();
  bed.setDate(bed.getDate() - 1);
  bed.setHours(19, 30, 0, 0);
  const wake = new Date();
  wake.setHours(6, 30, 0, 0);
  return { bed, wake };
}

export default function SleepForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.sleep.find((x) => x.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const d = defaultTimes();

  const [bed, setBed] = useState(existing ? new Date(existing.bedtime) : d.bed);
  const [wake, setWake] = useState(existing ? new Date(existing.wakeTime) : d.wake);
  const [wakings, setWakings] = useState(existing?.wakings ?? 0);
  const [minutesAwake, setMinutesAwake] = useState(existing?.minutesAwake ?? 0);
  const [nap, setNap] = useState(existing?.napMinutes ?? 0);
  const [quality, setQuality] = useState<SleepEntry['quality']>(existing?.quality ?? 3);
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const draft: SleepEntry = {
    id: existing?.id ?? uid(),
    night: toISODate(bed),
    bedtime: bed.toISOString(),
    wakeTime: wake.toISOString(),
    wakings,
    minutesAwake,
    napMinutes: nap || undefined,
    quality,
    notes: notes.trim() || undefined,
  };
  const hours = sleepHours(draft);
  const valid = wake > bed && hours < 20;

  return (
    <Screen>
      <DateTimeField label="Went to sleep" value={bed} onChange={setBed} />
      <DateTimeField label="Woke up" value={wake} onChange={setWake} />
      <Card>
        <Text style={{ fontSize: 28, fontWeight: '700', color: valid ? colors.sleep : colors.danger }}>
          {valid ? `${hours.toFixed(1)} h asleep` : 'Check the times'}
        </Text>
      </Card>
      <Row gap={3}>
        <Half>
          <Stepper label="Night wakings" value={wakings} onChange={setWakings} max={20} />
        </Half>
        <Half>
          <Stepper label="Awake (×10 min)" value={Math.round(minutesAwake / 10)} onChange={(v) => setMinutesAwake(v * 10)} max={36} />
        </Half>
      </Row>
      <Stepper label="Nap (×15 min)" value={Math.round(nap / 15)} onChange={(v) => setNap(v * 15)} max={16} />
      <Label>How was the night?</Label>
      <Segmented
        value={quality}
        onChange={setQuality}
        color={colors.sleep}
        options={[
          { value: 1, label: 'Rough' },
          { value: 2, label: 'Poor' },
          { value: 3, label: 'OK' },
          { value: 4, label: 'Good' },
          { value: 5, label: 'Great' },
        ]}
      />
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Night terrors, laughing fits, early waking…" />
      <Button
        title={existing ? 'Save changes' : 'Save'}
        disabled={!valid}
        onPress={() => {
          upsert('sleep', draft);
          router.back();
        }}
      />
      {existing && (
        <Button
          kind="danger"
          title="Delete"
          onPress={() => {
            remove('sleep', existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}
