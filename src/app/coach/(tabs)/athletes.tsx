import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { must, useLoader } from '@/lib/useQuery';
import { today } from '@/lib/dates';
import type { Athlete } from '@/lib/types';
import { Avatar, Badge, Button, Card, Empty, ErrorText, Field, Header, Ionicons, Row, Screen, styles } from '@/components/ui';
import { colors } from '@/lib/theme';

export default function Athletes() {
  const [q, setQ] = useState('');
  const { data, refreshing, refresh, error } = useLoader(async () => {
    const [a, c] = await Promise.all([
      supabase.from('athletes').select('*').order('full_name'),
      supabase.from('checkins').select('athlete_id').eq('checkin_date', today()),
    ]);
    return { athletes: must(a) as Athlete[], checked: new Set((must(c) as { athlete_id: string }[]).map((x) => x.athlete_id)) };
  });

  const list = (data?.athletes ?? []).filter((a) => a.full_name.toLowerCase().includes(q.toLowerCase()));

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header
        eyebrow="ROSTER"
        title="Athletes"
        right={<Button title="Add" icon="add" small onPress={() => router.push('/coach/athlete-edit')} />}
      />
      <Field label="Search" value={q} onChangeText={setQ} placeholder="Name" />
      <ErrorText>{error}</ErrorText>
      {data && !list.length ? (
        <Empty icon="people-outline" title={q ? 'No matches' : 'No athletes yet'} body={q ? undefined : 'Tap Add to put someone on your roster.'} />
      ) : null}
      {list.map((a) => (
        <Card key={a.id} onPress={() => router.push(`/coach/athlete/${a.id}`)}>
          <Row>
            <Avatar name={a.full_name} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{a.full_name}</Text>
              <Text style={styles.small}>{[a.weight_class && `${a.weight_class} lbs`, a.school, a.grade].filter(Boolean).join(' · ') || a.email}</Text>
            </View>
            {!a.user_id ? (
              <Badge label="INVITED" tone="gray" />
            ) : data?.checked.has(a.id) ? (
              <Ionicons name="checkmark-circle" size={22} color={colors.green} accessibilityLabel="Weighed in today" />
            ) : (
              <Ionicons name="time-outline" size={22} color={colors.amber} accessibilityLabel="No weigh-in today" />
            )}
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
