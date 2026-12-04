import { Redirect } from 'expo-router';
import { Platform } from 'react-native';
import { ConnectForm } from '../components/ConnectForm';
import { Button, Card, H2, P, Screen } from '../components/ui';
import { PLAY } from '../edition';
import { Alert } from '../lib/alert';
import { formatClock } from '../lib/dates';
import { disconnect, syncNow, useSync } from '../lib/sync';
import { initialData, useStore } from '../store';
import { colors } from '../theme';

export default function SyncScreen() {
  const { config, busy, error, lastSyncAt } = useSync();
  const web = Platform.OS === 'web';
  // the Play edition has no network access
  if (PLAY) return <Redirect href="/" />;

  if (!config) {
    return (
      <Screen>
        <Card>
          <H2>Connect to your server</H2>
          <P sub small>
            For parents who run the ASD Buddy container at home. What is on this phone and what is on the server are combined; the app keeps working offline.
          </P>
          <ConnectForm />
          <P sub small>
            A plain http address sends the key and your entries unencrypted, so use it only on your home network. Away from home, use an https address or a VPN.
          </P>
        </Card>
      </Screen>
    );
  }

  const signOut = () =>
    Alert.alert(
      web ? 'Sign out of this browser?' : 'Turn off sync?',
      web ? "This browser's copy is removed. Anything not yet synced is lost. The server keeps its data." : 'This phone keeps its data and the server keeps its data. They stop updating each other.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: web ? 'Sign out' : 'Turn off',
          style: 'destructive',
          onPress: () => {
            disconnect().then(() => {
              if (web) useStore.getState().replaceAll(initialData());
            });
          },
        },
      ],
    );

  return (
    <Screen>
      <Card>
        <H2>{error ? 'Not synced' : 'Sync is on'}</H2>
        <P sub small>
          {config.url}
        </P>
        {error ? <P small style={{ color: colors.danger }}>{error}</P> : null}
        <P sub small>
          {lastSyncAt ? `Last synced at ${formatClock(lastSyncAt)}.` : 'Not synced yet since opening the app.'} Syncs when you open the app, a few seconds after a change, and every 20 seconds while open.
        </P>
        <Button title={busy ? 'Syncing…' : 'Sync now'} onPress={() => void syncNow()} disabled={busy} />
        <Button kind="secondary" title={web ? 'Sign out of this browser' : 'Turn off sync'} onPress={signOut} />
      </Card>
      <P sub small>
        If two devices change the very same item before syncing, the one that syncs last wins. Separate entries are all kept.
      </P>
    </Screen>
  );
}
