export type ThemeId = 'toybox' | 'pebbles';

export type Palette = {
  bg: string;
  card: string;
  ink: string;
  sub: string;
  faint: string;
  line: string;
  primary: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  warn: string;
  warnSoft: string;
  danger: string;
  dangerSoft: string;
  on: string;
  off: string;
  sleep: string;
  sleepSoft: string;
  gut: string;
  gutSoft: string;
  vitals: string;
};

/** Everything about a look that is not a color. */
export type Look = {
  icons: 'emoji' | 'drawn';
  radius: number;
  tileRadius: number;
  btnRadius: number;
  h1: { fontSize: number; fontWeight: '600' | '700' };
  h2: { fontSize: number; fontWeight: '600' | '700' };
  lift: boolean;
};

export const THEMES: Record<ThemeId, { name: string; tagline: string; palette: Palette; look: Look }> = {
  toybox: {
    name: 'Toy Box',
    tagline: 'Chunky, playful and bright, with emoji icons',
    palette: {
      bg: '#F6F4EF',
      card: '#FFFFFF',
      ink: '#1F2A2E',
      sub: '#5E6B70',
      faint: '#98A3A7',
      line: '#E4E1D9',
      primary: '#2F7D6D',
      primarySoft: '#DDEFEA',
      accent: '#E0884B',
      accentSoft: '#FBE9DC',
      warn: '#B7791F',
      warnSoft: '#FDF3DC',
      danger: '#B4483C',
      dangerSoft: '#F8E1DE',
      on: '#2F7D6D',
      off: '#9AA5A8',
      sleep: '#5468A8',
      sleepSoft: '#E3E7F5',
      gut: '#8A6A3C',
      gutSoft: '#F1E8DA',
      vitals: '#B4483C',
    },
    look: {
      icons: 'emoji',
      radius: 14,
      tileRadius: 16,
      btnRadius: 12,
      h1: { fontSize: 26, fontWeight: '700' },
      h2: { fontSize: 17, fontWeight: '700' },
      lift: false,
    },
  },
  pebbles: {
    name: 'Pebbles',
    tagline: 'Smooth, soft and calm, with drawn icons',
    palette: {
      bg: '#F5F3EE',
      card: '#FFFFFF',
      ink: '#1F2A2E',
      sub: '#586569',
      faint: '#8A969A',
      line: '#E8E5DD',
      primary: '#2F7D6D',
      primarySoft: '#DCEFE9',
      accent: '#DD8346',
      accentSoft: '#FBE8DA',
      warn: '#A8691A',
      warnSoft: '#FCF0D6',
      danger: '#B4483C',
      dangerSoft: '#F8E3E0',
      on: '#2F7D6D',
      off: '#9AA5A8',
      sleep: '#5468A8',
      sleepSoft: '#E4E8F6',
      gut: '#8A6A3C',
      gutSoft: '#F2EADC',
      vitals: '#B4483C',
    },
    look: {
      icons: 'drawn',
      radius: 20,
      tileRadius: 20,
      btnRadius: 14,
      h1: { fontSize: 28, fontWeight: '600' },
      h2: { fontSize: 17, fontWeight: '600' },
      lift: true,
    },
  },
};

/**
 * Live palette and look. These objects are updated in place when the person
 * switches look, and the app remounts, so every screen reads fresh values.
 */
export const colors: Palette = { ...THEMES.toybox.palette };
export const look: Look = { ...THEMES.toybox.look };

let version = 0;
export const themeVersion = () => version;

export function applyTheme(id: ThemeId) {
  const t = THEMES[id] ?? THEMES.toybox;
  Object.assign(colors, t.palette);
  Object.assign(look, t.look);
  version += 1;
}

/** Styles that depend on the theme: rebuilt the first time they are read after a switch. */
export function themed<T extends object>(build: () => T): T {
  let built: T | undefined;
  let builtAt = -1;
  const current = () => {
    if (!built || builtAt !== version) {
      built = build();
      builtAt = version;
    }
    return built;
  };
  return new Proxy({} as T, {
    get: (_t, key) => (current() as Record<PropertyKey, unknown>)[key],
  });
}

export const space = (n: number) => n * 4;

export const categoryColor: Record<string, string> = {
  get antimicrobial() {
    return colors.accent;
  },
  binder: '#7A6FB0',
  get probiotic() {
    return colors.primary;
  },
  nutrition: '#4C8BBF',
  get support() {
    return colors.sub;
  },
};

/** color for a gut-load score */
export const scoreColor = (p: number) => (p >= 7 ? colors.danger : p >= 4 ? colors.warn : p > 0 ? colors.primary : colors.faint);
