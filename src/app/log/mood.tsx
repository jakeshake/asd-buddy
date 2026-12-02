import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Button, Chip, DateTimeField, Field, Label, Row, Screen } from '../../components/ui';
import { CHECKIN_TAGS, MOODS } from '../../data/labels';
import { toISODate, uid } from '../../lib/dates';
import { useStore } from '../../store';
import { colors, space } from '../../theme';
import { CheckInEntry, CheckInTag } from '../../types';

export default function CheckInForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const checkIns = useStore((s) => s.checkIns);
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  // one check-in per day: editing today's if it exists
  const existing = checkIns.find((c) => c.id === id) ?? (!id ? checkIns.find((c) => c.date === toISODate()) : undefined);

  const [date, setDate] = useState(existing ? new Date(existing.date + 'T12:00:00') : new Date());
  const [mood, setMood] = useState<CheckInEntry['mood']>(existing?.mood ?? 3);
  const [tags, setTags] = useState<CheckInTag[]>(existing?.tags ?? []);
  const [notes, setNotes] = useState(existing?.notes ?? '');

  return (
    <Screen>
      <DateTimeField label="Day" value={date} onChange={setDate} mode="date" />
      <Label>Overall mood</Label>
      <Row gap={2} style={{ justifyContent: 'space-between' }}>
        {MOODS.map((m, i) => (
          <Pressable
            key={m}
            onPress={() => setMood((i + 1) as CheckInEntry['mood'])}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: space(2),
              borderRadius: 12,
              backgroundColor: mood === i + 1 ? colors.primarySoft : colors.card,
              borderWidth: 1,
              borderColor: mood === i + 1 ? colors.primary : colors.line,
            }}
          >
            <Text style={{ fontSize: 28 }}>{m}</Text>
          </Pressable>
        ))}
      </Row>
      <Label>What did you notice?</Label>
      <Row wrap gap={2}>
        {CHECKIN_TAGS.map((t) => (
          <Chip
            key={t.value}
            label={t.label}
            color={t.good ? colors.primary : colors.accent}
            selected={tags.includes(t.value)}
            onPress={() => setTags(tags.includes(t.value) ? tags.filter((x) => x !== t.value) : [...tags, t.value])}
          />
        ))}
      </Row>
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="New words, wins, tough moments…" />
      <Button
        title={existing ? 'Save changes' : 'Save'}
        onPress={() => {
          upsert('checkIns', { id: existing?.id ?? uid(), date: toISODate(date), mood, tags, notes: notes.trim() || undefined });
          router.back();
        }}
      />
      {existing && (
        <Button
          kind="danger"
          title="Delete"
          onPress={() => {
            remove('checkIns', existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}
