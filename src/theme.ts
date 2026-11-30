export const colors = {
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
};

export const radius = 14;
export const space = (n: number) => n * 4;

export const categoryColor: Record<string, string> = {
  antimicrobial: colors.accent,
  binder: '#7A6FB0',
  probiotic: colors.primary,
  nutrition: '#4C8BBF',
  support: colors.sub,
};

/** color for a gut-load score */
export const scoreColor = (p: number) => (p >= 7 ? colors.danger : p >= 4 ? colors.warn : p > 0 ? colors.primary : colors.faint);
