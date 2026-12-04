import { createElement, useEffect, useState } from 'react';
import { View } from 'react-native';
import { toISODate } from '../lib/dates';
import { colors, space } from '../theme';
import type { DateTimeFieldProps } from './DateTimeField';
import { Label } from './ui';

const pad = (n: number) => String(n).padStart(2, '0');
const TYPE = { date: 'date', time: 'time', datetime: 'datetime-local' } as const;

/** The browser's own date and time inputs. */
export function DateTimeField({ label, value, onChange, mode = 'datetime' }: DateTimeFieldProps) {
  const date = toISODate(value);
  const time = `${pad(value.getHours())}:${pad(value.getMinutes())}`;
  const text = mode === 'date' ? date : mode === 'time' ? time : `${date}T${time}`;
  const [draft, setDraft] = useState(text);
  useEffect(() => setDraft(text), [text]);
  return (
    <View style={{ gap: space(1) }}>
      <Label>{label}</Label>
      {createElement('input', {
        type: TYPE[mode],
        'aria-label': label,
        value: draft,
        onChange: (e: { target: { value: string } }) => {
          setDraft(e.target.value);
          // half-typed values arrive empty or with a year like 0002; wait for a real one
          if (e.target.value && (mode === 'time' || e.target.value >= '1900')) commit(e.target.value);
        },
        onBlur: () => setDraft(text),
        style: {
          alignSelf: 'flex-start',
          padding: `${space(2)}px ${space(3)}px`,
          fontSize: 16,
          fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          color: colors.ink,
          background: '#FCFBF8',
          border: `1px solid ${colors.line}`,
          borderRadius: 10,
        },
      })}
    </View>
  );

  function commit(v: string) {
    if (!v || v === text) return;
    const next = new Date(value);
    const [d, t] = mode === 'time' ? [undefined, v] : v.split('T');
    if (d) {
      const [y, m, day] = d.split('-').map(Number);
      next.setFullYear(y, m - 1, day);
    }
    if (t) {
      const [h, min] = t.split(':').map(Number);
      next.setHours(h, min, 0, 0);
    }
    onChange(next);
  }
}
