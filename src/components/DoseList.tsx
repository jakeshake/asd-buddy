import { Text, View } from 'react-native';
import { formatClock, formatTime12 } from '../lib/dates';
import { groupByTime, ScheduledDose } from '../lib/protocolEngine';
import { categoryColor, colors, space } from '../theme';
import { Check } from './ui';

export function DoseList({
  doses,
  checks,
  onToggle,
  onEditTime,
  showInstructions = true,
}: {
  doses: ScheduledDose[];
  checks: Record<string, string>;
  onToggle: (doseId: string) => void;
  /** lets the parent change the time a dose was given */
  onEditTime?: (doseId: string) => void;
  showInstructions?: boolean;
}) {
  const slots = groupByTime(doses);
  return (
    <View style={{ gap: space(3) }}>
      {slots.map((slot) => {
        const done = slot.items.every((d) => checks[d.id]);
        return (
          <View key={slot.time}>
            <Text style={{ fontWeight: '700', color: done ? colors.faint : colors.ink, fontSize: 14 }}>
              {formatTime12(slot.time)} {done ? '· done' : ''}
            </Text>
            {slot.items.map((d) => (
              <Check
                key={d.id}
                checked={!!checks[d.id]}
                onPress={() => onToggle(d.id)}
                color={categoryColor[d.category]}
                title={`${d.name} — ${d.resolvedAmount}`}
                subtitle={
                  checks[d.id]
                    ? `Given ${formatClock(checks[d.id])}`
                    : [d.shiftNote, showInstructions ? d.instructions : undefined].filter(Boolean).join('\n') || undefined
                }
                right={
                  checks[d.id] && onEditTime ? (
                    <Text onPress={() => onEditTime(d.id)} style={{ color: colors.primary, fontSize: 12, padding: 4 }}>
                      Change time
                    </Text>
                  ) : undefined
                }
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}

export function PulseStrip({ days }: { days: { date: string; label: string; on: boolean | null; today?: boolean }[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {days.map((d) => (
        <View
          key={d.date}
          style={{
            flex: 1,
            alignItems: 'center',
            paddingVertical: 6,
            borderRadius: 8,
            backgroundColor: d.on === null ? colors.line : d.on ? colors.on : '#EEF0F0',
            borderWidth: d.today ? 2 : 0,
            borderColor: colors.ink,
          }}
        >
          <Text style={{ fontSize: 10, color: d.on ? '#fff' : colors.sub }}>{d.label}</Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: d.on ? '#fff' : colors.sub }}>
            {d.on === null ? '–' : d.on ? 'ON' : 'OFF'}
          </Text>
        </View>
      ))}
    </View>
  );
}
