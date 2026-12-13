import { useState } from 'react';
import { Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { must, useLoader } from '@/lib/useQuery';
import { today } from '@/lib/dates';
import { categoryLabel, type Athlete, type Plan } from '@/lib/types';
import { colors } from '@/lib/theme';
import { Avatar, Button, Card, DateStepper, ErrorText, Ionicons, Loading, Row, Screen, SectionTitle, styles } from '@/components/ui';
import { PlanCard } from '@/components/shared';

export default function Assign() {
  const { id, athlete } = useLocalSearchParams<{ id: string; athlete?: string }>();
  const [picked, setPicked] = useState<Set<string>>(new Set(athlete ? [athlete] : []));
  const [start, setStart] = useState(today());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data } = useLoader(async () => {
    const [p, a, act] = await Promise.all([
      supabase.from('plans').select('*').eq('id', id).single(),
      supabase.from('athletes').select('*').order('full_name'),
      supabase.from('plans').select('athlete_id, title, category').eq('status', 'active'),
    ]);
    return { plan: must(p) as Plan, athletes: must(a) as Athlete[], active: must(act) as { athlete_id: string; title: string; category: string }[] };
  }, [id]);

  if (!data) return <Loading />;
  const { plan, athletes } = data;
  const current = new Map(data.active.filter((x) => x.category === plan.category).map((x) => [x.athlete_id, x.title]));

  const toggle = (aid: string) =>
    setPicked((s) => {
      const n = new Set(s);
      n.has(aid) ? n.delete(aid) : n.add(aid);
      return n;
    });

  async function assign() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc('assign_plan', { p_plan: id, p_athletes: [...picked], p_start: start });
    setBusy(false);
    if (error) return setError(error.message);
    if (athlete) router.dismissTo(`/coach/athlete/${athlete}`);
    else router.back();
  }

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: 'Assign plan' }} />
      <PlanCard plan={plan} />
      <DateStepper label="Starts" value={start} onChange={setStart} />
      <SectionTitle
        action={
          <Button
            title={picked.size === athletes.length ? 'Clear' : 'Select all'}
            variant="ghost"
            small
            onPress={() => setPicked(picked.size === athletes.length ? new Set() : new Set(athletes.map((a) => a.id)))}
          />
        }
      >
        Athletes
      </SectionTitle>
      {athletes.map((a) => {
        const on = picked.has(a.id);
        const replacing = current.get(a.id);
        return (
          <Card key={a.id} onPress={() => toggle(a.id)} style={on ? { borderColor: colors.blue } : undefined}>
            <Row>
              <Avatar name={a.full_name} size={34} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{a.full_name}</Text>
                {replacing ? <Text style={styles.small}>Replaces current {categoryLabel(plan.category).toLowerCase()}: {replacing}</Text> : null}
              </View>
              <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? colors.blue : colors.muted} />
            </Row>
          </Card>
        );
      })}
      <Text style={styles.hint}>Each athlete gets their own copy, so you can tweak it per person later. Their previous plan of this type moves to history.</Text>
      <ErrorText>{error}</ErrorText>
      <Button title={`Assign to ${picked.size} athlete${picked.size === 1 ? '' : 's'}`} icon="send" onPress={assign} loading={busy} disabled={!picked.size} />
    </Screen>
  );
}
