import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ProtocolRun, ProtocolTemplate } from '../types';
import { addDays, atTime, formatTime12, toISODate } from './dates';
import { childWeight } from './dosing';
import { dayStatus, groupByTime, scheduleForDate } from './protocolEngine';

const CHANNEL = 'doses';
const TAG = 'buddy-protocol';
// iOS keeps at most 64 pending local notifications, so we schedule a rolling window
// and refresh it whenever the app is opened.
const DAYS_AHEAD = 6;
const MAX_PENDING = 60;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Dose reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function cancelProtocolReminders() {
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    pending
      .filter((n) => (n.content.data as { tag?: string } | undefined)?.tag === TAG)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/**
 * Reschedule reminders for the next few days. Returns how many were scheduled.
 * Times follow the run's daily anchors, skip doses already given and move the binder
 * when something was given late. Each reminder also says what comes next.
 */
export async function scheduleProtocolReminders(template: ProtocolTemplate, run: ProtocolRun, childName?: string, weightLb?: number) {
  await cancelProtocolReminders();
  if (!run.remindersEnabled || run.endedOn) return 0;
  const now = Date.now();
  const lead = (run.leadMin ?? 0) * 60 * 1000;
  let count = 0;
  const today = toISODate();
  for (let i = 0; i <= DAYS_AHEAD && count < MAX_PENDING; i++) {
    const date = addDays(today, i);
    const status = dayStatus(template, run, date);
    const checks = run.checks[date] ?? {};
    const doses = scheduleForDate(template, run, date, weightLb).filter((d) => !checks[d.id]);
    const slots = groupByTime(doses);
    for (let k = 0; k < slots.length; k++) {
      const slot = slots[k];
      const when = new Date(new Date(atTime(date, slot.time)).getTime() - lead);
      if (when.getTime() <= now || count >= MAX_PENDING) continue;
      const names = slot.items.map((d) => `${d.name} (${d.resolvedAmount})`).join(', ');
      const next = slots[k + 1];
      const nextLine = next ? `\nNext at ${formatTime12(next.time)}: ${next.items.map((d) => d.name).join(', ')}` : '';
      const binderLine = slot.items.some((d) => d.category === 'binder')
        ? '\nBinder: keep it 2 hours from supplements and antimicrobials.'
        : '';
      const dayLabel = status.mode === 'pulse' ? (status.isOn ? 'ON day' : 'OFF day') : `Week ${status.week}`;
      const when12 = lead ? `${formatTime12(slot.time)} (in ${run.leadMin} min)` : formatTime12(slot.time);
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${when12} · ${childName ? childName + ' · ' : ''}${dayLabel}`,
          body: names + binderLine + nextLine,
          data: { tag: TAG, date },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
      });
      count++;
    }
  }
  return count;
}

/** Re-plan reminders from the current app state (call after a dose is checked or a setting changes). */
export async function refreshReminders() {
  // loaded lazily so this module can be imported by the store-free parts of the app
  const { useStore, activeRun } = await import('../store');
  const s = useStore.getState();
  const a = activeRun(s);
  if (a?.run.remindersEnabled) await scheduleProtocolReminders(a.template, a.run, s.profile.name, childWeight(s.profile).lb);
}
