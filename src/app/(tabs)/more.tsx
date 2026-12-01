import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Card, P, Screen } from '../../components/ui';
import { ageLabel } from '../../lib/dates';
import { useStore } from '../../store';
import { colors } from '../../theme';

const Item = ({ emoji, title, sub, href }: { emoji: string; title: string; sub: string; href: string }) => (
  <Card onPress={() => router.push(href)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <Text style={{ fontSize: 24 }}>{emoji}</Text>
    <View style={{ flex: 1 }}>
      <Text style={{ fontWeight: '600', color: colors.ink, fontSize: 16 }}>{title}</Text>
      <Text style={{ color: colors.sub, fontSize: 13 }}>{sub}</Text>
    </View>
    <Text style={{ color: colors.faint, fontSize: 20 }}>›</Text>
  </Card>
);

export default function More() {
  const profile = useStore((s) => s.profile);
  const age = ageLabel(profile.birthDate);
  return (
    <Screen>
      <Item
        emoji="🧒"
        title="Child profile"
        sub={[profile.name || 'Add name', age, profile.weightLb ? `${profile.weightLb} lb` : 'add weight for mg/kg ranges']
          .filter(Boolean)
          .join(' · ')}
        href="/profile"
      />
      <Item emoji="💊" title="Daily supplements" sub="What you give each day, with automatic titration by week" href="/regimen" />
      <Item emoji="🧮" title="Daily totals" sub="Every vitamin and mineral for the day vs RDA and upper limits" href="/totals" />
      <Item emoji="📚" title="Supplement library" sub="Products, titration tables, what to watch for" href="/supplements" />
      <Item emoji="🔎" title="Gut insights" sub="Which foods, supplements and protocol days line up with off stools" href="/insights" />
      <Item emoji="🧪" title="Lab results" sub="Track HPHPA, 4-cresol and other OAT markers" href="/protocol/labs" />
      <Item emoji="💾" title="Backup & export" sub="Save a backup, move phones, export CSV" href="/data" />
      <P sub small style={{ textAlign: 'center', marginTop: 12 }}>
        Buddy Tracker is a logging tool, not medical advice. Always follow your child's clinician.
      </P>
    </Screen>
  );
}
