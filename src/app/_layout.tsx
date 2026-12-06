import { PLAY } from '../edition';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { refreshReminders } from '../lib/notifications';
import { activeRun, useStore } from '../store';
import { AlertHost } from '../components/AlertHost';
import { ConnectGate } from '../components/ConnectGate';
import { loadLook, useLook } from '../lib/look';
import { startSync } from '../lib/sync';
import { colors } from '../theme';

function useReminderRefresh() {
  const hydrated = useStore((s) => s.hydrated);
  useEffect(() => {
    if (!hydrated) return;
    const refresh = () => {
      refreshReminders().catch(() => {});
    };
    refresh();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && refresh());
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = useStore.subscribe((s, prev) => {
      if (s.runs === prev.runs) return;
      clearTimeout(timer);
      timer = setTimeout(refresh, 1500);
    });
    return () => {
      sub.remove();
      unsubscribe();
      clearTimeout(timer);
    };
  }, [hydrated]);
}

export default function RootLayout() {
  const dataReady = useStore((s) => s.hydrated);
  const lookReady = useLook((s) => s.ready);
  const lookId = useLook((s) => s.id);
  const hydrated = dataReady && lookReady;
  useEffect(() => {
    loadLook();
  }, []);
  useReminderRefresh();
  useEffect(() => {
    if (hydrated) startSync().catch(() => {});
  }, [hydrated]);
  if (!hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return (
    <SafeAreaProvider key={lookId}>
      <StatusBar style="dark" />
      <ConnectGate>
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
        <Stack.Screen name="log/checkin" options={{ title: 'Milestones' }} />
        <Stack.Screen name="log/mood" options={{ title: 'Mood & symptoms', presentation: 'modal' }} />
        <Stack.Screen name="log/food" options={{ title: 'Food', presentation: 'modal' }} />
        <Stack.Screen name="log/water" options={{ title: 'Water & drinks' }} />
        <Stack.Screen name="menu" options={{ title: 'My menu' }} />
        <Stack.Screen name="history/[kind]" options={{ title: 'History' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
        <Stack.Screen name="insights" options={{ title: PLAY ? 'Log patterns' : 'Gut insights' }} />
        <Stack.Screen name="supplements/index" options={{ title: PLAY ? 'Product library' : 'Supplement library' }} />
        <Stack.Screen name="supplements/[id]" options={{ title: 'Supplement' }} />
        <Stack.Screen name="regimen" options={{ title: 'Daily supplements' }} />
        <Stack.Screen name="protocol/setup" options={{ title: 'Start a protocol' }} />
 <Stack.Screen name="protocol/plan" options={{ title: 'Plan & shopping list' }} />
        <Stack.Screen name="protocol/labs" options={{ title: 'Lab results' }} />
        <Stack.Screen name="protocol/guide" options={{ title: 'Protocol guide' }} />
        <Stack.Screen name="protocol/folinic" options={{ title: 'Folinic acid' }} />
        <Stack.Screen name="profile" options={{ title: 'Child profile' }} />
        <Stack.Screen name="data" options={{ title: 'Backup & export' }} />
        <Stack.Screen name="totals" options={{ title: 'Daily totals' }} />
        <Stack.Screen name="ingredient" options={{ title: 'Ingredient', presentation: 'modal' }} />
        <Stack.Screen name="sync" options={{ title: 'Home server sync' }} />
        <Stack.Screen name="look" options={{ title: 'Look' }} />
      </Stack>
      </ConnectGate>
      <AlertHost />
    </SafeAreaProvider>
  );
}
