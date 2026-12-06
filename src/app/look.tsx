import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Icon, IconName } from '../components/Icon';
import { P, Screen } from '../components/ui';
import { useLook } from '../lib/look';
import { colors, THEMES, ThemeId } from '../theme';

const SAMPLE: { icon: IconName; label: string; tint: 'gutSoft' | 'accentSoft' | 'sleepSoft' | 'primarySoft'; fg: 'gut' | 'accent' | 'sleep' | 'primary' }[] = [
  { icon: 'stool', label: 'Stool', tint: 'gutSoft', fg: 'gut' },
  { icon: 'food', label: 'Food', tint: 'accentSoft', fg: 'accent' },
  { icon: 'sleep', label: 'Sleep', tint: 'sleepSoft', fg: 'sleep' },
  { icon: 'milestones', label: 'Growth', tint: 'primarySoft', fg: 'primary' },
];

/** A small preview drawn with the option's own palette, whichever look is active. */
function Preview({ id }: { id: ThemeId }) {
  const t = THEMES[id];
  const drawn = t.look.icons === 'drawn';
  return (
    <View style={{ backgroundColor: t.palette.bg, borderRadius: 14, padding: 10, flexDirection: 'row', gap: 8 }}>
      {SAMPLE.map((x) => (
        <View
          key={x.label}
          style={{ flex: 1, aspectRatio: 1, borderRadius: t.look.tileRadius * 0.7, backgroundColor: t.palette[x.tint], alignItems: 'center', justifyContent: 'center', gap: 4 }}
        >
          {drawn ? (
            <View style={{ width: 28, height: 28, borderRadius: 10, backgroundColor: t.palette.card, alignItems: 'center', justifyContent: 'center' }}>
              <PreviewIcon name={x.icon} drawn color={t.palette[x.fg]} />
            </View>
          ) : (
            <PreviewIcon name={x.icon} drawn={false} color={t.palette[x.fg]} />
          )}
          <Text style={{ fontSize: 10, color: t.palette.ink, fontWeight: '500' }}>{x.label}</Text>
        </View>
      ))}
    </View>
  );
}

function PreviewIcon({ name, drawn, color }: { name: IconName; drawn: boolean; color: string }) {
  // Icon reads the active look, so draw the other look's glyph here directly.
  const { MaterialCommunityIcons } = require('@expo/vector-icons');
  const GLYPH: Record<string, string> = { stool: 'toilet', food: 'food-apple', sleep: 'sleep', milestones: 'sprout' };
  const EMOJI: Record<string, string> = { stool: '💩', food: '🍎', sleep: '😴', milestones: '🌱' };
  return drawn ? <MaterialCommunityIcons name={GLYPH[name]} size={16} color={color} /> : <Text style={{ fontSize: 20 }}>{EMOJI[name]}</Text>;
}

export default function LookScreen() {
  const id = useLook((s) => s.id);
  const setLook = useLook((s) => s.setLook);
  return (
    <Screen>
      <P sub>Choose how ASD Buddy looks on this device. Your data is the same either way. The computer and the phone can use different looks.</P>
      {(Object.keys(THEMES) as ThemeId[]).map((key) => {
        const t = THEMES[key];
        const on = key === id;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (!on) {
                setLook(key);
                router.replace('/');
              }
            }}
            style={{
              backgroundColor: colors.card,
              borderRadius: 18,
              padding: 14,
              gap: 10,
              borderWidth: on ? 2 : 1,
              borderColor: on ? colors.primary : colors.line,
            }}
          >
            <Preview id={key} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '600', color: colors.ink }}>{t.name}</Text>
                <Text style={{ fontSize: 13, color: colors.sub }}>{t.tagline}</Text>
              </View>
              <Text style={{ color: on ? colors.primary : colors.faint, fontWeight: '600' }}>{on ? 'In use' : 'Use this'}</Text>
            </View>
          </Pressable>
        );
      })}
    </Screen>
  );
}
