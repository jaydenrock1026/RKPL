import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { must, useLoader } from '@/lib/useQuery';
import { relative } from '@/lib/dates';
import type { Message } from '@/lib/types';
import { Badge, Button, Card, Empty, ErrorText, Header, Row, Screen, styles } from '@/components/ui';

type Sent = Message & { message_recipients: { read_at: string | null; athletes: { full_name: string } | null }[] };

export default function Messages() {
  const { data, refreshing, refresh, error } = useLoader(async () => {
    return must(
      await supabase
        .from('messages')
        .select('*, message_recipients(read_at, athletes(full_name))')
        .order('created_at', { ascending: false })
        .limit(50),
    ) as unknown as Sent[];
  });

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header eyebrow="UPDATES" title="Messages" right={<Button title="New" icon="create-outline" small onPress={() => router.push('/coach/compose')} />} />
      <ErrorText>{error}</ErrorText>
      {data && !data.length ? (
        <Empty icon="chatbubbles-outline" title="No messages sent" body="Send a quick note to one athlete or an announcement to the whole team." />
      ) : null}
      {data?.map((m) => {
        const r = m.message_recipients ?? [];
        const read = r.filter((x) => x.read_at).length;
        const names = r.map((x) => x.athletes?.full_name?.split(' ')[0]).filter(Boolean);
        return (
          <Card key={m.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={[styles.small, { flex: 1 }]} numberOfLines={1}>
                To {r.length > 3 ? `${r.length} athletes` : names.join(', ')}
              </Text>
              <Text style={styles.small}>{relative(m.created_at)}</Text>
            </Row>
            {m.subject ? <Text style={styles.cardTitle}>{m.subject}</Text> : null}
            <Text style={styles.body}>{m.body}</Text>
            <View style={{ marginTop: 4 }}>
              <Badge label={read === r.length ? 'READ BY ALL' : `READ ${read}/${r.length}`} tone={read === r.length ? 'green' : 'gray'} />
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
