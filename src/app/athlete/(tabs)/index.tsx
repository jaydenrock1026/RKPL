import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { must, useLoader } from '@/lib/useQuery';
import { addDays, prettyDate, relative, sectionsForToday, today, todayDay } from '@/lib/dates';
import { TRAINING, type Checkin, type Competition, type Completion, type Message, type Plan } from '@/lib/types';
import { colors } from '@/lib/theme';
import { Logo } from '@/components/Logo';
import { Button, Card, Empty, ErrorText, IconButton, Ionicons, Row, Screen, SectionTitle, Stat, styles } from '@/components/ui';
import { CompetitionCard, SectionBlock } from '@/components/shared';

type Inbox = { read_at: string | null; messages: Message | null };

export default function AthleteToday() {
  const { athlete, profile, signOut, refresh: refreshAuth } = useAuth();
  const aid = athlete?.id ?? '';
  const { data, refreshing, refresh, error, setData } = useLoader(async () => {
    if (!aid) return null;
    const [plans, checkin, comps, done, inbox, week] = await Promise.all([
      supabase.from('plans').select('*').eq('athlete_id', aid).eq('status', 'active').order('assigned_at', { ascending: false }),
      supabase.from('checkins').select('*').eq('athlete_id', aid).eq('checkin_date', today()).maybeSingle(),
      supabase.from('competitions').select('*').gte('comp_date', today()).order('comp_date').limit(2),
      supabase.from('workout_completions').select('*').eq('athlete_id', aid).eq('completed_on', today()),
      supabase.from('message_recipients').select('read_at, messages(*)').eq('athlete_id', aid).order('message_id').limit(20),
      supabase.from('workout_completions').select('id', { count: 'exact', head: true }).eq('athlete_id', aid).gte('completed_on', addDays(today(), -6)),
    ]);
    const msgs = ((must(inbox) as unknown as Inbox[]) ?? []).filter((m) => m.messages).sort((a, b) => b.messages!.created_at.localeCompare(a.messages!.created_at));
    return {
      plans: must(plans) as Plan[],
      checkin: must(checkin) as Checkin | null,
      comps: must(comps) as Competition[],
      done: must(done) as Completion[],
      latest: msgs[0] ?? null,
      week: week.count ?? 0,
    };
  }, [aid]);

  if (!athlete) {
    return (
      <Screen>
        <Empty icon="person-outline" title="Almost in" body="Your coach hasn’t set up the team yet. Once they sign in, you’ll be added automatically." action={<Row><Button title="Check again" small onPress={refreshAuth} /><Button title="Sign out" variant="secondary" small onPress={signOut} /></Row>} />
      </Screen>
    );
  }

  const training = (data?.plans ?? []).filter((p) => TRAINING.includes(p.category));
  const meal = data?.plans.find((p) => p.category === 'meal');
  const recovery = data?.plans.find((p) => p.category === 'recovery');
  const isDone = (planId: string, idx: number) => !!data?.done.find((d) => d.plan_id === planId && d.section_index === idx);

  async function toggle(planId: string, idx: number) {
    if (!data) return;
    const existing = data.done.find((d) => d.plan_id === planId && d.section_index === idx);
    if (existing) {
      setData({ ...data, done: data.done.filter((d) => d.id !== existing.id), week: data.week - 1 });
      await supabase.from('workout_completions').delete().eq('id', existing.id);
    } else {
      const { data: row } = await supabase
        .from('workout_completions')
        .insert({ plan_id: planId, athlete_id: aid, section_index: idx, completed_on: today() })
        .select('*')
        .single();
      if (row) setData({ ...data, done: [...data.done, row as Completion], week: data.week + 1 });
    }
  }

  const first = (profile?.full_name || athlete.full_name).split(' ')[0];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Logo size="sm" />
        <IconButton icon="log-out-outline" label="Sign out" onPress={signOut} color={colors.muted} />
      </Row>
      <View>
        <Text style={styles.eyebrow}>{prettyDate(today()).toUpperCase()}</Text>
        <Text style={styles.h1}>Ready, {first}?</Text>
      </View>
      <ErrorText>{error}</ErrorText>

      {data?.checkin ? (
        <Card style={{ borderColor: colors.green + '66' }}>
          <Row>
            <Ionicons name="checkmark-circle" size={24} color={colors.green} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Weighed in today</Text>
              <Text style={styles.small}>
                Morning {data.checkin.am_weight != null ? Number(data.checkin.am_weight).toFixed(1) : '—'} · Night {data.checkin.pm_weight != null ? Number(data.checkin.pm_weight).toFixed(1) : '—'}
              </Text>
            </View>
            <Button title={data.checkin.pm_weight == null ? "Add night" : "Edit"} variant="ghost" small onPress={() => router.push('/athlete/checkin')} />
          </Row>
          {data.checkin.coach_note ? (
            <View style={{ marginTop: 6, padding: 12, borderRadius: 10, backgroundColor: colors.blueSoft, borderWidth: 1, borderColor: colors.blue + '55' }}>
              <Text style={[styles.hint, { color: colors.blue }]}>COACH</Text>
              <Text style={[styles.cardTitle, { fontSize: 15 }]}>{data.checkin.coach_note}</Text>
            </View>
          ) : (
            <Text style={styles.hint}>Your coach will reply here.</Text>
          )}
        </Card>
      ) : (
        <Card onPress={() => router.push('/athlete/checkin')} style={{ backgroundColor: colors.blue, borderColor: colors.blue }}>
          <Row>
            <Ionicons name="scale" size={28} color="#fff" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: '#fff' }]}>Log your weight</Text>
              <Text style={{ color: '#ffffffcc' }}>Morning and night — takes 5 seconds.</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </Row>
        </Card>
      )}

      <Row>
        <Stat label="Workouts this week" value={data?.week ?? 0} icon="barbell" />
        <Stat label="Next comp" value={data?.comps[0] ? new Date(data.comps[0].comp_date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'} icon="trophy" tone={colors.amber} />
      </Row>

      <SectionTitle action={<Button title="Progress" variant="ghost" small onPress={() => router.push('/athlete/progress')} />}>
        {`Today’s training · ${todayDay()}`}
      </SectionTitle>
      {training.length ? (
        training.map((p) => {
          const todays = sectionsForToday(p.sections);
          return (
            <View key={p.id} style={{ gap: 8 }}>
              <Text style={styles.small} onPress={() => router.push(`/athlete/plan/${p.id}`)}>
                {p.title.toUpperCase()} ›
              </Text>
              {todays.length ? (
                todays.map(({ s, index }) => <SectionBlock key={index} section={s} done={isDone(p.id, index)} onToggle={() => toggle(p.id, index)} />)
              ) : (
                <Card>
                  <Text style={styles.body}>Nothing scheduled from this plan today. Rest up.</Text>
                </Card>
              )}
            </View>
          );
        })
      ) : data ? (
        <Empty icon="barbell-outline" title="No training assigned" body="Your coach’s workouts show up here." />
      ) : null}

      <SectionTitle>Today’s meals</SectionTitle>
      {meal ? (
        sectionsForToday(meal.sections).map(({ s, index }) => <SectionBlock key={index} section={s} />)
      ) : (
        <Text style={styles.body}>No meal plan assigned.</Text>
      )}

      <SectionTitle>Recovery</SectionTitle>
      {recovery ? (
        sectionsForToday(recovery.sections).map(({ s, index }) => <SectionBlock key={index} section={s} />)
      ) : (
        <Text style={styles.body}>No recovery plan assigned.</Text>
      )}

      {data?.comps.length ? (
        <>
          <SectionTitle>Upcoming competitions</SectionTitle>
          {data.comps.map((c) => <CompetitionCard key={c.id} comp={c} />)}
        </>
      ) : null}

      {data?.latest?.messages ? (
        <>
          <SectionTitle>From your coach</SectionTitle>
          <Card onPress={() => router.push('/athlete/inbox')} style={!data.latest.read_at ? { borderColor: colors.blue } : undefined}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={[styles.cardTitle, { flex: 1 }]} numberOfLines={2}>{data.latest.messages.subject || 'Message'}</Text>
              <Text style={styles.small}>{relative(data.latest.messages.created_at)}</Text>
            </Row>
            <Text style={styles.body} numberOfLines={2}>{data.latest.messages.body}</Text>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
