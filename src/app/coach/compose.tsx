import { useState } from 'react';
import { Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { must, useLoader } from '@/lib/useQuery';
import { sendPush } from '@/lib/notifications';
import type { Athlete } from '@/lib/types';
import { Button, Chip, ErrorText, Field, Loading, Screen, styles } from '@/components/ui';

export default function Compose() {
  const { to } = useLocalSearchParams<{ to?: string }>();
  const [picked, setPicked] = useState<Set<string>>(new Set(to ? [to] : []));
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: athletes } = useLoader(async () => must(await supabase.from('athletes').select('*').order('full_name')) as Athlete[]);
  if (!athletes) return <Loading />;

  const all = picked.size === athletes.length && athletes.length > 0;
  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  async function send() {
    setBusy(true);
    setError(null);
    const ids = [...picked];
    const { error } = await supabase.rpc('send_message', { p_subject: subject.trim() || null, p_body: body.trim(), p_athletes: ids });
    if (error) {
      setBusy(false);
      return setError(error.message);
    }
    // Push to anyone who's signed in on a phone.
    const userIds = (athletes ?? []).filter((a) => picked.has(a.id) && a.user_id).map((a) => a.user_id!);
    if (userIds.length) {
      const { data } = await supabase.from('profiles').select('push_token').in('id', userIds);
      const tokens = (data ?? []).map((p: { push_token: string | null }) => p.push_token).filter((t): t is string => !!t);
      await sendPush(tokens, subject.trim() || 'New message from Coach', body.trim().slice(0, 140));
    }
    setBusy(false);
    router.back();
  }

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: 'New message' }} />
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>To</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip label="Whole team" icon="people" active={all} onPress={() => setPicked(all ? new Set() : new Set(athletes.map((a) => a.id)))} />
          {athletes.map((a) => (
            <Chip key={a.id} label={a.full_name} active={picked.has(a.id)} onPress={() => toggle(a.id)} />
          ))}
        </View>
      </View>
      <Field label="Subject (optional)" value={subject} onChangeText={setSubject} placeholder="Weigh-in reminder" />
      <Field label="Message" value={body} onChangeText={setBody} multiline placeholder="Skin check at 6:30. Bring your own water." />
      <ErrorText>{error}</ErrorText>
      <Button title={`Send to ${picked.size || '…'}`} icon="send" onPress={send} loading={busy} disabled={!picked.size || !body.trim()} />
    </Screen>
  );
}
