import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { confirmDestructive } from '@/lib/confirm';
import { useAuth } from '@/lib/auth';
import type { Athlete } from '@/lib/types';
import { Button, Card, ErrorText, Field, Row, Screen, styles } from '@/components/ui';

export default function AthleteEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { profile } = useAuth();
  const [f, setF] = useState({ full_name: '', email: '', weight_class: '', school: '', grade: '', goal: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    if (!id) return;
    supabase.from('athletes').select('*').eq('id', id).single().then(({ data }) => {
      const a = data as Athlete | null;
      if (a) setF({ full_name: a.full_name, email: a.email, weight_class: a.weight_class ?? '', school: a.school ?? '', grade: a.grade ?? '', goal: a.goal ?? '', notes: a.notes ?? '' });
    });
  }, [id]);

  async function save() {
    setBusy(true);
    setError(null);
    const row = {
      full_name: f.full_name.trim(),
      email: f.email.trim().toLowerCase(),
      weight_class: f.weight_class.trim() || null,
      school: f.school.trim() || null,
      grade: f.grade.trim() || null,
      goal: f.goal.trim() || null,
      notes: f.notes.trim() || null,
    };
    const res = id
      ? await supabase.from('athletes').update(row).eq('id', id)
      : await supabase.from('athletes').insert({ ...row, coach_id: profile!.id });
    setBusy(false);
    if (res.error) return setError(res.error.message.includes('duplicate') ? 'That email is already on your roster.' : res.error.message);
    router.back();
  }

  function remove() {
    confirmDestructive('Remove athlete?', 'This deletes their plans, weigh-ins and messages. It can’t be undone.', 'Remove', async () => {
          const { error } = await supabase.from('athletes').delete().eq('id', id!);
          if (error) return setError(error.message);
          router.dismissTo('/coach/athletes');
        });
  }

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: id ? 'Edit athlete' : 'Add athlete' }} />
      {!id ? (
        <Card>
          <Text style={styles.body}>
            Send them the app and have them sign up with this exact email — their account links to this profile automatically.
          </Text>
        </Card>
      ) : null}
      <Field label="Full name" value={f.full_name} onChangeText={set('full_name')} placeholder="Jordan Torres" />
      <Field label="Email" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" placeholder="athlete@email.com" />
      <Row style={{ alignItems: 'flex-start' }}>
        <Field label="Weight class" value={f.weight_class} onChangeText={set('weight_class')} placeholder="157" keyboardType="numbers-and-punctuation" containerStyle={{ flex: 1 }} />
        <Field label="Grade" value={f.grade} onChangeText={set('grade')} placeholder="11th" containerStyle={{ flex: 1 }} />
      </Row>
      <Field label="School / club" value={f.school} onChangeText={set('school')} placeholder="East Islip HS" />
      <Field label="Season goal" value={f.goal} onChangeText={set('goal')} placeholder="Place at counties" />
      <Field label="Coach notes" value={f.notes} onChangeText={set('notes')} multiline placeholder="Injuries, focus areas, schedule…" />
      <ErrorText>{error}</ErrorText>
      <Button title={id ? 'Save changes' : 'Add athlete'} onPress={save} loading={busy} disabled={!f.full_name.trim() || !f.email.includes('@')} />
      {id ? <Button title="Remove athlete" variant="danger" onPress={remove} /> : null}
    </Screen>
  );
}
