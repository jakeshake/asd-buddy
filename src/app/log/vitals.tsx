import { PLAY } from '../../edition';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, DateTimeField, Field, Half, Label, NumberField, P, Row, Screen, Segmented } from '../../components/ui';
import { VitalsEntry } from '../../types';
import { uid } from '../../lib/dates';
import { useStore } from '../../store';

export default function VitalsForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.vitals.find((x) => x.id === id));
  const upsert = useStore((s) => s.upsert);
  const remove = useStore((s) => s.remove);
  const setProfile = useStore((s) => s.setProfile);
  const latestTs = useStore((s) => s.vitals.filter((v) => v.weightLb).reduce((m, v) => (v.ts > m ? v.ts : m), ''));

  const [ts, setTs] = useState(existing ? new Date(existing.ts) : new Date());
  const [weightLb, setWeight] = useState(existing?.weightLb);
  const [heightIn, setHeight] = useState(existing?.heightIn);
  const [tempF, setTemp] = useState(existing?.tempF);
  const [heartRate, setHr] = useState(existing?.heartRate);
  const [spo2, setSpo2] = useState(existing?.spo2);
  const [systolic, setSys] = useState(existing?.systolic);
  const [diastolic, setDia] = useState(existing?.diastolic);
  const [waterOz, setWater] = useState(existing?.waterOz);
  const [compliance, setCompliance] = useState<VitalsEntry['compliance']>(existing?.compliance);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const any = [weightLb, heightIn, tempF, heartRate, spo2, systolic, diastolic, waterOz].some((v) => v !== undefined);

  return (
    <Screen>
      <DateTimeField label="When" value={ts} onChange={setTs} />
      <Label>Blood pressure</Label>
      <Row gap={3}>
        <Half>
          <NumberField label="Systolic (mmHg)" value={systolic} onChange={setSys} decimals={false} />
        </Half>
        <Half>
          <NumberField label="Diastolic (mmHg)" value={diastolic} onChange={setDia} decimals={false} />
        </Half>
      </Row>
      <Label>How cooperative was the reading?</Label>
      <Segmented
        value={compliance ?? 'full'}
        onChange={setCompliance}
        options={[
          { value: 'full', label: 'Calm / still' },
          { value: 'partial', label: 'Some wiggling' },
          { value: 'none', label: 'Upset' },
        ]}
      />
      <Row gap={3}>
        <Half>
          <NumberField label="Weight (lb)" value={weightLb} onChange={setWeight} />
        </Half>
        <Half>
          <NumberField label="Height (in)" value={heightIn} onChange={setHeight} />
        </Half>
      </Row>
      <Row gap={3}>
        <Half>
          <NumberField label="Temp (°F)" value={tempF} onChange={setTemp} />
        </Half>
        <Half>
          <NumberField label="Heart rate (bpm)" value={heartRate} onChange={setHr} decimals={false} />
        </Half>
      </Row>
      <Row gap={3}>
        <Half>
          <NumberField label="SpO₂ (%)" value={spo2} onChange={setSpo2} decimals={false} />
        </Half>
        <Half>
          {existing?.waterOz !== undefined ? <NumberField label="Water today (oz)" value={waterOz} onChange={setWater} /> : null}
        </Half>
      </Row>
      <P sub small>
        {PLAY ? 'A new weight also updates the profile weight used for reference values.' : 'A new weight also updates the profile weight used for mg/kg supplement ranges.'}
      </P>
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
      <Button
        title={existing ? 'Save changes' : 'Save'}
        disabled={!any}
        onPress={() => {
          const iso = ts.toISOString();
          upsert('vitals', {
            id: existing?.id ?? uid(),
            ts: iso,
            weightLb,
            heightIn,
            tempF,
            heartRate,
            spo2,
            systolic,
            diastolic,
            waterOz,
            compliance: systolic || diastolic || heartRate ? (compliance ?? 'full') : undefined,
            notes: notes.trim() || undefined,
          });
          if (weightLb && iso >= latestTs) setProfile({ weightLb });
          router.back();
        }}
      />
      {existing && (
        <Button
          kind="danger"
          title="Delete"
          onPress={() => {
            remove('vitals', existing.id);
            router.back();
          }}
        />
      )}
    </Screen>
  );
}
