import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { confirmDestructive } from '@/lib/confirm';
import { useAuth } from '@/lib/auth';
import { addDays, isoDate, today } from '@/lib/dates';
import type { Athlete, Competition } from '@/lib/types';
import { Button, Chip, DateStepper, ErrorText, Field, Row, Screen, styles } from '@/components/ui';

const pad = (n: number) => String(n).padStart(2, '0');

/** Add/edit a competition. Coaches pick who's competing; athletes add their own. */
export function CompetitionForm({ mode }: { mode: 'coach' | 'athlete' }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { profile, athlete } = useAuth();
  const isAthlete = mode === 'athlete';
  const [owner, setOwner] = useState<string | null>(null);
  const [athletes, setAthletes] = useState<Pick<Athlete, 'id' | 'full_name'>[]>([]);
  const [name, setName] = useState('');
  const [date, setDate] = useState(addDays(today(), 7));
  const [location, setLocation] = useState('');
  const [weightClass, setWeightClass] = useState('');
  const [hasWeighIn, setHasWeighIn] = useState(false);
  const [weighDate, setWeighDate] = useState(addDays(today(), 7));
  const [weighTime, setWeighTime] = useState('07:00');
  const [who, setWho] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAthlete) supabase.from('athletes').select('id, full_name').order('full_name').then(({ data }) => setAthletes((data as never) ?? []));
    if (isAthlete && !id && athlete?.weight_class) setWeightClass(athlete.weight_class);
    if (!id) return;
    supabase.from('competitions').select('*').eq('id', id).single().then(({ data }) => {
      const c = data as Competition | null;
      if (!c) return;
      setName(c.name);
      setDate(c.comp_date);
      setLocation(c.location ?? '');
      setWeightClass(c.weight_class ?? '');
      setWho(c.athlete_id);
      setOwner(c.created_by ?? null);
      setNotes(c.notes ?? '');
      if (c.weigh_in_at) {
        const d = new Date(c.weigh_in_at);
        setHasWeighIn(true);
        setWeighDate(isoDate(d));
        setWeighTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
      }
    });
  }, [id, isAthlete, athlete?.weight_class]);

  async function save() {
    let weigh_in_at: string | null = null;
    if (hasWeighIn) {
      const m = weighTime.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
      if (!m) return setError('Weigh-in time should look like 07:00 or 6:30 pm');
      let h = Number(m[1]);
      if (m[3]?.toLowerCase() === 'pm' && h < 12) h += 12;
      if (m[3]?.toLowerCase() === 'am' && h === 12) h = 0;
      const [y, mo, d] = weighDate.split('-').map(Number);
      weigh_in_at = new Date(y, mo - 1, d, h, Number(m[2])).toISOString();
    }
    setBusy(true);
    setError(null);
    const row: Record<string, unknown> & { athlete_id: string | null } = { name: name.trim(), comp_date: date, location: location.trim() || null, weight_class: weightClass.trim() || null, weigh_in_at, athlete_id: who, notes: notes.trim() || null };
    if (isAthlete) {
      if (!athlete) return setBusy(false);
      row.athlete_id = athlete.id;
    }
    const res = id
      ? await supabase.from('competitions').update(row).eq('id', id)
      : await supabase
          .from('competitions')
          .insert({ ...row, coach_id: isAthlete ? athlete!.coach_id : profile!.id, created_by: profile!.id });
    setBusy(false);
    if (res.error) return setError(res.error.message);
    router.back();
  }

  function remove() {
    confirmDestructive('Delete competition?', 'This can’t be undone.', 'Delete', async () => {
          const { error } = await supabase.from('competitions').delete().eq('id', id!);
          if (error) return setError(error.message);
          router.back();
        });
  }

  const readOnly = isAthlete && !!id && owner !== profile?.id;

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: readOnly ? 'Competition' : id ? 'Edit competition' : 'Add competition' }} />
      {readOnly ? (
        <Text style={styles.body}>Your coach added this one, so only your coach can change it.</Text>
      ) : null}
      {isAthlete && !id ? <Text style={styles.body}>Add a tournament you’re entered in. Your coach sees it too.</Text> : null}
      <Field label="Tournament name" value={name} onChangeText={setName} placeholder="Suffolk County Championships" />
      <DateStepper label="Competition date" value={date} onChange={(d) => { setDate(d); if (!hasWeighIn) setWeighDate(d); }} />
      <Field label="Location" value={location} onChangeText={setLocation} placeholder="Hofstra University" />
      <Field label="Weight class" value={weightClass} onChangeText={setWeightClass} placeholder="157" keyboardType="numbers-and-punctuation" />

      {!isAthlete ? (
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Who’s competing</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip label="Whole team" active={who === null} onPress={() => setWho(null)} />
          {athletes.map((a) => (
            <Chip key={a.id} label={a.full_name} active={who === a.id} onPress={() => setWho(a.id)} />
          ))}
        </View>
      </View>
      ) : null}

      <Row>
        <Chip label="No weigh-in time" active={!hasWeighIn} onPress={() => setHasWeighIn(false)} />
        <Chip label="Set weigh-in" icon="scale-outline" active={hasWeighIn} onPress={() => setHasWeighIn(true)} />
      </Row>
      {hasWeighIn ? (
        <>
          <DateStepper label="Weigh-in date" value={weighDate} onChange={setWeighDate} />
          <Field label="Weigh-in time" value={weighTime} onChangeText={setWeighTime} placeholder="07:00 or 6:30 pm" />
        </>
      ) : null}
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Bus leaves 5:45am. Bring singlet + headgear." />
      <ErrorText>{error}</ErrorText>
      {!readOnly ? <Button title="Save" icon="checkmark" onPress={save} loading={busy} disabled={!name.trim()} /> : null}
      {id && !readOnly ? <Button title="Delete" variant="danger" onPress={remove} /> : null}
    </Screen>
  );
}
