import { useState } from 'react';
import { connect } from '../lib/sync';
import { colors } from '../theme';
import { Button, Field, P } from './ui';

export function ConnectForm({ fixedUrl }: { fixedUrl?: string }) {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await connect(fixedUrl ?? url, key);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!fixedUrl && (
        <Field
          label="Server address"
          value={url}
          onChangeText={setUrl}
          placeholder="192.168.1.10:8420 or https://buddy.example.com"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      )}
      <Field label="Sync key" value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" autoCorrect={false} onSubmitEditing={submit} />
      {error ? <P small style={{ color: colors.danger }}>{error}</P> : null}
      <Button title={busy ? 'Connecting…' : 'Connect'} onPress={submit} disabled={busy} />
    </>
  );
}
