import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useStore } from '../store';
import { colors, look, scoreColor, space } from '../theme';
import { Ingredient } from '../types';

/** One food in a list. The star keeps it on the child's own menu. */
export function FoodRow({ f, onPress, added }: { f: Ingredient; onPress: () => void; added?: boolean }) {
  const mine = useStore((s) => s.myFoods.includes(f.id));
  const setMyFood = useStore((s) => s.setMyFood);
  const pts = f.gi?.points;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: look.icons === 'drawn' ? 16 : 12,
        backgroundColor: added ? colors.primarySoft : colors.card,
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      <Pressable
        onPress={onPress}
        onLongPress={() => router.push({ pathname: '/ingredient', params: { id: f.id } })}
        accessibilityRole="button"
        style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space(3), padding: space(3), opacity: pressed ? 0.6 : 1 })}
      >
        {look.icons === 'drawn' ? (
          <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: pts === undefined ? colors.line : scoreColor(pts) + '26' }}>
            <Text style={{ fontWeight: '600', fontSize: 13, color: pts === undefined ? colors.faint : scoreColor(pts) }}>{pts === undefined ? '–' : Math.round(pts)}</Text>
          </View>
        ) : (
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: pts === undefined ? colors.line : scoreColor(pts) }} />
        )}
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.ink }}>{f.name}</Text>
          <Text style={{ color: colors.faint, fontSize: 12 }}>
            {f.portions?.[0]?.label ?? ''}
            {pts !== undefined ? ` · ${pts} pts${f.gi?.estimate ? ' (est.)' : ''}` : ''}
            {f.binding ? ' · binding' : ''}
          </Text>
        </View>
      </Pressable>
      <Pressable
        hitSlop={6}
        onPress={() => setMyFood([f.id], !mine)}
        accessibilityRole="button"
        accessibilityLabel={mine ? `Remove ${f.name} from my menu` : `Add ${f.name} to my menu`}
        style={{ paddingHorizontal: space(3), paddingVertical: space(3) }}
      >
        {look.icons === 'drawn' ? (
          <MaterialCommunityIcons name={mine ? 'star' : 'star-outline'} size={24} color={mine ? colors.accent : colors.faint} />
        ) : (
          <Text style={{ color: mine ? colors.accent : colors.faint, fontSize: 22 }}>{mine ? '★' : '☆'}</Text>
        )}
      </Pressable>
    </View>
  );
}
