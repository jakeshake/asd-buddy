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
