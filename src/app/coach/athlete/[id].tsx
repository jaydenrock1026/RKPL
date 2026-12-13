import { useState } from 'react';
import { Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { must, useLoader } from '@/lib/useQuery';
import { sendPush } from '@/lib/notifications';
import { addDays, prettyDate, today } from '@/lib/dates';
import type { Athlete, Checkin, Competition, Plan } from '@/lib/types';
import { Avatar, Badge, Button, Card, Chip, ErrorText, IconButton, Loading, Row, Screen, SectionTitle, styles } from '@/components/ui';
import { CompetitionCard, PlanCard, WeighInRow, WeightTrend } from '@/components/shared';

type Tab = 'plans' | 'checkins' | 'progress';

export default function AthleteProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tab: startTab } = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(startTab ?? 'plans');
  const { data, refreshing, refresh, error, reload } = useLoader(async () => {
    const [a, plans, checkins, comps, done] = await Promise.all([
      supabase.from('athletes').select('*').eq('id', id).single(),
      supabase.from('plans').select('*').eq('athlete_id', id).order('assigned_at', { ascending: false }),
      supabase.from('checkins').select('*').eq('athlete_id', id).order('checkin_date', { ascending: false }).limit(60),
      supabase.from('competitions').select('*').gte('comp_date', today()).or(`athlete_id.is.null,athlete_id.eq.${id}`).order('comp_date').limit(3),
      supabase.from('workout_completions').select('id', { count: 'exact', head: true }).eq('athlete_id', id).gte('completed_on', addDays(today(), -30)),
    ]);
    if (done.error) throw new Error(done.error.message);
    return {
      athlete: must(a) as Athlete,
      plans: must(plans) as Plan[],
      checkins: must(checkins) as Checkin[],
      comps: must(comps) as Competition[],
      done30: done.count ?? 0,
    };
  }, [id]);

  if (!data) return error ? <Screen edges={['bottom']}><ErrorText>{error}</ErrorText></Screen> : <Loading />;
  const { athlete: a, plans, checkins, comps } = data;
  const active = plans.filter((p) => p.status === 'active');
  const past = plans.filter((p) => p.status === 'archived');
  const last = checkins[0];

  async function reply(id: string, note: string) {
    const { error } = await supabase.rpc('reply_to_weighin', { p_checkin: id, p_note: note });
    if (error) return;
    if (a.user_id) {
      const { data: p } = await supabase.from('profiles').select('push_token').eq('id', a.user_id).maybeSingle();
      if (p?.push_token) await sendPush([p.push_token], 'Coach replied to your weigh-in', note.slice(0, 140));
    }
    await reload();
  }

  return (
    <Screen edges={['bottom']} refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <IconButton icon="create-outline" label="Edit athlete" onPress={() => router.push({ pathname: '/coach/athlete-edit', params: { id } })} />
          ),
        }}
      />
      <Row>
        <Avatar name={a.full_name} size={64} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.h1}>{a.full_name}</Text>
          <Text style={styles.small}>{[a.weight_class && `${a.weight_class} lbs`, a.school, a.grade].filter(Boolean).join(' · ')}</Text>
          {!a.user_id ? <Badge label="WAITING FOR SIGN-UP" tone="gray" /> : null}
        </View>
      </Row>
      {a.goal || a.notes ? (
        <Card>
          {a.goal ? <Text style={styles.cardTitle}>Goal: {a.goal}</Text> : null}
          {a.notes ? <Text style={styles.body}>{a.notes}</Text> : null}
          <Text style={styles.hint}>{a.email}</Text>
        </Card>
      ) : null}

      <Row>
        <Button title="Assign plan" icon="add-circle-outline" small style={{ flex: 1 }} onPress={() => router.push({ pathname: '/coach/pick-plan', params: { athlete: id } })} />
        <Button title="Message" icon="chatbubble-outline" variant="secondary" small style={{ flex: 1 }} onPress={() => router.push({ pathname: '/coach/compose', params: { to: id } })} />
      </Row>

      <Card>
        <Text style={styles.small}>LAST WEIGH-IN</Text>
        <Text style={styles.cardTitle}>{last ? prettyDate(last.checkin_date) + (last.checkin_date === today() ? ' — today' : '') : 'Never'}</Text>
        {last ? <Text style={styles.body}>AM {last.am_weight != null ? Number(last.am_weight).toFixed(1) : '—'} · PM {last.pm_weight != null ? Number(last.pm_weight).toFixed(1) : '—'}{a.weight_class ? ` · class ${a.weight_class}` : ''}</Text> : null}
      </Card>

      {comps.length ? (
        <>
          <SectionTitle>Next competition</SectionTitle>
          <CompetitionCard comp={comps[0]} />
        </>
      ) : null}

      <Row>
        <Chip label={`Plans (${active.length})`} active={tab === 'plans'} onPress={() => setTab('plans')} />
        <Chip label="Weigh-ins" active={tab === 'checkins'} onPress={() => setTab('checkins')} />
        <Chip label="Progress" active={tab === 'progress'} onPress={() => setTab('progress')} />
      </Row>

      {tab === 'plans' ? (
        <>
          <SectionTitle>Active</SectionTitle>
          {active.length ? active.map((p) => <PlanCard key={p.id} plan={p} onPress={() => router.push(`/coach/plan/${p.id}`)} />) : <Text style={styles.body}>No active plans.</Text>}
          <SectionTitle>Previous</SectionTitle>
          {past.length ? past.map((p) => <PlanCard key={p.id} plan={p} onPress={() => router.push(`/coach/plan/${p.id}`)} />) : <Text style={styles.body}>None yet.</Text>}
        </>
      ) : null}

      {tab === 'checkins' ? (checkins.length ? checkins.map((c) => <WeighInRow key={c.id} c={c} weightClass={a.weight_class} onReply={(note) => reply(c.id, note)} />) : <Text style={styles.body}>No weigh-ins yet.</Text>) : null}

      {tab === 'progress' ? <WeightTrend checkins={checkins} weightClass={a.weight_class} completions30={data.done30} /> : null}
    </Screen>
  );
}
