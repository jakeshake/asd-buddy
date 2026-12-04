/** Dose reminders ring on the phone; the browser version doesn't schedule any. */
export const ensurePermission = async () => false;
export const cancelProtocolReminders = async () => {};
export const scheduleProtocolReminders = async (..._args: unknown[]) => 0;
export const refreshReminders = async () => {};
