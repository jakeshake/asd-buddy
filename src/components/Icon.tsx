import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleProp, Text, TextStyle } from 'react-native';
import { colors, look } from '../theme';

type Glyph = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Each icon has an emoji (Toy Box) and a drawn glyph (Pebbles). */
const ICONS = {
  stool: { emoji: '💩', glyph: 'toilet' },
  leak: { emoji: '💨', glyph: 'weather-windy' },
  food: { emoji: '🍎', glyph: 'food-apple' },
  smoothie: { emoji: '🥤', glyph: 'cup' },
  sleep: { emoji: '😴', glyph: 'sleep' },
  vitals: { emoji: '❤️', glyph: 'heart-pulse' },
  milestones: { emoji: '🌱', glyph: 'sprout' },
  insights: { emoji: '📈', glyph: 'chart-line' },
  today: { emoji: '☀️', glyph: 'white-balance-sunny' },
  log: { emoji: '📝', glyph: 'notebook-edit-outline' },
  protocol: { emoji: '🗓️', glyph: 'calendar-check' },
  more: { emoji: '☰', glyph: 'menu' },
  water: { emoji: '💧', glyph: 'water' },
  milk: { emoji: '🥛', glyph: 'cup-water' },
  profile: { emoji: '🧒', glyph: 'account-child-outline' },
  supplements: { emoji: '💊', glyph: 'pill' },
  totals: { emoji: '🧮', glyph: 'calculator-variant-outline' },
  library: { emoji: '📚', glyph: 'book-open-page-variant-outline' },
  search: { emoji: '🔎', glyph: 'magnify' },
  labs: { emoji: '🧪', glyph: 'flask-outline' },
  privacy: { emoji: '🔒', glyph: 'lock-outline' },
  backup: { emoji: '💾', glyph: 'content-save-outline' },
  sync: { emoji: '🔄', glyph: 'sync' },
  look: { emoji: '🎨', glyph: 'palette-outline' },
} as const satisfies Record<string, { emoji: string; glyph: Glyph }>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 22,
  color = colors.ink,
  style,
}: {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  const def = ICONS[name];
  if (look.icons === 'drawn') {
    return <MaterialCommunityIcons name={def.glyph} size={size} color={color} style={style as StyleProp<TextStyle>} />;
  }
  return <Text style={[{ fontSize: size }, style]}>{def.emoji}</Text>;
}

/** An emoji that only shows in Toy Box, for inline labels. Empty in Pebbles. */
export const emo = (glyph: string) => (look.icons === 'emoji' ? `${glyph} ` : '');
