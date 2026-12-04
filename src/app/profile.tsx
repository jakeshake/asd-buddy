import { PLAY } from '../edition';
import { router } from 'expo-router';
import { useState } from 'react';
import { Button, DateTimeField, Field, NumberField, P, Screen, Label, Segmented } from '../components/ui';
import { lifeStageFor, STAGE_LABEL } from '../data/nutrients';
import { toISODate } from '../lib/dates';
import { fluidGoal } from '../lib/hydration';
import { useStore } from '../store';

export default function Profile() {
  const profile = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);
  const [name, setName] = useState(profile.name);
  const [birth, setBirth] = useState(profile.birthDate ? new Date(profile.birthDate + 'T12:00:00') : undefined);
  const [weight, setWeight] = useState(profile.weightLb);
  const [notes, setNotes] = useState(profile.notes ?? '');
  const [sex, setSex] = useState<'male' | 'female' | undefined>(profile.sex);
  const [fluid, setFluid] = useState(profile.fluidGoalOz);
  const [goal, setGoal] = useState<number | undefined>(profile.sleepGoalH ?? 11);

  return (
    <Screen>
      <Field label="First name" value={name} onChangeText={setName} />
      {birth ? (
        <DateTimeField label="Birth date" value={birth} onChange={setBirth} mode="date" />
      ) : (
        <Button kind="secondary" title="Add birth date" onPress={() => setBirth(new Date(new Date().getFullYear() - 4, 0, 1))} />
      )}
      <P sub small>
        Birth date and sex set the reference values used for daily nutrient needs (now:{' '}
        {STAGE_LABEL[lifeStageFor(birth ? toISODate(birth) : undefined, sex)]}).
      </P>
      <Label>Sex (nutrient needs differ from age 9)</Label>
      <Segmented
        value={sex ?? 'unset'}
        onChange={(v) => setSex(v === 'unset' ? undefined : v)}
        options={[
          { value: 'male', label: 'Boy' },
          { value: 'female', label: 'Girl' },
          { value: 'unset', label: 'Not set' },
        ]}
      />
      <NumberField label="Weight (lb)" value={weight} onChange={setWeight} />
      <P sub small>
        {PLAY ? 'Used to pick the reference values shown in Daily totals. Logging a weight under Vitals updates this.' : 'Used for the protein RDA and the mg/kg ranges (carnitine, CoQ10, PQQ, folinic acid). Logging a weight under Vitals updates this.'}
      </P>
      <NumberField label="Nightly sleep goal (hours)" value={goal} onChange={setGoal} />
      <P sub small>
        Ages 3–5 typically need 10–13 h per 24 h including naps; 6–12 need 9–12 h (AASM).
      </P>
      <NumberField label="Daily drink goal (fl oz, optional)" value={fluid} onChange={setFluid} />
      <P sub small>
        Blank uses the typical amount for age{fluidGoal({ name: '', birthDate: birth ? toISODate(birth) : undefined, sex }) ? ` (${fluidGoal({ name: '', birthDate: birth ? toISODate(birth) : undefined, sex })} oz)` : ''}. Use your clinician’s number if you have one.
      </P>
      <Field
        label="Notes (diagnoses, allergies, diet)"
        value={notes}
        onChangeText={setNotes}
        multiline
        placeholder="e.g. dairy-free, gluten-free"
      />
      <Button
        title="Save"
        onPress={() => {
          setProfile({
            name: name.trim(),
            birthDate: birth ? toISODate(birth) : undefined,
            weightLb: weight,
            sex,
            sleepGoalH: goal,
            fluidGoalOz: fluid || undefined,
            notes: notes.trim() || undefined,
          });
          router.back();
        }}
      />
    </Screen>
  );
}
