import { Text } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { must, useLoader } from '@/lib/useQuery';
import { prettyDate } from '@/lib/dates';
import type { Plan } from '@/lib/types';
import { Empty, ErrorText, Header, Screen, SectionTitle, styles } from '@/components/ui';
import { PlanCard } from '@/components/shared';

export default function AthletePlans() {
  const { athlete } = useAuth();
  const { data, refreshing, refresh, error } = useLoader(async () => {
    if (!athlete) return [] as Plan[];
    return must(await supabase.from('plans').select('*').eq('athlete_id', athlete.id).order('assigned_at', { ascending: false })) as Plan[];
  }, [athlete?.id]);

  const active = (data ?? []).filter((p) => p.status === 'active');
  const past = (data ?? []).filter((p) => p.status === 'archived');

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header eyebrow="FROM YOUR COACH" title="My plans" />
      <ErrorText>{error}</ErrorText>
      {data && !data.length ? <Empty icon="clipboard-outline" title="No plans yet" body="When your coach assigns a workout, schedule, meal or recovery plan, it lands here." /> : null}
      {active.length ? <SectionTitle>Current</SectionTitle> : null}
      {active.map((p) => (
        <PlanCard key={p.id} plan={p} onPress={() => router.push(`/athlete/plan/${p.id}`)} />
      ))}
      {past.length ? <SectionTitle>Previous plans</SectionTitle> : null}
      {past.map((p) => (
        <PlanCard key={p.id} plan={p} onPress={() => router.push(`/athlete/plan/${p.id}`)} />
      ))}
      {active.length ? <Text style={[styles.hint, { textAlign: 'center' }]}>Started {prettyDate(active[0].start_date)}</Text> : null}
    </Screen>
  );
}
