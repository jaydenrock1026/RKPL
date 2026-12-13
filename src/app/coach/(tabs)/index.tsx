import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { must, useLoader } from '@/lib/useQuery';
import { relative, today } from '@/lib/dates';
import type { Athlete, Checkin, Competition, Plan } from '@/lib/types';
import { Logo } from '@/components/Logo';
import { Avatar, Badge, Button, Card, Empty, ErrorText, IconButton, Row, Screen, SectionTitle, Stat, styles } from '@/components/ui';
import { CompetitionCard, PlanCard } from '@/components/shared';
import { colors } from '@/lib/theme';

export default function CoachHome() {
  const { profile, signOut } = useAuth();
  const { data, refreshing, refresh, error } = useLoader(async () => {
    const [athletes, checkins, comps, plans] = await Promise.all([
      supabase.from('athletes').select('*').order('full_name'),
      supabase.from('checkins').select('*').eq('checkin_date', today()),
      supabase.from('competitions').select('*').gte('comp_date', today()).order('comp_date').limit(3),
      supabase.from('plans').select('*').not('athlete_id', 'is', null).order('assigned_at', { ascending: false }).limit(5),
    ]);
    return {
      athletes: must(athletes) as Athlete[],
      checkins: must(checkins) as Checkin[],
      comps: must(comps) as Competition[],
      plans: must(plans) as Plan[],
    };
  });

  const athletes = data?.athletes ?? [];
  const byId = new Map(athletes.map((a) => [a.id, a]));
  const checkedIn = new Set((data?.checkins ?? []).map((c) => c.athlete_id));
  const missing = athletes.filter((a) => !checkedIn.has(a.id));
  const first = profile?.full_name?.split(' ')[0];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Logo size="sm" />
        <IconButton icon="log-out-outline" label="Sign out" onPress={signOut} color={colors.muted} />
      </Row>
      <View>
        <Text style={styles.eyebrow}>COACH DASHBOARD</Text>
        <Text style={styles.h1}>{first ? `Let’s work, ${first}.` : 'Let’s work.'}</Text>
      </View>
      <ErrorText>{error}</ErrorText>

      <Row>
        <Stat label="Athletes" value={athletes.length} icon="people" />
        <Stat label="Weighed in today" value={checkedIn.size} icon="checkmark-done" tone={colors.green} />
        <Stat label="Missing" value={missing.length} icon="alert-circle" tone={missing.length ? colors.amber : colors.muted} />
      </Row>

      {!athletes.length && data ? (
        <Empty
          icon="person-add-outline"
          title="Add your first athlete"
          body="They’ll get the athlete app when they sign up with the same email."
          action={<Button title="Add athlete" icon="add" small onPress={() => router.push('/coach/athlete-edit')} />}
        />
      ) : null}

      {data?.checkins.filter((c) => !c.coach_note).length ? (
        <>
          <SectionTitle>Weigh-ins to answer</SectionTitle>
          {data.checkins
            .filter((c) => !c.coach_note)
            .map((c) => {
              const a = byId.get(c.athlete_id);
              const ref = c.am_weight ?? c.pm_weight;
              const over = a?.weight_class && ref != null ? Number(ref) - Number(a.weight_class) : null;
              return (
                <Card key={c.id} onPress={() => router.push({ pathname: '/coach/athlete/[id]', params: { id: c.athlete_id, tab: 'checkins' } })}>
                  <Row>
                    <Avatar name={a?.full_name ?? '?'} size={34} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{a?.full_name}</Text>
                      <Text style={styles.small}>
                        AM {c.am_weight != null ? Number(c.am_weight).toFixed(1) : '—'} · PM {c.pm_weight != null ? Number(c.pm_weight).toFixed(1) : '—'}
                        {a?.weight_class ? ` · class ${a.weight_class}` : ''}
                        {c.p1_pre != null && c.p1_post != null ? ` · prac −${(Number(c.p1_pre) - Number(c.p1_post)).toFixed(1)}` : ''}
                      </Text>
                    </View>
                    {over != null ? <Badge label={over <= 0 ? 'ON WEIGHT' : `+${over.toFixed(1)}`} tone={over <= 0 ? 'green' : 'amber'} /> : null}
                    <Text style={[styles.small, { color: colors.blue }]}>Reply ›</Text>
                  </Row>
                </Card>
              );
            })}
        </>
      ) : null}

      {missing.length ? (
        <>
          <SectionTitle>No weigh-in today</SectionTitle>
          <Card style={{ gap: 0, paddingVertical: 4 }}>
            {missing.map((a, i) => (
              <Card
                key={a.id}
                onPress={() => router.push(`/coach/athlete/${a.id}`)}
                style={{ borderWidth: 0, paddingHorizontal: 0, borderTopWidth: i ? 1 : 0, borderRadius: 0, backgroundColor: 'transparent' }}
              >
                <Row>
                  <Avatar name={a.full_name} size={34} />
                  <Text style={[styles.cardTitle, { flex: 1 }]}>{a.full_name}</Text>
                  <Badge label={a.user_id ? 'NO WEIGH-IN' : 'NOT SIGNED UP'} tone={a.user_id ? 'amber' : 'gray'} />
                </Row>
              </Card>
            ))}
          </Card>
        </>
      ) : null}

      <SectionTitle action={<Button title="Calendar" variant="ghost" small onPress={() => router.push('/coach/calendar')} />}>
        Upcoming competitions
      </SectionTitle>
      {data?.comps.length ? (
        data.comps.map((c) => (
          <CompetitionCard
            key={c.id}
            comp={c}
            athleteName={c.athlete_id ? byId.get(c.athlete_id)?.full_name : 'Team'}
            onPress={() => router.push({ pathname: '/coach/competition', params: { id: c.id } })}
          />
        ))
      ) : (
        <Text style={styles.body}>Nothing scheduled.</Text>
      )}

      <SectionTitle>Recently assigned</SectionTitle>
      {data?.plans.length ? (
        data.plans.map((p) => (
          <View key={p.id} style={{ gap: 4 }}>
            <PlanCard plan={p} onPress={() => router.push(`/coach/plan/${p.id}`)} />
            <Text style={[styles.small, { marginLeft: 4 }]}>
              {byId.get(p.athlete_id ?? '')?.full_name ?? 'Athlete'} · {p.assigned_at ? relative(p.assigned_at) : ''}
            </Text>
          </View>
        ))
      ) : (
        <Text style={styles.body}>No plans assigned yet.</Text>
      )}
    </Screen>
  );
}
