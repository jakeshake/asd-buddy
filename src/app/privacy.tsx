import { Text, View } from 'react-native';
import { Card, H1, H2, P, Screen } from '../components/ui';
import { APP_NAME } from '../edition';
import { colors, space } from '../theme';

const Bullets = ({ items }: { items: string[] }) => (
  <View style={{ gap: space(1.5) }}>
    {items.map((t) => (
      <Text key={t} style={{ color: colors.ink, lineHeight: 20 }}>
        • {t}
      </Text>
    ))}
  </View>
);

export default function Privacy() {
  return (
    <Screen>
      <H1>Privacy & disclaimer</H1>
      <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
        <H2>Not a medical device</H2>
        <P>
          {APP_NAME} is a personal tracking tool. It is not a medical device and does not diagnose, treat, cure or prevent any medical condition. It does not recommend what to give your child or how
          much — every amount is one you enter yourself. Always talk with your child's doctor or another qualified healthcare professional before starting, stopping or changing any supplement, food or
          routine, and in an emergency call your local emergency number.
        </P>
        <P sub small>
          Reference values shown next to your totals (for example the NIH Dietary Reference Intakes) are published general values for healthy people of a given age. They are not personal advice.
        </P>
      </Card>
      <Card>
        <H2>What the app stores</H2>
        <Bullets
          items={[
            'Everything you enter — your child’s first name, birth date, weight, sleep, vitals, bowel movements, food, supplements, milestones and notes — is saved only on this phone.',
            'There are no accounts, no servers, no advertising, no analytics and no tracking. The app does not send your data anywhere.',
            'If you use Backup & export, the file is created on your phone and handed to the app you pick (email, Drive, Files…). Where it goes after that is up to you.',
            'Uninstalling the app, or Backup & export → Erase all data, deletes everything.',
          ]}
        />
      </Card>
      <Card>
        <H2>Children</H2>
        <P sub>
          {APP_NAME} is for parents and caregivers (adults). It does not collect information from children and is not directed to children.
        </P>
      </Card>
      <Card>
        <H2>Permissions</H2>
        <P sub>The app asks for no special permissions. When you save a backup or CSV, Android’s own share sheet opens.</P>
      </Card>
      <P sub small>
        Questions: see the contact listed on the app’s Google Play page.
      </P>
    </Screen>
  );
}
