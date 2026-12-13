import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { must, useLoader } from '@/lib/useQuery';
import { today } from '@/lib/dates';
import type { Competition } from '@/lib/types';
import { Button, Empty, ErrorText, Header, Screen, SectionTitle } from '@/components/ui';
import { CompetitionCard } from '@/components/shared';

export default function AthleteCalendar() {
  const { data, refreshing, refresh, error } = useLoader(async () => {
    const [up, past] = await Promise.all([
      supabase.from('competitions').select('*').gte('comp_date', today()).order('comp_date'),
      supabase.from('competitions').select('*').lt('comp_date', today()).order('comp_date', { ascending: false }).limit(10),
    ]);
    return { up: must(up) as Competition[], past: must(past) as Competition[] };
  });

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header eyebrow="SEASON" title="Competitions" right={<Button title="Add" icon="add" small onPress={() => router.push('/athlete/competition')} />} />
      <ErrorText>{error}</ErrorText>
      {data && !data.up.length ? <Empty icon="trophy-outline" title="Nothing scheduled" body="Tap Add to put in a tournament you’re wrestling in. Your coach’s events show up here too." /> : null}
      {data?.up.map((c) => <CompetitionCard key={c.id} comp={c} onPress={() => router.push({ pathname: '/athlete/competition', params: { id: c.id } })} />)}
      {data?.past.length ? <SectionTitle>Past</SectionTitle> : null}
      {data?.past.map((c) => <CompetitionCard key={c.id} comp={c} />)}
    </Screen>
  );
}
