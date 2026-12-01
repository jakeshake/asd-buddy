import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Field, Label, Pill, Screen } from '../../components/ui';
import { uid } from '../../lib/dates';
import { useStore } from '../../store';
import { colors } from '../../theme';

export default function SupplementLibrary() {
  const supplements = useStore((s) => s.supplements);
  const regimen = useStore((s) => s.regimen);
  const upsert = useStore((s) => s.upsert);
  const [q, setQ] = useState('');
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
  const list = supplements.filter((s) => norm(`${s.name} ${s.product ?? ''} ${s.category ?? ''}`).includes(norm(q)));
  const cats = [...new Set(list.map((s) => s.category ?? 'Other'))].sort();

  return (
    <Screen>
      <Field placeholder="Search supplements…" value={q} onChangeText={setQ} />
      {cats.map((c) => (
        <View key={c} style={{ gap: 8 }}>
          <Label>{c}</Label>
          {list
            .filter((s) => (s.category ?? 'Other') === c)
            .map((s) => {
              const inRegimen = regimen.find((r) => r.supplementId === s.id && r.active);
              return (
                <Card key={s.id} onPress={() => router.push({ pathname: '/supplements/[id]', params: { id: s.id } })} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontWeight: '600', color: colors.ink, flex: 1 }}>{s.name}</Text>
                    {inRegimen && <Pill text="Daily" />}
                    {s.titration.length > 0 && <Pill text="Titration" color={colors.accent} bg={colors.accentSoft} />}
                  </View>
                  {s.product ? <Text style={{ color: colors.sub, fontSize: 13 }}>{s.product}</Text> : null}
                </Card>
              );
            })}
        </View>
      ))}
      <Button
        kind="secondary"
        title="+ Add your own supplement"
        onPress={() => {
          const id = `custom-${uid()}`;
          upsert('supplements', {
            id,
            name: 'New supplement',
            category: 'My supplements',
            titration: [],
            watchFor: [],
            tips: [],
            custom: true,
          });
          router.push({ pathname: '/supplements/[id]', params: { id, edit: '1' } });
        }}
      />
    </Screen>
  );
}
