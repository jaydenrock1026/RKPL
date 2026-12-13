import { DeviceEventEmitter, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { must, useLoader } from '@/lib/useQuery';
import { relative } from '@/lib/dates';
import type { Message } from '@/lib/types';
import { colors } from '@/lib/theme';
import { Button, Card, Empty, ErrorText, Header, Row, Screen, styles } from '@/components/ui';

type Item = { message_id: string; read_at: string | null; messages: Message | null };

export default function Inbox() {
  const { athlete } = useAuth();
  const { data, refreshing, refresh, error, setData } = useLoader(async () => {
    if (!athlete) return [] as Item[];
    const rows = must(await supabase.from('message_recipients').select('message_id, read_at, messages(*)').eq('athlete_id', athlete.id)) as unknown as Item[];
    return rows.filter((r) => r.messages).sort((a, b) => b.messages!.created_at.localeCompare(a.messages!.created_at));
  }, [athlete?.id]);

  const unread = (data ?? []).filter((m) => !m.read_at);

  async function markRead(ids: string[]) {
    if (!athlete || !ids.length || !data) return;
    const now = new Date().toISOString();
    setData(data.map((m) => (ids.includes(m.message_id) ? { ...m, read_at: now } : m)));
    await supabase.from('message_recipients').update({ read_at: now }).eq('athlete_id', athlete.id).in('message_id', ids);
    DeviceEventEmitter.emit('rkpl:inbox-changed');
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header
        eyebrow={unread.length ? `${unread.length} UNREAD` : 'ALL CAUGHT UP'}
        title="Inbox"
        right={unread.length ? <Button title="Mark all read" variant="ghost" small onPress={() => markRead(unread.map((m) => m.message_id))} /> : undefined}
      />
      <ErrorText>{error}</ErrorText>
      {data && !data.length ? <Empty icon="mail-outline" title="No messages yet" body="Updates and announcements from your coach show up here." /> : null}
      {data?.map((m) => (
        <Card key={m.message_id} onPress={!m.read_at ? () => markRead([m.message_id]) : undefined} style={!m.read_at ? { borderColor: colors.blue } : undefined}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row style={{ flex: 1 }}>
              {!m.read_at ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.blue }} accessibilityLabel="Unread" /> : null}
              <Text style={[styles.cardTitle, { flex: 1 }]} numberOfLines={2}>{m.messages!.subject || 'Coach'}</Text>
            </Row>
            <Text style={styles.small}>{relative(m.messages!.created_at)}</Text>
          </Row>
          <Text style={styles.body}>{m.messages!.body}</Text>
          {!m.read_at ? <Text style={[styles.hint, { color: colors.blue }]}>Tap to mark as read</Text> : null}
        </Card>
      ))}
    </Screen>
  );
}
