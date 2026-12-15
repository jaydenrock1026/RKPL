import { useCallback, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { addDays, prettyDate, today } from '@/lib/dates';
import type { Checkin } from '@/lib/types';
import { colors, fonts, radius } from '@/lib/theme';
import { Button, Card, Chip, ErrorText, Field, Header, IconButton, Ionicons, Row, Screen, styles, type IconName } from '@/components/ui';
import { WeighInRow } from '@/components/shared';

type Slot = 'am' | 'practice' | 'pm';
type Key = 'am_weight' | 'pm_weight' | 'p1_pre' | 'p1_post' | 'p2_pre' | 'p2_post';
const KEYS: Key[] = ['am_weight', 'pm_weight', 'p1_pre', 'p1_post', 'p2_pre', 'p2_post'];
const EMPTY: Record<Key, string> = { am_weight: '', pm_weight: '', p1_pre: '', p1_post: '', p2_pre: '', p2_post: '' };
const fmt1 = (v: number | null | undefined) => (v == null ? '' : Number(v).toFixed(1));

/** Big weight entry with ±0.2 lb steppers. */
function WeightBox({ label, icon, value, onChange, hint }: { label: string; icon: IconName; value: string; onChange: (v: string) => void; hint?: string }) {
  const step = (d: number) => {
    const n = Number(value || hint || 0);
    if (!n) return;
    onChange((Math.round((n + d) * 10) / 10).toFixed(1));
  };
  return (
    <Card style={{ gap: 10 }}>
      <Row>
        <Ionicons name={icon} size={20} color={colors.blue} />
        <Text style={[styles.cardTitle, { flex: 1 }]}>{label}</Text>
        {value ? (
          <Button title="Clear" variant="ghost" small onPress={() => onChange('')} />
        ) : null}
      </Row>
      <Row>
        <IconButton icon="remove" label={`${label} minus 0.2`} onPress={() => step(-0.2)} />
        <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2, borderRadius: radius.sm + 2, borderWidth: 1, borderColor: value ? colors.blue : colors.border, paddingVertical: 6 }}>
          <TextInput
            value={value}
            onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ''))}
            keyboardType="decimal-pad"
            placeholder={hint ?? '000.0'}
            placeholderTextColor={colors.muted}
            accessibilityLabel={`${label} weight in pounds`}
            style={{ flex: 1, minWidth: 0, borderWidth: 0, ...({ outlineStyle: 'none' } as object), color: colors.text, fontFamily: fonts.black, fontSize: 36, textAlign: 'center', padding: 0 }}
          />
          <Text style={{ color: colors.muted, fontFamily: fonts.bold, fontSize: 15, marginRight: 14 }}>lbs</Text>
        </View>
        <IconButton icon="add" label={`${label} plus 0.2`} onPress={() => step(0.2)} />
      </Row>
    </Card>
  );
}

export default function WeighIn() {
  const { athlete } = useAuth();
  const [w, setW] = useState<Record<Key, string>>(EMPTY);
  const [notes, setNotes] = useState('');
  const [history, setHistory] = useState<Checkin[]>([]);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hour = new Date().getHours();
  const [focus, setFocus] = useState<Slot>(hour < 11 ? 'am' : hour < 20 ? 'practice' : 'pm');
  const [prac, setPrac] = useState<1 | 2>(1);
  const set = (k: Key) => (v: string) => {
    setSaved(null);
    setW((s) => ({ ...s, [k]: v }));
  };

  const load = useCallback(async () => {
    if (!athlete) return;
    const { data } = await supabase.from('checkins').select('*').eq('athlete_id', athlete.id).gte('checkin_date', addDays(today(), -13)).order('checkin_date', { ascending: false });
    const rows = (data as Checkin[]) ?? [];
    setHistory(rows);
    const t = rows.find((r) => r.checkin_date === today());
    setW(t ? (Object.fromEntries(KEYS.map((k) => [k, fmt1(t[k])])) as Record<Key, string>) : EMPTY);
    setNotes(t?.notes ?? '');
    if (t && t.p1_post != null && t.p2_post == null) setPrac(2);
  }, [athlete]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const last = history.find((r) => r.checkin_date !== today()) ?? history[0];
  const lastWeight = last ? fmt1(last.pm_weight ?? last.am_weight ?? last.p1_post) || undefined : undefined;
  const latestToday = w.p2_post || w.p1_post || w.am_weight || lastWeight;
  const anyValue = KEYS.some((k) => w[k]);

  async function save() {
    if (!athlete) return;
    const vals = Object.fromEntries(KEYS.map((k) => [k, w[k] ? Number(w[k]) : null])) as Record<Key, number | null>;
    if (!KEYS.some((k) => vals[k] != null)) return setError('Enter at least one weight.');
    for (const k of KEYS) {
      const v = vals[k];
      if (v != null && (isNaN(v) || v < 50 || v > 400)) return setError('Weight should be between 50 and 400 lbs.');
    }
    setBusy(true);
    setError(null);
    const { error } = await supabase
      .from('checkins')
      .upsert({ athlete_id: athlete.id, checkin_date: today(), ...vals, notes: notes.trim() || null }, { onConflict: 'athlete_id,checkin_date' });
    setBusy(false);
    if (error) return setError(error.message);
    setSaved(new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }));
    load();
  }

  const recent = history.filter((r) => r.checkin_date !== today()).slice(0, 6);
  const todayNote = history.find((r) => r.checkin_date === today())?.coach_note;
  const post: Key = prac === 1 ? 'p1_post' : 'p2_post';

  return (
    <Screen>
      <Header
        eyebrow={prettyDate(today()).toUpperCase()}
        title="Weigh-in"
        right={<Button title="History" icon="calendar-outline" variant="secondary" small onPress={() => router.push('/athlete/weights')} />}
      />
      {todayNote ? (
        <Card style={{ borderColor: colors.blue, backgroundColor: colors.blueSoft }}>
          <Text style={[styles.hint, { color: colors.blue }]}>COACH REPLIED</Text>
          <Text style={[styles.cardTitle, { fontSize: 15 }]}>{todayNote}</Text>
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="Morning" icon="sunny-outline" active={focus === 'am'} onPress={() => setFocus('am')} />
        <Chip label="Practice" icon="barbell-outline" active={focus === 'practice'} onPress={() => setFocus('practice')} />
        <Chip label="Night" icon="moon-outline" active={focus === 'pm'} onPress={() => setFocus('pm')} />
      </View>

      {focus === 'am' ? <WeightBox label="Morning weight" icon="sunny-outline" value={w.am_weight} onChange={set('am_weight')} hint={lastWeight} /> : null}
      {focus === 'pm' ? <WeightBox label="Night weight" icon="moon-outline" value={w.pm_weight} onChange={set('pm_weight')} hint={latestToday} /> : null}
      {focus === 'practice' ? (
        <>
          <Row>
            <Chip label="Practice 1" active={prac === 1} onPress={() => setPrac(1)} />
            <Chip label="Practice 2" active={prac === 2} onPress={() => setPrac(2)} />
          </Row>
          <WeightBox label={`After practice ${prac}`} icon="barbell-outline" value={w[post]} onChange={set(post)} hint={latestToday} />
        </>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[
          ['Morning', w.am_weight],
          ['After prac 1', w.p1_post],
          ['After prac 2', w.p2_post],
          ['Night', w.pm_weight],
        ].map(([k, v]) => (
          <Card key={k} style={{ flexBasis: '47%', flexGrow: 1, padding: 12 }}>
            <Text style={styles.hint}>{k}</Text>
            <Text style={{ color: v ? colors.text : colors.muted, fontFamily: fonts.bold, fontSize: 18 }}>{v || '—'}</Text>
          </Card>
        ))}
      </View>
      <Field label="Note (optional)" value={notes} onChangeText={setNotes} placeholder="Clothes on, after lifting, etc." />
      <ErrorText>{error}</ErrorText>
      {saved ? <Text style={[styles.body, { color: colors.green, textAlign: 'center' }]}>Saved at {saved} — your coach can see it.</Text> : null}
      <Button title="Save weight" icon="checkmark" onPress={save} loading={busy} disabled={!anyValue} />
      {recent.length ? (
        <>
          <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
            <Text style={styles.sectionTitle}>RECENT</Text>
            <Button title="See all days" variant="ghost" small onPress={() => router.push('/athlete/weights')} />
          </Row>
          {recent.map((c) => <WeighInRow key={c.id} c={c} />)}
        </>
      ) : null}
    </Screen>
  );
}
