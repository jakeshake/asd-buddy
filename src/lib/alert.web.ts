/** react-native-web has no Alert, so dialogs are queued here and drawn by <AlertHost />. */
import type { AlertButton } from 'react-native';
import { create } from 'zustand';

export interface Dialog {
  title: string;
  message?: string;
  buttons: AlertButton[];
}

export const useAlerts = create<{ queue: Dialog[] }>(() => ({ queue: [] }));

export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    useAlerts.setState((s) => ({ queue: [...s.queue, { title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] }] }));
  },
};
