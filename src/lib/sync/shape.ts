/** Which parts of the app data travel between devices. */
import { DataState, initialData, LIBRARY_VERSION, SCHEMA_VERSION, withDefaults } from '../../store';

const json = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** Strip settings that belong to one device: the disclaimer tap and whether reminders ring here. */
export function toShared(d: DataState): DataState {
  return json({ ...d, disclaimerAccepted: false, runs: d.runs.map((r) => ({ ...r, remindersEnabled: false })) });
}

/** Put this device's own settings back onto shared data. */
export function toDevice(shared: DataState, device: DataState): DataState {
  const reminders = new Set(device.runs.filter((r) => r.remindersEnabled).map((r) => r.id));
  return {
    ...shared,
    disclaimerAccepted: device.disclaimerAccepted,
    runs: shared.runs.map((r) => ({ ...r, remindersEnabled: !r.endedOn && reminders.has(r.id) })),
  };
}

export const emptyShared = () => toShared(initialData());

export function upgradeShared(d: DataState): DataState {
  if ((d.schemaVersion ?? 1) > SCHEMA_VERSION || (d.libraryVersion ?? 1) > LIBRARY_VERSION) {
    throw new Error('The server has data from a newer version of the app. Update this device to keep syncing.');
  }
  return toShared(withDefaults(d));
}
