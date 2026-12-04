import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, View } from 'react-native';
import { space } from '../theme';
import { Button, Label, Row } from './ui';

export interface DateTimeFieldProps {
  label: string;
  value: Date;
  onChange: (d: Date) => void;
  mode?: 'date' | 'time' | 'datetime';
}

/** Date / time picker that works the same on iOS and Android. */
export function DateTimeField({ label, value, onChange, mode = 'datetime' }: DateTimeFieldProps) {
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
