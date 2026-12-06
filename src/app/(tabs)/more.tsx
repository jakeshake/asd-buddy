import { APP_NAME, PLAY } from '../../edition';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Card, P, Screen } from '../../components/ui';
import { ageLabel } from '../../lib/dates';
import { useStore } from '../../store';
import { useLook } from '../../lib/look';
import { useSync } from '../../lib/sync';
import { Icon, IconName } from '../../components/Icon';
import { colors, look, THEMES } from '../../theme';

function SyncItem() {
  const { config, error } = useSync();
  const sub = !config ? 'Share one record between your phone and a server you host' : error ? `Not syncing: ${error}` : 'On · connected to your server';
  return <Item icon="sync" title="Home server sync" sub={sub} href="/sync" />;
}

const Item = ({ icon, title, sub, href }: { icon: IconName; title: string; sub: string; href: string }) => (
  <Card onPress={() => router.push(href)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    {look.icons === 'drawn' ? (
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={colors.primary} />
      </View>
    ) : (
      <Icon name={icon} size={24} />
    )}
    <View style={{ flex: 1 }}>
      <Text style={{ fontWeight: '600', color: colors.ink, fontSize: 16 }}>{title}</Text>
      <Text style={{ color: colors.sub, fontSize: 13 }}>{sub}</Text>
    </View>
    <Text style={{ color: colors.faint, fontSize: 20 }}>›</Text>
  </Card>
);

export default function More() {
  const lookId = useLook((s) => s.id);
  const profile = useStore((s) => s.profile);
  const age = ageLabel(profile.birthDate);
  return (
    <Screen>
      <Item
        icon="profile"
        title="Child profile"
        sub={[profile.name || 'Add name', age, profile.weightLb ? `${profile.weightLb} lb` : 'add weight for reference values']
          .filter(Boolean)
          .join(' · ')}
        href="/profile"
      />
      <Item icon="supplements" title="Daily supplements" sub={PLAY ? 'What your child takes each day, checked off as you go' : 'What you give each day, with automatic titration by week'} href="/regimen" />
      <Item icon="totals" title="Daily totals" sub={PLAY ? 'Vitamins and minerals from the products you log, next to published reference values' : 'Every vitamin and mineral for the day vs RDA and upper limits'} href="/totals" />
      <Item icon="library" title={PLAY ? 'Product library' : 'Supplement library'} sub={PLAY ? 'Product labels you can add to daily supplements and smoothies' : 'Products, titration tables, what to watch for'} href="/supplements" />
      <Item icon="search" title={PLAY ? 'Log patterns' : 'Gut insights'} sub={PLAY ? 'Which logged foods and supplements line up with hard or loose stools' : 'Which foods, supplements and protocol days line up with off stools'} href="/insights" />
      <Item icon="labs" title="Lab results" sub={PLAY ? 'Keep a record of test results your clinician ordered' : 'Track HPHPA, 4-cresol and other OAT markers'} href="/protocol/labs" />
      {PLAY && <Item icon="privacy" title="Privacy policy & disclaimer" sub="What the app stores (nothing leaves your phone)" href="/privacy" />}
      {!PLAY && <SyncItem />}
      <Item icon="look" title="Look" sub={`${THEMES[lookId].name}. Pick Toy Box or Pebbles`} href="/look" />
      <Item icon="backup" title="Backup & export" sub="Save a backup, move phones, export CSV" href="/data" />
      <P sub small style={{ textAlign: 'center', marginTop: 12 }}>
        {APP_NAME} is a logging tool. It is not a medical device and does not diagnose, treat, cure or prevent any condition. Always follow your child's clinician.
      </P>
    </Screen>
  );
}
