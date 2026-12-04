import { PLAY } from '../../edition';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { Text } from 'react-native';
import { useWide } from '../../lib/layout';
import { useStore } from '../../store';
import { colors } from '../../theme';

const icon = (glyph: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{glyph}</Text>;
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
      <Tabs.Screen name="index" options={{ title: 'Today', headerShown: false, tabBarIcon: icon('☀️') }} />
      <Tabs.Screen name="log" options={{ title: 'Log', tabBarIcon: icon('📝') }} />
      <Tabs.Screen name="smoothie" options={{ title: 'Smoothie', tabBarIcon: icon('🥤') }} />
      <Tabs.Screen name="protocol" options={{ title: 'Protocol', tabBarIcon: icon('🗓️'), href: PLAY ? null : undefined }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('☰') }} />
    </Tabs>
  );
}
