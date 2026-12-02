import { APP_NAME, PLAY } from '../edition';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Field, H1, H2, P, Screen } from '../components/ui';
import { useStore } from '../store';
import { colors } from '../theme';

export default function Welcome() {
  const accept = useStore((s) => s.acceptDisclaimer);
  const setProfile = useStore((s) => s.setProfile);
  const [name, setName] = useState(useStore.getState().profile.name);

  return (
    <Screen>
      <View style={{ height: 40 }} />
      <H1>{APP_NAME}</H1>
      <P sub>
        {PLAY
          ? "A private, on-device log for your child's sleep, vitals, bowel movements, food, supplements and developmental milestones — built by a parent, for parents."
          : "A private, on-device log for your child's sleep, vitals, gut health, nutrition and supplement protocols — built by a parent, for parents."}
      </P>
      <Card>
        <H2>Your data stays on this phone</H2>
        <P sub>There are no accounts and nothing is uploaded. Use Backup &amp; export to save a copy or move to a new phone.</P>
      </Card>
      <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
        <H2>{PLAY ? 'A tracker, not medical advice' : 'Not medical advice'}</H2>
        {PLAY ? (
          <P>
            {APP_NAME} is a personal log. It is not a medical device and does not diagnose, treat, cure or prevent any condition, and it never tells you what to give or how much. Every
            amount is one you type in. Talk with your child's doctor or another qualified clinician before starting, stopping or changing anything.
          </P>
        ) : (
          <P>
            The supplement library and the example Clostridia protocol come from one family's practitioner-guided plan. They are examples only. Talk with your child's doctor before starting,
            stopping or changing any supplement or protocol, and edit doses to match what they prescribe.
          </P>
        )}
      </Card>
      {PLAY && <Button kind="ghost" small title="Privacy policy" onPress={() => router.push('/privacy')} />}
      <Field label="Child's first name (optional)" value={name} onChangeText={setName} placeholder="e.g. Sam" />
      <Button
        title="I understand — get started"
        onPress={() => {
          setProfile({ name: name.trim() });
          accept();
          router.replace('/');
        }}
      />
    </Screen>
  );
}
