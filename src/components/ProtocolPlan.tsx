import { useState } from 'react';
import { Text, View } from 'react-native';
import { formatTime12 } from '../lib/dates';
import { REFERENCE_WEIGHT_LB } from '../lib/dosing';
import {
  DEFAULT_ANCHORS,
  dayStatus,
  dosesForDate,
  phaseForWeek,
  protocolNeeds,
  resolveAmount,
  resolveTime,
  spacingWarnings,
  totalDays,
} from '../lib/protocolEngine';
import { categoryColor, colors, space } from '../theme';
import { ProtocolRun, ProtocolTemplate, ScheduleAnchors } from '../types';
import { Card, Chip, P, Row } from './ui';

const SYNTH: ProtocolRun = { id: 'plan', templateId: '', startDate: '2030-01-07', overrides: {}, checks: {}, remindersEnabled: false };

const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString() : String(Math.round(n * 10) / 10));

/** Everything to buy for the chosen length, scaled for the child's weight. */
export function NeedsList({ template, weightLb }: { template: ProtocolTemplate; weightLb?: number }) {
  const needs = protocolNeeds(template, weightLb);
  const weeks = totalDays(template) / 7;
  return (
    <View style={{ gap: space(3) }}>
      {needs.map((n) => (
        <View key={n.key} style={{ gap: 2 }}>
          <Text style={{ fontWeight: '700', color: colors.ink }}>{n.name}</Text>
          <Text style={{ color: colors.sub, fontSize: 13 }}>{n.product}</Text>
          <Text style={{ color: colors.ink, fontSize: 14 }}>
            Dose: {n.fullDose} · about {fmt(n.total)}
            {n.totalHigh !== undefined && n.totalHigh !== n.total ? `–${fmt(n.totalHigh)}` : ''} {n.unit} over {weeks} weeks
          </Text>
        </View>
      ))}
      <View style={{ gap: 2 }}>
        <Text style={{ fontWeight: '700', color: colors.ink }}>Vitamins (morning and afternoon sets)</Text>
        <Text style={{ color: colors.sub, fontSize: 13 }}>
          Your usual supplements — set them up under More → Daily totals so the RDA check includes them.
        </Text>
      </View>
      {template.gear && template.gear.length > 0 && (
        <View style={{ gap: 2, marginTop: space(1) }}>
          <Text style={{ fontWeight: '700', color: colors.ink }}>Supplies</Text>
          {template.gear.map((g) => (
            <P key={g} small>
              • {g}
            </P>
          ))}
        </View>
      )}
    </View>
  );
}

/** One row per week: phase, pulse pattern and the doses that change. */
export function WeekRoadmap({ template, weightLb }: { template: ProtocolTemplate; weightLb?: number }) {
  const weeks = totalDays(template) / 7;
  return (
    <View style={{ gap: space(3) }}>
      {Array.from({ length: weeks }, (_, i) => {
        const w = i + 1;
        const phase = phaseForWeek(template, w);
        if (!phase) return null;
        const first = new Date(2030, 0, 7 + i * 7);
        let onDays = 0;
        for (let k = 0; k < 7; k++) {
          const date = new Date(first.getFullYear(), first.getMonth(), first.getDate() + k);
          const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
          if (dayStatus(template, SYNTH, iso).isOn) onDays++;
        }
        // the day-of-phase for the last day of the week shows the full dose
        const lastIso = new Date(first.getFullYear(), first.getMonth(), first.getDate() + 6);
        const lastDate = `${lastIso.getFullYear()}-${String(lastIso.getMonth() + 1).padStart(2, '0')}-${String(lastIso.getDate()).padStart(2, '0')}`;
        const antimicrobials = dosesForDate(template, SYNTH, lastDate, weightLb)
          .filter((d) => d.category === 'antimicrobial' && d.id.endsWith('-am'))
          .map((d) => `${d.name.replace(' (mixed with the Allimax)', '')} ${d.resolvedAmount}`);
        const ms = template.milestones.filter((m) => m.week === w);
        return (
          <View key={w} style={{ flexDirection: 'row', gap: space(3) }}>
            <View style={{ width: 52 }}>
              <Text style={{ fontWeight: '700', color: colors.primary }}>Week {w}</Text>
              <Text style={{ color: colors.faint, fontSize: 12 }}>Phase {phase.label}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontWeight: '600', color: colors.ink }}>{phase.name}</Text>
              <Text style={{ color: colors.sub, fontSize: 13 }}>
                {phase.mode === 'pulse' ? `Pulse: ${onDays} ON day${onDays === 1 ? '' : 's'} this week (1 ON, 2 OFF)` : 'Antimicrobials every day'}
              </Text>
              {antimicrobials.length > 0 && (
                <Text style={{ color: colors.ink, fontSize: 13 }}>Each ON dose: {antimicrobials.join(' · ')}</Text>
              )}
              {ms.map((m) => (
                <Text key={m.title} style={{ color: colors.accent, fontSize: 13, fontWeight: '600' }}>
                  ★ {m.title}
                </Text>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** What a day looks like, clock time by clock time, for any phase. */
export function TypicalDay({
  template,
  anchors = DEFAULT_ANCHORS,
  weightLb,
}: {
  template: ProtocolTemplate;
  anchors?: ScheduleAnchors;
  weightLb?: number;
}) {
  const [phaseId, setPhaseId] = useState(template.phases[template.phases.length > 2 ? 2 : 0].id);
  const [off, setOff] = useState(false);
  const phase = template.phases.find((p) => p.id === phaseId) ?? template.phases[0];
  const doses = phase.doses
    .filter((d) => !off || d.schedule === 'daily' || phase.mode === 'continuous')
    .map((d) => ({ d, t: resolveTime(d, anchors) }))
    .sort((a, b) => a.t.localeCompare(b.t));
  const warnings = spacingWarnings(phase.doses, anchors);
  return (
    <View style={{ gap: space(3) }}>
      <Row wrap gap={2}>
        {template.phases.map((p) => (
          <Chip key={p.id} label={`Phase ${p.label}`} selected={p.id === phaseId} onPress={() => setPhaseId(p.id)} />
        ))}
      </Row>
      {phase.mode === 'pulse' && (
        <Row gap={2}>
          <Chip label="ON day" selected={!off} onPress={() => setOff(false)} />
          <Chip label="OFF day" selected={off} onPress={() => setOff(true)} />
        </Row>
      )}
      <P sub small>
        {phase.summary}
      </P>
      {doses.map(({ d, t }) => (
        <View key={d.id} style={{ flexDirection: 'row', gap: space(2), alignItems: 'flex-start' }}>
          <Text style={{ width: 68, color: colors.sub, fontSize: 13 }}>{formatTime12(t)}</Text>
          <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: categoryColor[d.category] }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.ink, fontSize: 14 }}>
              {d.name} — {resolveAmount(d, 999, weightLb)}
            </Text>
            {d.instructions ? <Text style={{ color: colors.faint, fontSize: 12 }}>{d.instructions}</Text> : null}
          </View>
        </View>
      ))}
      {warnings.length > 0 ? (
        <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
          <Text style={{ fontWeight: '700', color: colors.ink }}>Check your times</Text>
          {warnings.map((w) => (
            <P key={w} small>
              • {w}
            </P>
          ))}
        </Card>
      ) : (
        <P sub small>
          ✓ The binder is at least 2 h from antimicrobials and vitamins, and 1 h from probiotics.
        </P>
      )}
    </View>
  );
}

export function WeightNote({ lb, estimated, assumed }: { lb: number; estimated: boolean; assumed: boolean }) {
  return (
    <P sub small>
      {assumed
        ? `No weight or birth date in the profile yet, so doses show for a ${REFERENCE_WEIGHT_LB} lb child. Add them in Child profile.`
        : `Doses are scaled by weight for ${lb} lb${estimated ? ' (estimated from age — enter a real weight in Child profile)' : ''}, from the reference doses written for a ${REFERENCE_WEIGHT_LB} lb child. Confirm every dose with your clinician.`}
    </P>
  );
}

