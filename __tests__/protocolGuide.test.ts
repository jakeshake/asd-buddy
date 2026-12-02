/// <reference types="jest" />
import { CLOSTRIDIA_HYBRID as T } from '../src/data/protocols';
import { addDays } from '../src/lib/dates';
import { estimateWeightLb, scaleDose } from '../src/lib/dosing';
import { dosesForDate, protocolNeeds, scheduleForDate, spacingWarnings, totalDays, withLength } from '../src/lib/protocolEngine';
import { ProtocolRun } from '../src/types';

const START = '2026-03-02'; // a Monday
const run = (patch: Partial<ProtocolRun> = {}): ProtocolRun => ({
  id: 'r',
  templateId: T.id,
  startDate: START,
  overrides: {},
  checks: {},
  remindersEnabled: false,
  ...patch,
});
const day = (n: number) => addDays(START, n - 1);
const at = (date: string, h: number, m: number) => new Date(`${date}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).toISOString();

describe('weight scaling', () => {
  const nac = T.phases[0].doses.find((d) => d.id === 'nac-am')!;
  const bio = T.phases[0].doses.find((d) => d.id === 'biocidin-am')!;
  test('reference child gets the original doses', () => {
    expect(scaleDose(nac.dosing!, 40).text).toBe('300 mg');
    expect(scaleDose(bio.dosing!, 40, 7).text).toBe('4 drops');
  });
  test('doses scale with weight and stop at an adult weight', () => {
    expect(scaleDose(nac.dosing!, 80).text).toBe('600 mg');
    expect(scaleDose(nac.dosing!, 20).text).toBe('150 mg');
    expect(scaleDose(nac.dosing!, 300).text).toBe(scaleDose(nac.dosing!, 150).text);
    expect(scaleDose(bio.dosing!, 80, 1).text).toBe('2 drops');
    expect(scaleDose(bio.dosing!, 80, 7).text).toBe('8 drops');
  });
  test('flat doses do not scale and ranges survive', () => {
    const sb = T.phases[0].doses.find((d) => d.id === 'sb-am')!;
    expect(scaleDose(sb.dosing!, 120).text).toBe('250 mg');
    const binder = T.phases[0].doses.find((d) => d.id === 'binder-am')!;
    expect(scaleDose(binder.dosing!, 40).text).toBe('½–1 caps'.replace('1 caps', '1 cap'));
  });
  test('weight is estimated from age only as a fallback', () => {
    expect(estimateWeightLb(undefined)).toBeNull();
    const fiveYearsAgo = new Date();
    fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
    expect(estimateWeightLb(fiveYearsAgo.toISOString().slice(0, 10))).toBeGreaterThan(38);
  });
});

describe('protocol length', () => {
  test.each([8, 9, 10, 11, 12])('%i weeks', (w) => {
    const t = withLength(T, w);
    expect(totalDays(t)).toBe(w * 7);
    expect(t.phases[t.phases.length - 1].endWeek).toBe(w);
    expect(t.milestones.filter((m) => m.title.startsWith('Final') || m.title.includes('final')).map((m) => m.week)).toEqual([w]);
  });
  test('a 12-week run keeps pulsing through week 12', () => {
    const t = withLength(T, 12);
    expect(dosesForDate(t, run({ weeks: 12 }), day(84)).length).toBeGreaterThan(0);
    expect(dosesForDate(withLength(T, 8), run({ weeks: 8 }), day(57))).toHaveLength(0);
  });
});

describe('spacing', () => {
  test('default day keeps the binder 2 h from antimicrobials and vitamins in every phase', () => {
    for (const p of T.phases) expect(spacingWarnings(p.doses)).toEqual([]);
  });
  test('bad anchors produce warnings', () => {
    expect(spacingWarnings(T.phases[3].doses, { wake: '07:30', eve: '17:00', bed: '20:15' }).length).toBeGreaterThan(0);
  });
  test('binder moves when Allimax is given late', () => {
    const d = day(8); // week 2, continuous
    const base = scheduleForDate(T, run(), d).find((x) => x.id === 'binder-am')!;
    expect(base.time).toBe('10:45');
    const late = scheduleForDate(T, run({ checks: { [d]: { 'allimax-am': at(d, 10, 30) } } }), d).find((x) => x.id === 'binder-am')!;
    expect(late.time).toBe('12:30');
    expect(late.shiftNote).toMatch(/Allimax/);
  });
});

describe('shopping list', () => {
  test('totals for the reference child over 10 weeks', () => {
    const needs = Object.fromEntries(protocolNeeds(T, 40).map((n) => [n.key, n]));
    // 14 continuous days + 19 pulse ON days = 33 days, 2 doses a day
    expect(needs.nac.total).toBe(33 * 2 * 300);
    expect(needs.nac.days).toBe(33);
    expect(needs.bso.total).toBe(19 * 2 * 10);
    expect(needs.bso.totalHigh).toBe(19 * 2 * 20);
    expect(needs.allimax.total).toBe((7 + 19) * 2);
  });
  test('a longer course needs more and a heavier child needs more', () => {
    const nac = (t: typeof T, lb: number) => protocolNeeds(t, lb).find((n) => n.key === 'nac')!.total;
    expect(nac(withLength(T, 12), 40)).toBeGreaterThan(nac(withLength(T, 8), 40));
    expect(nac(T, 80)).toBe(nac(T, 40) * 2);
  });
});
