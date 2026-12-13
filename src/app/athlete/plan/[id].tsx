import { Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { must, useLoader } from '@/lib/useQuery';
import { prettyDate, today, todayDay } from '@/lib/dates';
import { categoryLabel, TRAINING, type Completion, type Plan } from '@/lib/types';
import { colors } from '@/lib/theme';
import { Badge, Card, ErrorText, Loading, Row, Screen, styles } from '@/components/ui';
import { SectionBlock } from '@/components/shared';

export default function AthletePlan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { athlete } = useAuth();
  const { data, error, setData, refresh, refreshing } = useLoader(async () => {
    const [p, d] = await Promise.all([
      supabase.from('plans').select('*').eq('id', id).single(),
      supabase.from('workout_completions').select('*').eq('plan_id', id).eq('completed_on', today()),
    ]);
    return { plan: must(p) as Plan, done: must(d) as Completion[] };
  }, [id]);

  if (!data) return error ? <Screen edges={['bottom']}><ErrorText>{error}</ErrorText></Screen> : <Loading />;
  const { plan, done } = data;
  const trackable = TRAINING.includes(plan.category) && plan.status === 'active';

  async function toggle(idx: number) {
    if (!data || !athlete) return;
    const ex = data.done.find((d) => d.section_index === idx);
    if (ex) {
      setData({ ...data, done: data.done.filter((d) => d.id !== ex.id) });
      await supabase.from('workout_completions').delete().eq('id', ex.id);
    } else {
      const { data: row } = await supabase.from('workout_completions').insert({ plan_id: plan.id, athlete_id: athlete.id, section_index: idx, completed_on: today() }).select('*').single();
      if (row) setData({ ...data, done: [...data.done, row as Completion] });
    }
  }

  return (
    <Screen edges={['bottom']} refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: categoryLabel(plan.category) }} />
      <View style={{ gap: 6 }}>
        <Text style={styles.h1}>{plan.title}</Text>
        <Row>
          <Badge label={plan.status === 'active' ? 'CURRENT' : 'PREVIOUS'} tone={plan.status === 'active' ? 'green' : 'gray'} />
          {plan.start_date ? <Text style={styles.small}>Starts {prettyDate(plan.start_date)}</Text> : null}
        </Row>
      </View>
      {plan.description ? (
        <Card style={{ borderColor: colors.blue + '55' }}>
          <Text style={styles.small}>COACH NOTES</Text>
          <Text style={styles.body}>{plan.description}</Text>
        </Card>
      ) : null}
      {trackable ? <Text style={styles.hint}>Tap Complete when you finish a session — your coach sees it.</Text> : null}
      {plan.sections.map((s, i) => (
        <View key={i} style={{ gap: 6 }}>
          {s.day === todayDay() ? <Text style={[styles.small, { color: colors.blue }]}>TODAY</Text> : null}
          <SectionBlock section={s} done={done.some((d) => d.section_index === i)} onToggle={trackable ? () => toggle(i) : undefined} />
        </View>
      ))}
    </Screen>
  );
}
