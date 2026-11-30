import { router } from 'expo-router';
import { useState } from 'react';
import { Button, DateTimeField, Field, NumberField, P, Screen } from '../components/ui';
import { ageGroupFor } from '../data/nutrients';
import { toISODate } from '../lib/dates';
import { useStore } from '../store';

export default function Profile() {
  const profile = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);
  const [name, setName] = useState(profile.name);
  const [birth, setBirth] = useState(profile.birthDate ? new Date(profile.birthDate + 'T12:00:00') : undefined);
  const [weight, setWeight] = useState(profile.weightLb);
  const [notes, setNotes] = useState(profile.notes ?? '');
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
        Birth date sets the age group used for daily nutrient needs ({ageGroupFor(birth ? toISODate(birth) : undefined)} years).
      </P>
      <NumberField label="Weight (lb)" value={weight} onChange={setWeight} />
      <P sub small>
        Used to calculate mg/kg ranges in the supplement library. Logging a weight under Vitals updates this.
      </P>
      <NumberField label="Nightly sleep goal (hours)" value={goal} onChange={setGoal} />
      <P sub small>
        Ages 3–5 typically need 10–13 h per 24 h including naps; 6–12 need 9–12 h (AASM).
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
            sleepGoalH: goal,
            notes: notes.trim() || undefined,
          });
          router.back();
        }}
      />
    </Screen>
  );
}
