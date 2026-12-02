import { folinicDose, starterDrops } from '../src/lib/folinic';

describe('folinic dose', () => {
  it('19 kg at 1 mg/kg = 19 mg = 48 drops split 24/24', () => {
    const d = folinicDose(19, 1);
    expect(d.dropsDay).toBe(48);
    expect(d.am).toBe(24);
    expect(d.pm).toBe(24);
  });
  it('odd drop counts put the extra drop in the morning', () => {
    const d = folinicDose(18.6, 0.5); // 9.3 mg → 23 drops
    expect(d.dropsDay).toBe(23);
    expect(d.am).toBe(12);
    expect(d.pm).toBe(11);
  });
  it('flags very high daily doses', () => {
    expect(folinicDose(40, 2).highDose).toBe(true);
    expect(folinicDose(19, 2).highDose).toBe(false);
  });
  it('starter drops go 1, 2, 3, 5 then hold', () => {
    expect([1, 2, 3, 4, 5, 7].map(starterDrops)).toEqual([1, 2, 3, 5, 5, 5]);
  });
});

import { constipationSignal } from '../src/lib/bowelAlert';
import { methylLoad, nutrientFlags } from '../src/lib/flags';
import { BowelEntry } from '../src/types';

const stool = (ts: string, bristol: BowelEntry['bristol'], kind?: 'leak'): BowelEntry => ({ id: ts, ts, bristol, color: 'brown', size: 'medium', flags: [], kind });
describe('constipation signal', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  it('hard latest stool', () => expect(constipationSignal([stool('2026-12-05T08:00:00Z', 2)], now)?.kind).toBe('hard'));
  it('no stool in 2+ days', () => expect(constipationSignal([stool('2026-12-02T08:00:00Z', 4)], now)?.kind).toBe('overdue'));
  it('leaks are not stools', () => expect(constipationSignal([stool('2026-12-05T08:00:00Z', 7, 'leak'), stool('2026-12-05T07:00:00Z', 4)], now)).toBeNull());
});
describe('flags', () => {
  it('methyl load flags methyl forms', () => expect(methylLoad({ methylb12: 100 }).bypass).toBe(true));
  it('no rows → no flags', () => expect(nutrientFlags([])).toEqual([]));
});
