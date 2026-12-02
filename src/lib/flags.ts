import { PLAY } from '../edition';
import { NutrientRow } from './nutrition';

export interface Flag {
  id: string;
  name: string;
  severity: 'over' | 'above';
  line: string;
  tip?: string;
}

const KEY = new Set(['iron', 'magnesium', 'zinc', 'copper', 'vitA', 'vitD', 'calcium', 'iodine', 'selenium', 'folate', 'vitC']);

const TIPS: Record<string, string> = {
  magnesium:
    'Too much supplemental magnesium loosens stools. Split the dose, or drop the form most likely to do it (citrate and oxide). If stools are hard instead, magnesium citrate is the form often used for constipation — ask your clinician or pharmacist for a dose by weight.',
  iron: 'Iron over the limit can cause constipation, stomach pain or dark stools, and iron overdose is dangerous for children — keep gummies out of reach. Give it only when labs (ferritin, transferrin saturation) call for it.',
  zinc: 'High zinc can lower copper over time. Keep zinc and copper balanced (zinc : copper around 10 : 1 is often used).',
  copper: 'Check that zinc and copper stay in balance.',
  vitA: 'Preformed vitamin A builds up in the body, so the upper limit matters over weeks.',
  vitD: 'Check a 25-OH vitamin D blood level before staying above the limit.',
  calcium: 'Keep calcium 2+ hours from iron and zinc.',
  iodine: 'Iodine affects the thyroid in both directions — check thyroid labs before going above the limit.',
};

/** Plain-language watch list: everything over its upper limit, plus key nutrients above the RDA. */
export function nutrientFlags(rows: NutrientRow[]): Flag[] {
  const out: Flag[] = [];
  for (const r of rows) {
    if (r.level === 'aboveUL') {
      out.push({
        id: r.id,
        name: r.name,
        severity: 'over',
        line: `${r.name} is over the upper limit: ${fmt(r.ulCompared ?? r.amount)} ${r.unit} vs ${fmt(r.ul ?? 0)} ${r.unit}.`,
        tip: PLAY ? undefined : TIPS[r.id],
      });
    } else if (KEY.has(r.id) && r.overRda > 0 && r.rda) {
      out.push({
        id: r.id,
        name: r.name,
        severity: 'above',
        line: `${r.name} is above the RDA: ${fmt(r.amount)} ${r.unit} vs ${fmt(r.rda)} ${r.unit}${r.ul ? ' (still under the upper limit)' : ''}.`,
        tip: PLAY ? undefined : TIPS[r.id],
      });
    }
  }
  return out.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'over' ? -1 : 1));
}

const fmt = (n: number) => (n >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));

export interface MethylLoad {
  methylfolate: number;
  methylB12: number;
  choline: number;
  creatine: number;
  /** amounts that bypass the body's own methylation control */
  bypass: boolean;
}

export function methylLoad(total: Record<string, number | undefined>): MethylLoad {
  const methylfolate = total.methylfolate ?? 0;
  const methylB12 = total.methylb12 ?? 0;
  return { methylfolate, methylB12, choline: total.choline ?? 0, creatine: total.creatine ?? 0, bypass: methylfolate > 0 || methylB12 > 0 };
}
