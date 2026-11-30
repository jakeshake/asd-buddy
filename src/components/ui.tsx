import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space } from '../theme';

export function Screen({ children, scroll = true, topInset }: { children: ReactNode; scroll?: boolean; topInset?: boolean }) {
  const insets = useSafeAreaInsets();
  const body = (
    <View
      style={{
        padding: space(4),
        paddingTop: topInset ? insets.top + space(4) : space(4),
        paddingBottom: insets.bottom + space(10),
        gap: space(3),
      }}
    >
      {children}
    </View>
  );
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled">{body}</ScrollView> : body}
    </KeyboardAvoidingView>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const content = <View style={[styles.card, style]}>{children}</View>;
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={styles.h1}>{children}</Text>;
}
export function H2({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.rowBetween}>
      <Text style={styles.h2}>{children}</Text>
      {right}
    </View>
  );
}
export function P({ children, sub, small, style }: { children: ReactNode; sub?: boolean; small?: boolean; style?: StyleProp<any> }) {
  return <Text style={[styles.p, sub && { color: colors.sub }, small && { fontSize: 13 }, style]}>{children}</Text>;
}

export function Row({
  children,
  gap = 2,
  wrap,
  style,
}: {
  children: ReactNode;
  gap?: number;
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space(gap), flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>
      {children}
    </View>
  );
}

type BtnKind = 'primary' | 'secondary' | 'ghost' | 'danger';
export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  small,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: BtnKind;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = { primary: colors.primary, secondary: colors.primarySoft, ghost: 'transparent', danger: colors.dangerSoft }[kind];
  const fg = { primary: '#fff', secondary: colors.primary, ghost: colors.primary, danger: colors.danger }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        small && { paddingVertical: space(2), paddingHorizontal: space(3) },
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      <Text style={{ color: fg, fontWeight: '600', fontSize: small ? 14 : 16 }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color = colors.primary,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && { backgroundColor: color, borderColor: color }]}
    >
      <Text style={{ color: selected ? '#fff' : colors.ink, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  color,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  color?: string;
}) {
  return (
    <Row wrap gap={2}>
      {options.map((o) => (
        <Chip key={String(o.value)} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} color={color} />
      ))}
    </Row>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

/** Put fields side by side: <Row><Half>…</Half><Half>…</Half></Row> */
export function Half({ children }: { children: ReactNode }) {
  return <View style={{ flex: 1 }}>{children}</View>;
}

export function Field({ label, ...props }: { label?: string } & TextInputProps) {
  return (
    <View style={{ gap: space(1) }}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        placeholderTextColor={colors.faint}
        {...props}
        style={[styles.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }, props.style]}
      />
    </View>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  placeholder,
  decimals = true,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  placeholder?: string;
  decimals?: boolean;
}) {
  const [text, setText] = React.useState(value === undefined ? '' : String(value));
  React.useEffect(() => {
    if (value === undefined && text !== '') return;
    if (value !== undefined && Number(text) !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <Field
      label={label}
      value={text}
      placeholder={placeholder}
      keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
      onChangeText={(t) => {
        const clean = t.replace(',', '.');
        setText(clean);
        const n = parseFloat(clean);
        onChange(clean.trim() === '' || Number.isNaN(n) ? undefined : n);
      }}
    />
  );
}

export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = 99,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <View style={{ gap: space(1) }}>
      <Label>{label}</Label>
      <Row gap={3}>
        <Button small kind="secondary" title="−" onPress={() => onChange(Math.max(min, value - 1))} />
        <Text style={{ fontSize: 20, fontWeight: '600', minWidth: 32, textAlign: 'center', color: colors.ink }}>{value}</Text>
        <Button small kind="secondary" title="+" onPress={() => onChange(Math.min(max, value + 1))} />
      </Row>
    </View>
  );
}

/** Date / time picker that works the same on iOS and Android. */
export function DateTimeField({
  label,
  value,
  onChange,
  mode = 'datetime',
}: {
  label: string;
  value: Date;
  onChange: (d: Date) => void;
  mode?: 'date' | 'time' | 'datetime';
}) {
  if (Platform.OS === 'ios') {
    return (
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>{label}</Label>
        <DateTimePicker value={value} mode={mode} display="compact" onValueChange={(_, d) => d && onChange(d)} />
      </Row>
    );
  }
  const open = (m: 'date' | 'time') =>
    DateTimePickerAndroid.open({
      value,
      mode: m,
      onValueChange: (_, d) => {
        if (!d) return;
        const next = new Date(value);
        if (m === 'date') next.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
        else next.setHours(d.getHours(), d.getMinutes(), 0, 0);
        onChange(next);
      },
    });
  return (
    <View style={{ gap: space(1) }}>
      <Label>{label}</Label>
      <Row gap={2}>
        {mode !== 'time' && <Button small kind="secondary" title={value.toLocaleDateString()} onPress={() => open('date')} />}
        {mode !== 'date' && (
          <Button
            small
            kind="secondary"
            title={value.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            onPress={() => open('time')}
          />
        )}
      </Row>
    </View>
  );
}

export function Check({
  checked,
  onPress,
  title,
  subtitle,
  color = colors.primary,
  right,
}: {
  checked: boolean;
  onPress: () => void;
  title: string;
  subtitle?: string;
  color?: string;
  right?: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={({ pressed }) => [styles.check, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.box, { borderColor: color }, checked && { backgroundColor: color }]}>
        {checked && <Text style={{ color: '#fff', fontWeight: '700' }}>✓</Text>}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.p, checked && { color: colors.sub, textDecorationLine: 'line-through' }]}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.sub, fontSize: 13 }}>{subtitle}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

export function Progress({ pct, color = colors.primary, height = 8 }: { pct: number; color?: string; height?: number }) {
  return (
    <View style={{ height, backgroundColor: colors.line, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height, backgroundColor: color }} />
    </View>
  );
}

export function Pill({ text, color = colors.primary, bg = colors.primarySoft }: { text: string; color?: string; bg?: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: space(2.5), paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ color: colors.sub, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: colors.ink, fontSize: 22, fontWeight: '700' }}>{value}</Text>
      {sub ? <Text style={{ color: colors.faint, fontSize: 12 }}>{sub}</Text> : null}
    </View>
  );
}

/** Minimal bar chart built from Views (no native chart dependency). */
export function Bars({
  data,
  color = colors.primary,
  max,
  refLine,
  height = 90,
  format,
}: {
  data: { label: string; value: number | null }[];
  color?: string;
  max?: number;
  refLine?: number;
  height?: number;
  format?: (v: number) => string;
}) {
  const values = data.map((d) => d.value ?? 0);
  const top = max ?? Math.max(1, ...values, refLine ?? 0);
  return (
    <View>
      <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
        {refLine !== undefined && (
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: (refLine / top) * height,
              borderTopWidth: 1,
              borderColor: colors.faint,
              borderStyle: 'dashed',
            }}
          />
        )}
        {data.map((d, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height }}>
            {d.value !== null && d.value > 0 && format ? <Text style={{ fontSize: 9, color: colors.sub }}>{format(d.value)}</Text> : null}
            <View
              style={{
                width: '80%',
                height: d.value === null ? 2 : Math.max(2, ((d.value ?? 0) / top) * (height - 12)),
                backgroundColor: d.value === null ? colors.line : color,
                borderRadius: 3,
              }}
            />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 3, marginTop: 4 }}>
        {data.map((d, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 10, color: colors.faint }} numberOfLines={1}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return <Text style={{ color: colors.faint, textAlign: 'center', paddingVertical: space(4) }}>{text}</Text>;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.line, marginVertical: space(1) }} />;
}

export const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: space(4),
    gap: space(2),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  h1: { fontSize: 26, fontWeight: '700', color: colors.ink },
  h2: { fontSize: 17, fontWeight: '700', color: colors.ink },
  p: { fontSize: 15, color: colors.ink, lineHeight: 21 },
  label: { fontSize: 13, color: colors.sub, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  btn: { borderRadius: 12, paddingVertical: space(3), paddingHorizontal: space(4), alignItems: 'center', justifyContent: 'center' },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: space(3),
    paddingVertical: space(1.5),
    backgroundColor: colors.card,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: space(3),
    paddingVertical: space(2.5),
    fontSize: 16,
    color: colors.ink,
    backgroundColor: '#FCFBF8',
  },
  check: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(2) },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});

/** Horizontal meter with green / amber / red zones and a filled value. */
export function ZoneMeter({
  label,
  value,
  moderate,
  high,
  max,
}: {
  label: string;
  value: number;
  moderate: number;
  high: number;
  max: number;
}) {
  const pct = (x: number) => `${Math.min(100, (x / max) * 100)}%` as const;
  const color = value >= high ? colors.danger : value >= moderate ? colors.warn : colors.primary;
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.rowBetween}>
        <Text style={{ color: colors.sub, fontSize: 13 }}>{label}</Text>
        <Text style={{ color, fontWeight: '700' }}>{+value.toFixed(1)} pts</Text>
      </View>
      <View style={{ height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.dangerSoft }}>
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pct(high), backgroundColor: colors.warnSoft }} />
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pct(moderate), backgroundColor: colors.primarySoft }} />
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pct(value), backgroundColor: color, borderRadius: 5 }} />
      </View>
    </View>
  );
}

/** Square action tile for the home screen. */
export function Tile({ emoji, label, onPress, tint = colors.card }: { emoji: string; label: string; onPress: () => void; tint?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({
        width: '23%',
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tint,
        borderRadius: 16,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line,
        opacity: pressed ? 0.7 : 1,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <Text style={{ fontSize: 26 }}>{emoji}</Text>
      <Text style={{ fontSize: 12, color: colors.ink, marginTop: 4, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
}
