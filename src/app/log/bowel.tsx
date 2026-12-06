import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { Button, Card, Chip, DateTimeField, Field, Label, P, Row, Screen, Segmented } from '../../components/ui';
import { ConstipationFactors } from '../../components/Hydration';
import { BRISTOL } from '../../data/labels';
import { CONSTIPATION_SHORT, CONSTIPATION_TIPS, CONSTIPATION_TITLE } from '../../lib/bowelAlert';
import { emo } from '../../components/Icon';
import { uid } from '../../lib/dates';
import { useStore } from '../../store';
import { colors, space } from '../../theme';
import { BowelEntry, StoolColor, StoolFlag, StoolSize } from '../../types';

const COLORS: { value: StoolColor; label: string; swatch: string }[] = [
  { value: 'brown', label: 'Brown', swatch: '#7B4B2A' },
  { value: 'yellow', label: 'Yellow', swatch: '#D8B43C' },
  { value: 'green', label: 'Green', swatch: '#5E7F3A' },
  { value: 'pale', label: 'Pale / clay', swatch: '#CFC6B4' },
  { value: 'black', label: 'Black', swatch: '#222' },
  { value: 'red', label: 'Red streaks', swatch: '#A3322A' },
  { value: 'other', label: 'Other', swatch: '#999' },
];

const FLAGS: { value: StoolFlag; label: string }[] = [
  { value: 'mucus', label: 'Mucus' },
  { value: 'undigested', label: 'Undigested food' },
  { value: 'greasy', label: 'Greasy / floats' },
  { value: 'foulOdor', label: 'Very foul smell' },
  { value: 'straining', label: 'Straining' },
  { value: 'pain', label: 'Pain' },
  { value: 'accident', label: 'Accident' },
];

export default function BowelForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.bowel.find((b) => b.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);

  const { leak } = useLocalSearchParams<{ leak?: string }>();
  const [kind, setKind] = useState<'stool' | 'leak'>(existing?.kind ?? (leak ? 'leak' : 'stool'));
  const [severity, setSeverity] = useState(existing?.severity ?? 2);
  const [ts, setTs] = useState(existing ? new Date(existing.ts) : new Date());
  const [bristol, setBristol] = useState<BowelEntry['bristol']>(existing?.bristol ?? 4);
  const [color, setColor] = useState<StoolColor>(existing?.color ?? 'brown');
  const [size, setSize] = useState<StoolSize>(existing?.size ?? 'medium');
  const [flags, setFlags] = useState<StoolFlag[]>(existing?.flags ?? []);
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const save = () => {
    const base = { id: existing?.id ?? uid(), ts: ts.toISOString(), notes: notes.trim() || undefined };
    upsert(
      'bowel',
      kind === 'leak'
        ? { ...base, kind, severity, bristol: 7, color, size: 'small', flags: flags.filter((f) => f === 'accident' || f === 'mucus') }
        : { ...base, kind, bristol, color, size, flags },
    );
    if (kind === 'stool' && bristol <= 2) {
      Alert.alert(CONSTIPATION_TITLE, CONSTIPATION_SHORT.join('\n\n'));
    }
    router.back();
  };

  return (
    <Screen>
      <Segmented
        value={kind}
        onChange={setKind}
        color={colors.gut}
        options={[
          { value: 'stool', label: `${emo('💩')}Stool` },
          { value: 'leak', label: `${emo('💨')}Leak / wet fart` },
        ]}
      />
      <DateTimeField label="When" value={ts} onChange={setTs} />
      {kind === 'leak' ? (
        <>
          <Label>How much?</Label>
          <Segmented
            value={severity}
            onChange={setSeverity}
            color={colors.gut}
            options={[
              { value: 1, label: 'Trace' },
              { value: 2, label: 'Small' },
              { value: 3, label: 'Medium' },
              { value: 4, label: 'Large' },
              { value: 5, label: 'Blowout' },
            ]}
          />
          <P sub small>
            A leak right after hard stools (Bristol 1–2) can mean overflow around stool that's stuck, not true diarrhea. The Today screen
            flags this pattern.
          </P>
        </>
      ) : (
        <>
          <Label>Bristol stool type</Label>
          <View style={{ gap: space(1.5) }}>
            {BRISTOL.map((b) => {
              const sel = bristol === b.n;
              return (
                <Pressable
                  key={b.n}
                  onPress={() => setBristol(b.n as BowelEntry['bristol'])}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space(3),
                    padding: space(3),
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: sel ? colors.gut : colors.line,
                    backgroundColor: sel ? colors.gutSoft : colors.card,
                  }}
                >
                  <Text style={{ fontSize: 18, fontWeight: '700', width: 22, color: colors.gut }}>{b.n}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.ink, fontWeight: sel ? '700' : '400' }}>{b.title}</Text>
                    <Text style={{ color: colors.sub, fontSize: 12 }}>{b.hint}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          {bristol <= 2 && (
            <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
              <Text style={{ color: colors.ink, fontWeight: '700' }}>{CONSTIPATION_TITLE}</Text>
              {CONSTIPATION_TIPS.map((t) => (
                <Text key={t} style={{ color: colors.ink, lineHeight: 20 }}>
                  • {t}
                </Text>
              ))}
              <ConstipationFactors />
            </Card>
          )}
          <Label>Color</Label>
          <Row wrap gap={2}>
            {COLORS.map((c) => (
              <Chip key={c.value} label={`● ${c.label}`} selected={color === c.value} onPress={() => setColor(c.value)} color={c.swatch} />
            ))}
          </Row>
          {(color === 'black' || color === 'red' || color === 'pale') && (
            <Card style={{ backgroundColor: colors.dangerSoft, borderColor: colors.dangerSoft }}>
              <Text style={{ color: colors.danger }}>
                Black, red or pale/white stools can be a sign of bleeding or a liver/bile problem (iron, bismuth and some foods can also
                change color). Call your child's doctor if you're unsure.
              </Text>
            </Card>
          )}
          <Label>Size</Label>
          <Segmented
            value={size}
            onChange={setSize}
            color={colors.gut}
            options={[
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
            ]}
          />
        </>
      )}
      {kind === 'stool' && (
        <>
          <Label>Anything else?</Label>
          <Row wrap gap={2}>
            {FLAGS.map((f) => (
              <Chip
                key={f.value}
                label={f.label}
                color={colors.gut}
                selected={flags.includes(f.value)}
                onPress={() => setFlags(flags.includes(f.value) ? flags.filter((x) => x !== f.value) : [...flags, f.value])}
              />
            ))}
          </Row>
        </>
      )}
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Anything unusual today?" />
      <Button title={existing ? 'Save changes' : 'Save'} onPress={save} />
      {existing && (
        <Button
          kind="danger"
          title="Delete"
          onPress={() => {
            remove('bowel', existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}
