import { View } from 'react-native';
import { formatClock } from '../lib/dates';
import { regimenToday } from '../lib/regimen';
import { useStore } from '../store';
import { ISODate } from '../types';
import { Check, Empty, Label } from './ui';

const EMPTY: Record<string, string> = {};

export function RegimenChecklist({ date }: { date: ISODate }) {
  const regimen = useStore((s) => s.regimen);
  const supplements = useStore((s) => s.supplements);
  const weight = useStore((s) => s.profile.weightLb);
  const dayChecks = useStore((s) => s.regimenChecks[date]);
  const checks = dayChecks ?? EMPTY;
  const toggle = useStore((s) => s.toggleRegimenCheck);

  const rows = regimen
    .filter((r) => r.active && r.startDate <= date)
    .map((r) => {
      const sup = supplements.find((s) => s.id === r.supplementId);
      return sup ? regimenToday(r, sup, date, weight) : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  if (!rows.length) return <Empty text="No daily supplements yet. Add them from More → Daily supplements → + Add." />;

  const slot = (which: 'am' | 'pm') =>
    rows
      .filter((r) => (which === 'am' ? (r.am ?? (!r.pm ? (r.item.doseOverride ?? 'as directed') : null)) : r.pm))
      .map((r) => {
        const key = `${r.supplement.id}:${which}`;
        const amount = which === 'am' ? (r.am ?? r.item.doseOverride ?? 'as directed') : r.pm!;
        const weekInfo = r.supplement.titration.length && !r.item.doseOverride ? ` · week ${r.week}${r.atTarget ? ' (target)' : ''}` : '';
        return (
          <Check
            key={key}
            checked={!!checks[key]}
            onPress={() => toggle(date, key)}
            title={`${r.supplement.name} — ${amount}`}
            subtitle={checks[key] ? `Given ${formatClock(checks[key])}` : weekInfo.replace(/^ · /, '') || undefined}
          />
        );
      });

  const am = slot('am');
  const pm = slot('pm');
  return (
    <View>
      {am.length > 0 && <Label>Morning</Label>}
      {am}
      {pm.length > 0 && <Label>Afternoon / evening</Label>}
      {pm}
    </View>
  );
}
