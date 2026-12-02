import { DEFAULT_INGREDIENTS } from '../src/data/ingredients';
import { SMOOTHIE_PRESETS } from '../src/data/presets';
import { DEFAULT_SUPPLEMENTS } from '../src/data/supplements';

describe('smoothie presets', () => {
  const ing = new Set(DEFAULT_INGREDIENTS.map((i) => i.id));
  const supp = new Set(DEFAULT_SUPPLEMENTS.map((s) => s.id));
  it('every line resolves to a library ingredient or a library supplement', () => {
    for (const p of SMOOTHIE_PRESETS)
      for (const it of p.items) {
        const ok = ing.has(it.ingredientId) || (it.ingredientId.startsWith('sup-') && supp.has(it.ingredientId.slice(4)));
        expect(`${p.id}:${it.ingredientId}:${ok}`).toBe(`${p.id}:${it.ingredientId}:true`);
      }
  });
  it('new foods and gummies exist', () => {
    for (const id of ['cow-yogurt', 'coconut-yogurt', 'skh-kids-mv-mf', 'zinc-gummy', 'iron-gummy', 'copper-gummy', 'mg-glycinate-gummy', 'mg-theanine-gummy'])
      expect(ing.has(id)).toBe(true);
  });
});
