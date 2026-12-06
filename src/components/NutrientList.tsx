import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Contribution, fmtNum, Level, multipleLabel, NutrientRow } from '../lib/nutrition';
import { colors, space, themed } from '../theme';
import { Label, Pill, Progress } from './ui';

export const LEVEL_STYLE = themed((): Record<Level, { color: string; bg: string; text: string }> => ({
  none: { color: colors.faint, bg: colors.line, text: '—' },
  low: { color: colors.warn, bg: colors.warnSoft, text: 'Low' },
  partial: { color: colors.warn, bg: colors.warnSoft, text: 'Below RDA' },
  met: { color: colors.primary, bg: colors.primarySoft, text: 'Meets' },
  high: { color: '#3F7AB0', bg: '#E1EDF7', text: 'Above RDA' },
  aboveUL: { color: colors.danger, bg: colors.dangerSoft, text: 'Over UL' },
  info: { color: colors.sub, bg: colors.line, text: 'No RDA' },
  belowTarget: { color: colors.warn, bg: colors.warnSoft, text: 'Below target' },
  inTarget: { color: colors.primary, bg: colors.primarySoft, text: 'In target' },
  aboveTarget: { color: '#3F7AB0', bg: '#E1EDF7', text: 'Above target' },
}));

const GROUPS = ['Vitamins', 'Minerals', 'Macros', 'Fats & lipids', 'Other'] as const;

export function NutrientList({
  rows,
  contributions,
  grouped = true,
}: {
  rows: NutrientRow[];
  contributions?: Record<string, Contribution[]>;
  grouped?: boolean;
}) {
  if (!grouped)
    return (
      <View style={{ gap: space(3) }}>
        {rows.map((r) => (
          <NutrientItem key={r.id} r={r} contributions={contributions?.[r.id]} />
        ))}
      </View>
    );
  return (
    <View style={{ gap: space(4) }}>
      {GROUPS.map((g) => {
        const gr = rows.filter((r) => r.group === g);
        if (!gr.length) return null;
        return (
          <View key={g} style={{ gap: space(3) }}>
            <Label>{g}</Label>
            {gr.map((r) => (
              <NutrientItem key={r.id} r={r} contributions={contributions?.[r.id]} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

function NutrientItem({ r, contributions }: { r: NutrientRow; contributions?: Contribution[] }) {
  const [open, setOpen] = useState(false);
  const st = LEVEL_STYLE[r.level];
  const u = r.unit;
  const ref = r.isAI ? 'AI' : 'RDA';
  const lines: { text: string; color?: string }[] = [];
  if (r.rda !== undefined && r.amount > 0) {
    lines.push({
      text:
        r.overRda > 0
          ? `+${fmtNum(r.overRda)} ${u} over the ${ref} of ${fmtNum(r.rda)} (${multipleLabel(r.pctRda, r.isAI)})`
          : `${multipleLabel(r.pctRda, r.isAI)} of ${fmtNum(r.rda)} ${u} — ${fmtNum(r.rda - r.amount)} ${u} short`,
    });
  }
  if (r.ul !== undefined && r.ulApplied && r.amount > 0) {
    const scope = r.ulCompared !== r.amount ? ` (supplements: ${fmtNum(r.ulCompared!)} ${u})` : '';
    lines.push(
      r.overUl > 0
        ? { text: `Over the upper limit of ${fmtNum(r.ul)} ${u} by ${fmtNum(r.overUl)} ${u}${scope}`, color: colors.danger }
        : { text: `${Math.round(r.pctUl ?? 0)}% of the upper limit (${fmtNum(r.ul)} ${u})${scope}`, color: colors.sub },
    );
  }
  if (r.therapeutic && r.amount > 0) {
    lines.push({ text: `${r.therapeutic.label} for this weight: ${fmtNum(r.therapeutic.min)}–${fmtNum(r.therapeutic.max)} ${u}` });
  }
  const barPct = r.therapeutic ? (r.amount / r.therapeutic.max) * 100 : (r.pctRda ?? 0);

  return (
    <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityHint="Shows where this nutrient comes from">
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: colors.ink, flex: 1, fontWeight: '500' }}>{r.name}</Text>
          <Text style={{ color: colors.sub, fontSize: 13 }}>
            {fmtNum(r.amount)} {u}
          </Text>
          <Pill text={st.text} color={st.color} bg={st.bg} />
        </View>
        {(r.rda !== undefined || r.therapeutic) && <Progress pct={barPct} color={st.color} height={5} />}
        {lines.map((l, i) => (
          <Text key={i} style={{ fontSize: 12, color: l.color ?? colors.sub }}>
            {l.text}
          </Text>
        ))}
        {open && (
          <View style={{ backgroundColor: colors.bg, borderRadius: 10, padding: space(3), gap: 4, marginTop: 2 }}>
            {r.rdaBasis ? <Text style={{ fontSize: 12, color: colors.sub }}>RDA from weight: {r.rdaBasis}</Text> : null}
            {r.isAI && r.rda !== undefined ? (
              <Text style={{ fontSize: 12, color: colors.sub }}>AI = Adequate Intake (used where there isn't enough data for an RDA).</Text>
            ) : null}
            {r.therapeutic ? (
              <Text style={{ fontSize: 12, color: colors.sub }}>{r.therapeutic.source}. This is a clinical dosing range, not an RDA.</Text>
            ) : null}
            {r.note ? <Text style={{ fontSize: 12, color: colors.sub }}>{r.note}</Text> : null}
            {contributions?.length ? (
              <>
                <Text style={{ fontSize: 12, color: colors.ink, fontWeight: '700', marginTop: 4 }}>Where it comes from</Text>
                {contributions.map((c, i) => (
                  <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                    <Text style={{ fontSize: 12, color: colors.ink, flex: 1 }}>
                      {c.name}
                      {c.source ? <Text style={{ color: colors.faint }}> · {c.source}</Text> : null}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.sub }}>
                      {fmtNum(c.amount)} {u} ({Math.round((c.amount / r.amount) * 100)}%)
                    </Text>
                  </View>
                ))}
              </>
            ) : null}
          </View>
        )}
      </View>
    </Pressable>
  );
}
