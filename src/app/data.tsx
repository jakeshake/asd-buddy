import { Alert } from '../lib/alert';
import { Button, Card, H2, P, Screen } from '../components/ui';
import { exportBackup, exportCsv, pickBackup } from '../lib/backup';
import { cancelProtocolReminders } from '../lib/notifications';
import { initialData, useStore } from '../store';
import { disconnect, useSync } from '../lib/sync';

export default function DataScreen() {
  const s = useStore();
  const synced = !!useSync((x) => x.config);
  // replacing or erasing must never be copied to the server and the other devices
  const detach = async () => {
    if (synced) await disconnect();
  };
  const syncNote = synced ? ' Sync is switched off first, so the server and other devices keep their data.' : '';
  const counts = `${s.sleep.length} sleep · ${s.bowel.length} stools · ${s.vitals.length} vitals · ${s.checkIns.length} check-ins · ${s.intake.length} meals`;
  const fail = (e: unknown) => Alert.alert('Something went wrong', e instanceof Error ? e.message : String(e));

  return (
    <Screen>
      <Card>
        <H2>Full backup</H2>
        <P sub small>
          {counts}
        </P>
        <P sub small>
          Saves everything to one file you can keep in Files/Drive or send to your new phone.
        </P>
        <Button title="Save backup" onPress={() => exportBackup().catch(fail)} />
        <Button
          kind="secondary"
          title="Restore from backup"
          onPress={async () => {
            try {
              const data = await pickBackup();
              if (!data) return;
              Alert.alert('Replace all data?', `Everything in the app will be replaced by the backup.${syncNote}`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Replace', style: 'destructive', onPress: () => detach().then(() => s.replaceAll(data), fail) },
              ]);
            } catch (e) {
              fail(e);
            }
          }}
        />
      </Card>
      <Card>
        <H2>Spreadsheet export (CSV)</H2>
        <P sub small>
          Handy for sharing with your child's doctor.
        </P>
        <Button kind="secondary" small title="Bowel movements" onPress={() => exportCsv('bowel').catch(fail)} />
        <Button kind="secondary" small title="Sleep" onPress={() => exportCsv('sleep').catch(fail)} />
        <Button kind="secondary" small title="Vitals" onPress={() => exportCsv('vitals').catch(fail)} />
 <Button kind="secondary" small title="Water" onPress={() => exportCsv('fluids').catch(fail)} />
        <Button kind="secondary" small title="Check-ins" onPress={() => exportCsv('checkIns').catch(fail)} />
        <Button kind="secondary" small title="Food & smoothies" onPress={() => exportCsv('intake').catch(fail)} />
      </Card>
      <Card>
        <H2>Library</H2>
        <P sub small>
          Restore the built-in supplement library, ingredients and protocol templates. Your logs are kept.
        </P>
        <Button kind="secondary" small title="Reset library to defaults" onPress={() => s.resetLibrary()} />
      </Card>
      <Button
        kind="danger"
        title="Erase all data"
        onPress={() =>
          Alert.alert('Erase everything?', `This cannot be undone. Save a backup first if you might need it.${syncNote}`, [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Erase',
              style: 'destructive',
              onPress: () => {
                cancelProtocolReminders().catch(() => {});
                detach().then(() => s.replaceAll(initialData()), fail);
              },
            },
          ])
        }
      />
    </Screen>
  );
}
