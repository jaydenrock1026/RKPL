import { Text } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { must, useLoader } from '@/lib/useQuery';
import type { Plan } from '@/lib/types';
import { Button, Empty, Screen, SectionTitle, styles } from '@/components/ui';
import { PlanCard } from '@/components/shared';

/** From an athlete profile: choose a template, draft or past plan to assign. */
export default function PickPlan() {
  const { athlete } = useLocalSearchParams<{ athlete: string }>();
  const { data } = useLoader(async () => {
    const [lib, theirs] = await Promise.all([
      supabase.from('plans').select('*').is('athlete_id', null).order('updated_at', { ascending: false }),
      supabase.from('plans').select('*').eq('athlete_id', athlete).order('assigned_at', { ascending: false }),
    ]);
    return { lib: must(lib) as Plan[], theirs: must(theirs) as Plan[] };
  }, [athlete]);

  const go = (id: string) => router.push({ pathname: '/coach/assign/[id]', params: { id, athlete } });

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: 'Choose a plan' }} />
      <Button title="Build a new plan" icon="add" variant="secondary" onPress={() => router.push('/coach/plan/new')} />
      {data && !data.lib.length ? <Empty icon="clipboard-outline" title="No templates yet" body="Build one first, then come back to assign it." /> : null}
      {data?.lib.length ? <SectionTitle>Templates & drafts</SectionTitle> : null}
      {data?.lib.map((p) => <PlanCard key={p.id} plan={p} onPress={() => go(p.id)} />)}
      {data?.theirs.length ? (
        <>
          <SectionTitle>Re-assign one of their plans</SectionTitle>
          <Text style={styles.hint}>Makes a fresh copy starting on the date you pick.</Text>
          {data.theirs.map((p) => <PlanCard key={p.id} plan={p} onPress={() => go(p.id)} />)}
        </>
      ) : null}
    </Screen>
  );
}
