import { Text } from 'react-native';
import { Stack } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { must, useLoader } from '@/lib/useQuery';
import { addDays, today } from '@/lib/dates';
import type { Checkin } from '@/lib/types';
import { colors } from '@/lib/theme';
import { WeighInRow, WeightTrend } from '@/components/shared';
import { ErrorText, Loading, Row, Screen, SectionTitle, Stat, styles } from '@/components/ui';

export default function Progress() {
  const { athlete } = useAuth();
  const { data, error, refresh, refreshing } = useLoader(async () => {
    if (!athlete) return null;
    const [c, d] = await Promise.all([
      supabase.from('checkins').select('*').eq('athlete_id', athlete.id).order('checkin_date', { ascending: false }).limit(60),
      supabase.from('workout_completions').select('id', { count: 'exact', head: true }).eq('athlete_id', athlete.id).gte('completed_on', addDays(today(), -30)),
    ]);
    if (d.error) throw new Error(d.error.message);
    return { checkins: must(c) as Checkin[], done30: d.count ?? 0 };
  }, [athlete?.id]);

  if (!data) return error ? <Screen edges={['bottom']}><ErrorText>{error}</ErrorText></Screen> : <Loading />;

  // Weigh-in streak: consecutive days ending today (or yesterday).
  const dates = new Set(data.checkins.map((c) => c.checkin_date));
  let streak = 0;
  let d = dates.has(today()) ? today() : addDays(today(), -1);
  while (dates.has(d)) {
    streak++;
    d = addDays(d, -1);
  }

  return (
    <Screen edges={['bottom']} refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: 'Progress' }} />
      <Row>
        <Stat label="Weigh-in streak" value={`${streak}d`} icon="flame" tone={colors.amber} />
        <Stat label="Workouts (30 days)" value={data.done30} icon="barbell" tone={colors.green} />
      </Row>
      <WeightTrend checkins={data.checkins} weightClass={athlete?.weight_class} />
      <SectionTitle>History</SectionTitle>
      {data.checkins.length ? data.checkins.map((c) => <WeighInRow key={c.id} c={c} weightClass={athlete?.weight_class} />) : <Text style={styles.body}>No weigh-ins yet.</Text>}
    </Screen>
  );
}
