import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ProtocolRun, ProtocolTemplate } from '../types';
import { addDays, atTime, formatTime12, toISODate } from './dates';
import { dayStatus, dosesForDate, groupByTime } from './protocolEngine';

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

/** Reschedule reminders for the next few days. Returns how many were scheduled. */
export async function scheduleProtocolReminders(template: ProtocolTemplate, run: ProtocolRun, childName?: string) {
  await cancelProtocolReminders();
  if (!run.remindersEnabled || run.endedOn) return 0;
  const now = Date.now();
  let count = 0;
  const today = toISODate();
  for (let i = 0; i <= DAYS_AHEAD && count < MAX_PENDING; i++) {
    const date = addDays(today, i);
    const status = dayStatus(template, run, date);
    const slots = groupByTime(dosesForDate(template, run, date));
    for (const slot of slots) {
      const when = new Date(atTime(date, slot.time));
      if (when.getTime() <= now || count >= MAX_PENDING) continue;
      const names = slot.items.map((d) => `${d.name} (${d.resolvedAmount})`).join(', ');
      const dayLabel = status.mode === 'pulse' ? (status.isOn ? 'ON day' : 'OFF day') : `Week ${status.week}`;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${formatTime12(slot.time)} · ${childName ? childName + ' · ' : ''}${dayLabel}`,
          body: names,
          data: { tag: TAG, date },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: CHANNEL },
      });
      count++;
    }
  }
  return count;
}
