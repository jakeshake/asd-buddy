import { PLAY } from '../../edition';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { ColorValue, View } from 'react-native';
import { Icon, IconName } from '../../components/Icon';
import { useWide } from '../../lib/layout';
import { useStore } from '../../store';
import { colors, look } from '../../theme';

const icon = (name: IconName) =>
  function TabIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    if (look.icons === 'drawn') {
      return (
        <View style={{ paddingHorizontal: 16, paddingVertical: 3, borderRadius: 999, backgroundColor: focused ? colors.primarySoft : 'transparent' }}>
          <Icon name={name} size={22} color={String(color)} />
        </View>
      );
    }
    return <View style={{ opacity: focused ? 1 : 0.55 }}><Icon name={name} size={20} /></View>;
  };

export default function TabsLayout() {
  const accepted = useStore((s) => s.disclaimerAccepted);
  const wide = useWide();
  if (!accepted) return <Redirect href="/welcome" />;
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTitleStyle: { color: colors.ink },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.sub,
        tabBarActiveBackgroundColor: wide ? colors.primarySoft : undefined,
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarLabelPosition: wide ? 'beside-icon' : undefined,
        tabBarStyle: wide
          ? { backgroundColor: colors.card, borderRightColor: colors.line, minWidth: 210, paddingTop: 16 }
          : { backgroundColor: colors.card, borderTopColor: colors.line },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', headerShown: false, tabBarIcon: icon('today') }} />
      <Tabs.Screen name="log" options={{ title: 'Log', tabBarIcon: icon('log') }} />
      <Tabs.Screen name="smoothie" options={{ title: 'Smoothie', tabBarIcon: icon('smoothie') }} />
      <Tabs.Screen name="protocol" options={{ title: 'Protocol', tabBarIcon: icon('protocol'), href: PLAY ? null : undefined }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('more') }} />
    </Tabs>
  );
}
