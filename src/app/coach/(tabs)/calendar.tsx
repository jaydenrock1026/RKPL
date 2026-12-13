import { useState } from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { must, useLoader } from '@/lib/useQuery';
import { today } from '@/lib/dates';
import type { Athlete, Competition } from '@/lib/types';
import { Button, Chip, Empty, ErrorText, Header, Row, Screen, styles } from '@/components/ui';
import { CompetitionCard } from '@/components/shared';

export default function Calendar() {
  const [past, setPast] = useState(false);
  const { data, refreshing, refresh, error } = useLoader(async () => {
    const q = supabase.from('competitions').select('*');
    const [c, a] = await Promise.all([
      past ? q.lt('comp_date', today()).order('comp_date', { ascending: false }) : q.gte('comp_date', today()).order('comp_date'),
      supabase.from('athletes').select('id, full_name'),
    ]);
    return { comps: must(c) as Competition[], names: new Map((must(a) as Pick<Athlete, 'id' | 'full_name'>[]).map((x) => [x.id, x.full_name])) };
  }, [past]);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header eyebrow="COMPETITION CALENDAR" title="Calendar" right={<Button title="Add" icon="add" small onPress={() => router.push('/coach/competition')} />} />
      <Row>
        <Chip label="Upcoming" active={!past} onPress={() => setPast(false)} />
        <Chip label="Past" active={past} onPress={() => setPast(true)} />
      </Row>
      <ErrorText>{error}</ErrorText>
      {data && !data.comps.length ? (
        <Empty icon="trophy-outline" title={past ? 'No past events' : 'No upcoming competitions'} body={past ? undefined : 'Add tournaments, duals and weigh-ins. Athletes see them on their dashboard.'} />
      ) : null}
      {data?.comps.map((c) => (
        <CompetitionCard
          key={c.id}
          comp={c}
          athleteName={c.athlete_id ? data.names.get(c.athlete_id) : 'Whole team'}
          onPress={() => router.push({ pathname: '/coach/competition', params: { id: c.id } })}
        />
      ))}
      {data?.comps.length ? <Text style={[styles.hint, { textAlign: 'center' }]}>Tap an event to edit it.</Text> : null}
    </Screen>
  );
}
