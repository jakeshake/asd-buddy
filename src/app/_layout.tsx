import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { scheduleProtocolReminders } from '../lib/notifications';
import { activeRun, useStore } from '../store';
import { colors } from '../theme';

function useReminderRefresh() {
  const hydrated = useStore((s) => s.hydrated);
  useEffect(() => {
    if (!hydrated) return;
    const refresh = () => {
      const s = useStore.getState();
      const a = activeRun(s);
      if (a?.run.remindersEnabled) scheduleProtocolReminders(a.template, a.run, s.profile.name).catch(() => {});
    };
    refresh();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && refresh());
    return () => sub.remove();
  }, [hydrated]);
}

export default function RootLayout() {
  const hydrated = useStore((s) => s.hydrated);
  useReminderRefresh();
  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.ink },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="log/sleep" options={{ title: 'Sleep', presentation: 'modal' }} />
        <Stack.Screen name="log/vitals" options={{ title: 'Vitals', presentation: 'modal' }} />
        <Stack.Screen name="log/bowel" options={{ title: 'Bowel movement', presentation: 'modal' }} />
        <Stack.Screen name="log/checkin" options={{ title: 'Daily check-in', presentation: 'modal' }} />
        <Stack.Screen name="log/food" options={{ title: 'Food', presentation: 'modal' }} />
        <Stack.Screen name="history/[kind]" options={{ title: 'History' }} />
        <Stack.Screen name="insights" options={{ title: 'Gut insights' }} />
        <Stack.Screen name="supplements/index" options={{ title: 'Supplement library' }} />
        <Stack.Screen name="supplements/[id]" options={{ title: 'Supplement' }} />
        <Stack.Screen name="regimen" options={{ title: 'Daily supplements' }} />
        <Stack.Screen name="protocol/setup" options={{ title: 'Start a protocol' }} />
        <Stack.Screen name="protocol/labs" options={{ title: 'Lab results' }} />
        <Stack.Screen name="protocol/guide" options={{ title: 'Protocol guide' }} />
        <Stack.Screen name="profile" options={{ title: 'Child profile' }} />
        <Stack.Screen name="data" options={{ title: 'Backup & export' }} />
        <Stack.Screen name="totals" options={{ title: 'Daily totals' }} />
        <Stack.Screen name="ingredient" options={{ title: 'Ingredient', presentation: 'modal' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
