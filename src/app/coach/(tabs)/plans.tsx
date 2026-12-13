import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { must, useLoader } from '@/lib/useQuery';
import { CATEGORIES, type Plan, type PlanCategory } from '@/lib/types';
import { Button, Chip, Empty, ErrorText, Header, Screen, SectionTitle, styles } from '@/components/ui';
import { PlanCard } from '@/components/shared';

export default function Plans() {
  const [cat, setCat] = useState<PlanCategory | 'all'>('all');
  const { data, refreshing, refresh, error } = useLoader(async () => {
    return must(await supabase.from('plans').select('*').is('athlete_id', null).order('updated_at', { ascending: false })) as Plan[];
  });

  const list = (data ?? []).filter((p) => cat === 'all' || p.category === cat);
  const templates = list.filter((p) => p.is_template);
  const drafts = list.filter((p) => !p.is_template);

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Header eyebrow="PLAN BUILDER" title="Plans" right={<Button title="New" icon="add" small onPress={() => router.push('/coach/plan/new')} />} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="All" active={cat === 'all'} onPress={() => setCat('all')} />
        {CATEGORIES.map((c) => (
          <Chip key={c.key} label={c.label} icon={c.icon as never} active={cat === c.key} onPress={() => setCat(c.key)} />
        ))}
      </ScrollView>
      <ErrorText>{error}</ErrorText>
      {data && !list.length ? (
        <Empty
          icon="clipboard-outline"
          title="No plans here yet"
          body="Build a workout, weekly schedule, meal or recovery plan, save it as a template and assign it to anyone."
          action={<Button title="Create a plan" icon="add" small onPress={() => router.push('/coach/plan/new')} />}
        />
      ) : null}
      {templates.length ? <SectionTitle>Templates</SectionTitle> : null}
      {templates.map((p) => (
        <PlanCard key={p.id} plan={p} onPress={() => router.push(`/coach/plan/${p.id}`)} />
      ))}
      {drafts.length ? <SectionTitle>Drafts</SectionTitle> : null}
      {drafts.map((p) => (
        <PlanCard key={p.id} plan={p} onPress={() => router.push(`/coach/plan/${p.id}`)} />
      ))}
      {list.length ? <Text style={[styles.hint, { textAlign: 'center' }]}>Assigned copies live on each athlete’s profile.</Text> : null}
    </Screen>
  );
}
