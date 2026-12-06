import { create } from 'zustand';
import { applyTheme, ThemeId, THEMES } from '../theme';
import { storage } from './storage';

/** The chosen look is kept per device (phone and computer can differ), apart from the child's data. */
const KEY = 'asd-buddy-look';

type LookState = { id: ThemeId; ready: boolean; setLook: (id: ThemeId) => void };

export const useLook = create<LookState>((set) => ({
  id: 'toybox',
  ready: false,
  setLook: (id) => {
    applyTheme(id);
    set({ id });
    Promise.resolve(storage.setItem(KEY, id)).catch(() => {});
  },
}));

export async function loadLook() {
  try {
    const saved = await storage.getItem(KEY);
    if (saved && saved in THEMES) {
      applyTheme(saved as ThemeId);
      useLook.setState({ id: saved as ThemeId });
    }
  } catch {
    // keep the default look
  }
  useLook.setState({ ready: true });
}
