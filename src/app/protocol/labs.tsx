import { PLAY } from '../../edition';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { Bars, Button, Card, DateTimeField, Empty, Field, H2, NumberField, P, Row, Screen } from '../../components/ui';
import { formatDay, toISODate, uid } from '../../lib/dates';
import { activeRun, useStore } from '../../store';
import { colors } from '../../theme';
import { LabMarker } from '../../types';

export default function Labs() {
  const s = useStore();
  const a = activeRun(s);
  const markers: LabMarker[] = a?.template.labMarkers ?? s.templates[0]?.labMarkers ?? [];
  const [date, setDate] = useState(new Date());
  const [values, setValues] = useState<Record<string, number | undefined>>({});
  const [notes, setNotes] = useState('');
  const labs = [...s.labs].sort((x, y) => x.date.localeCompare(y.date));

  const save = () => {
    const clean = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined)) as Record<string, number>;
    if (!Object.keys(clean).length) return;
    s.upsert('labs', { id: uid(), date: toISODate(date), values: clean, notes: notes.trim() || undefined });
    setValues({});
    setNotes('');
  };

  return (
    <Screen>
      <P sub>{PLAY ? 'Keep a record of results from tests your child’s clinician ordered, so you can see them side by side over time.' : 'Record organic acid test (OAT) results to see whether markers are coming down over the protocol.'}</P>
      {markers.map((m) => {
        const series = labs.filter((l) => l.values[m.key] !== undefined);
        if (!series.length) return null;
        return (
          <Card key={m.key}>
            <H2>{m.name}</H2>
            <Bars
              data={series.map((l) => ({ label: formatDay(l.date, false), value: l.values[m.key] }))}
              color={colors.accent}
              format={(v) => v.toFixed(0)}
            />
            {series.length > 1 && (
              <P sub small>
                {(() => {
                  const first = series[0].values[m.key];
                  const last = series[series.length - 1].values[m.key];
                  const pct = first ? Math.round(((last - first) / first) * 100) : 0;
                  return `${pct <= 0 ? '↓' : '↑'} ${Math.abs(pct)}% since ${formatDay(series[0].date, false)}`;
                })()}
              </P>
            )}
            {m.note && !PLAY ? (
              <P sub small>
                {m.note}
              </P>
            ) : null}
          </Card>
        );
      })}

      <Card>
        <H2>Add a result</H2>
        <DateTimeField label="Sample date" value={date} onChange={setDate} mode="date" />
        {markers.map((m) => (
          <NumberField
            key={m.key}
            label={`${m.name}${m.unit ? ` (${m.unit})` : ''}`}
            value={values[m.key]}
            onChange={(v) => setValues({ ...values, [m.key]: v })}
          />
        ))}
        <Field
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Lab name, reference range, what the doctor said…"
        />
        <Button title="Save result" onPress={save} />
      </Card>

      <H2>All results</H2>
      {labs.length === 0 && <Empty text="No results yet." />}
      {[...labs].reverse().map((l) => (
        <Card key={l.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700', color: colors.ink }}>{formatDay(l.date)}</Text>
            <Button
              small
              kind="ghost"
              title="Delete"
              onPress={() =>
                Alert.alert('Delete result?', undefined, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => s.remove('labs', l.id) },
                ])
              }
            />
          </Row>
          <View>
            {Object.entries(l.values).map(([k, v]) => (
              <P key={k} small>
                {markers.find((m) => m.key === k)?.name ?? k}: {v}
              </P>
            ))}
            {l.notes ? (
              <P sub small>
                {l.notes}
              </P>
            ) : null}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
