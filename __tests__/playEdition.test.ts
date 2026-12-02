describe('Play edition is a tracker', () => {
  const load = () => {
    let out: { supps: any[]; tips: string[]; name: string } | undefined;
    jest.isolateModules(() => {
      process.env.EXPO_PUBLIC_EDITION = 'play';
      const { DEFAULT_SUPPLEMENTS } = jest.requireActual('../src/data/supplements');
      const { CONSTIPATION_TIPS } = jest.requireActual('../src/lib/bowelAlert');
      const { APP_NAME } = jest.requireActual('../src/edition');
      out = { supps: DEFAULT_SUPPLEMENTS, tips: CONSTIPATION_TIPS, name: APP_NAME };
    });
    delete process.env.EXPO_PUBLIC_EDITION;
    return out!;
  };

  it('is named ASD Companion', () => expect(load().name).toBe('ASD Companion'));

  it('suggests no doses: no serving, titration, targets or Clark calculator', () => {
    for (const s of load().supps) {
      expect(s.titration).toEqual([]);
      expect(s.serving ?? null).toBeNull();
      expect(s.targetRange ?? null).toBeNull();
      expect(s.watchFor).toEqual([]);
      expect(s.tips).toEqual([]);
      expect(s.rateEditable).toBeFalsy();
      expect(s.clarkAdultMg).toBeUndefined();
    }
  });

  it('does not name a laxative', () => {
    expect(load().tips.join(' ')).not.toMatch(/magnesium|citrate/i);
  });

  it('the full edition still has its guide', () => {
    jest.isolateModules(() => {
      const { DEFAULT_SUPPLEMENTS } = jest.requireActual('../src/data/supplements');
      expect(DEFAULT_SUPPLEMENTS.some((s: any) => s.titration.length > 0)).toBe(true);
    });
  });
});
