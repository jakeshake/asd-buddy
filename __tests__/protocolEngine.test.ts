/// <reference types="jest" />
import { CLOSTRIDIA_HYBRID as T } from '../src/data/protocols';
import { addDays } from '../src/lib/dates';
import { adherence, dayStatus, dosesForDate, totalDays } from '../src/lib/protocolEngine';
import { ProtocolRun } from '../src/types';

const START = '2026-03-02';
const run = (patch: Partial<ProtocolRun> = {}): ProtocolRun => ({
  id: 'r',
  templateId: T.id,
  startDate: START,
  overrides: {},
  checks: {},
  remindersEnabled: false,
  ...patch,
});
const day = (n: number) => addDays(START, n - 1); // 1-based protocol day -> date

describe('Clostridia hybrid template', () => {
  test('is 10 weeks long', () => {
    expect(totalDays(T)).toBe(70);
  });

  test('before start / after end', () => {
    expect(dayStatus(T, run(), day(0)).mode).toBe('notStarted');
    expect(dayStatus(T, run(), day(71)).mode).toBe('finished');
    expect(dosesForDate(T, run(), day(71))).toHaveLength(0);
  });

  test('week 1 is continuous and Biocidin titrates 1→4 drops', () => {
    const amt = (n: number) => dosesForDate(T, run(), day(n)).find((d) => d.id === 'biocidin-am')!.resolvedAmount;
    expect(dayStatus(T, run(), day(1)).phase?.label).toBe('A');
    expect([1, 2, 3, 4, 5, 6, 7].map(amt)).toEqual(['1 drop', '1 drop', '2 drops', '2 drops', '3 drops', '3 drops', '4 drops']);
    // no Allimax / LSF in week 1
    expect(dosesForDate(T, run(), day(3)).some((d) => d.id.startsWith('allimax') || d.id.startsWith('lsf'))).toBe(false);
  });

  test('week 2 adds Allimax and LSF every day', () => {
    for (let n = 8; n <= 14; n++) {
      const ids = dosesForDate(T, run(), day(n)).map((d) => d.id);
      expect(ids).toEqual(expect.arrayContaining(['allimax-am', 'allimax-pm', 'lsf-am', 'nac-am', 'binder-pm']));
      expect(dayStatus(T, run(), day(n)).mode).toBe('continuous');
    }
  });

  test('pulse from week 3: 1 ON, 2 OFF, continuing across phases', () => {
    const pattern = Array.from({ length: 56 }, (_, i) => (dayStatus(T, run(), day(15 + i)).isOn ? 1 : 0));
    expect(pattern.slice(0, 9)).toEqual([1, 0, 0, 1, 0, 0, 1, 0, 0]);
    // phase boundary C→D (day 29) keeps the rhythm: day 15 + 3k are ON
    for (let i = 0; i < 56; i++) expect(pattern[i]).toBe(i % 3 === 0 ? 1 : 0);
  });

  test('OFF days hold antimicrobials but keep binder, vitamins and probiotics', () => {
    const off = dosesForDate(T, run(), day(16));
    expect(off.some((d) => d.category === 'antimicrobial')).toBe(false);
    expect(off.map((d) => d.id)).toEqual(expect.arrayContaining(['binder-am', 'binder-pm', 'vit-am', 'sb-am']));
    const on = dosesForDate(T, run(), day(15));
    expect(on.find((d) => d.id === 'allimax-am')?.name).toMatch(/black seed oil/i);
  });

  test('bedtime probiotics start week 5 and run every day', () => {
    expect(dosesForDate(T, run(), day(28)).some((d) => d.id === 'smidge')).toBe(false);
    for (let n = 29; n <= 35; n++) expect(dosesForDate(T, run(), day(n)).some((d) => d.id === 'smidge')).toBe(true);
  });

  test('manual override flips a day', () => {
    const r = run({ overrides: { [day(16)]: 'on', [day(15)]: 'off' } });
    expect(dayStatus(T, r, day(16)).isOn).toBe(true);
    expect(dayStatus(T, r, day(16)).overridden).toBe(true);
    expect(dayStatus(T, r, day(15)).isOn).toBe(false);
    expect(dosesForDate(T, r, day(16)).some((d) => d.category === 'antimicrobial')).toBe(true);
  });

  test('doses are sorted by time', () => {
    const times = dosesForDate(T, run(), day(40)).map((d) => d.time);
    expect([...times].sort()).toEqual(times);
  });

  test('adherence counts checked doses', () => {
    const d1 = dosesForDate(T, run(), day(1));
    const r = run({ checks: { [day(1)]: Object.fromEntries(d1.map((d) => [d.id, 'x'])) } });
    const a = adherence(T, r, day(2));
    expect(a.given).toBe(d1.length);
    expect(a.due).toBe(d1.length + dosesForDate(T, r, day(2)).length);
    expect(a.onDays).toBe(2);
  });

  test('pulse is DST-safe (US spring-forward inside the run)', () => {
    // 2026-03-08 is DST start in the US; day numbering must not skip
    expect(dayStatus(T, run(), '2026-03-08').day).toBe(7);
    expect(dayStatus(T, run(), '2026-03-09').day).toBe(8);
  });
});
