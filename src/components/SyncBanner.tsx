import { router } from 'expo-router';
import { useSync } from '../lib/sync';
import { colors } from '../theme';
import { Card, P } from './ui';

/** Only shows up when sync is on and failing. */
export function SyncBanner() {
  const { config, error } = useSync();
  if (!config || !error) return null;
  return (
    <Card onPress={() => router.push('/sync')} style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
      <P small>Not synced: {error} Entries are kept here and sent later.</P>
    </Card>
  );
}
