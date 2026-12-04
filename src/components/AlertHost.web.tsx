import { Modal, View } from 'react-native';
import { useAlerts } from '../lib/alert.web';
import { colors, space } from '../theme';
import { Button, Card, H2, P } from './ui';

export function AlertHost() {
  const dialog = useAlerts((s) => s.queue[0]);
  if (!dialog) return null;
  const close = (then?: () => void) => {
    useAlerts.setState((s) => ({ queue: s.queue.slice(1) }));
    then?.();
  };
  return (
    <Modal transparent visible onRequestClose={() => close()}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(31,42,46,0.4)', padding: space(4) }}>
        <Card style={{ width: '100%', maxWidth: 420, gap: space(3) }}>
          <H2>{dialog.title}</H2>
          {dialog.message ? <P>{dialog.message}</P> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: space(2) }}>
            {dialog.buttons.map((b, i) => (
              <Button
                key={i}
                small
                title={b.text ?? 'OK'}
                kind={b.style === 'destructive' ? 'danger' : b.style === 'cancel' ? 'ghost' : 'primary'}
                onPress={() => close(() => b.onPress?.())}
              />
            ))}
          </View>
        </Card>
      </View>
    </Modal>
  );
}
