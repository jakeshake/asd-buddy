import { ReactNode } from 'react';
import { View } from 'react-native';
import { useSync } from '../lib/sync';
import { ConnectForm } from './ConnectForm';
import { Card, H1, H2, P, Screen } from './ui';

/** The browser version always works from its server, so it asks for the key before anything else. */
export function ConnectGate({ children }: { children: ReactNode }) {
  const { ready, config } = useSync();
  if (!ready) return null;
  if (config) return <>{children}</>;
  return (
    <Screen>
      <View style={{ height: 40 }} />
      <H1>ASD Buddy</H1>
      <Card>
        <H2>Connect this computer</H2>
        <P sub>Enter the sync key from your server. It is printed in the container log the first time it starts.</P>
        <ConnectForm fixedUrl={window.location.origin} />
      </Card>
    </Screen>
  );
}
