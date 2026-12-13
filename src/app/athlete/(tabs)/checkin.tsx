import { useCallback, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { addDays, prettyDate, today } from '@/lib/dates';
import type { Checkin } from '@/lib/types';
import { colors, fonts, radius } from '@/lib/theme';
import { Button, Card, Chip, ErrorText, Field, Header, IconButton, Ionicons, Row, Screen, styles } from '@/components/ui';
import { WeighInRow } from '@/components/shared';

type Slot = 'am' | 'pm';

/** Big weight entry with ±0.2 lb steppers. */
function WeightBox({ label, icon, value, onChange, hint }: { label: string; icon: 'sunny-outline' | 'moon-outline'; value: string; onChange: (v: string) => void; hint?: string }) {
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
  const [am, setAm] = useState('');
  const [pm, setPm] = useState('');
  const [notes, setNotes] = useState('');
  const [history, setHistory] = useState<Checkin[]>([]);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focus, setFocus] = useState<Slot>(new Date().getHours() < 14 ? 'am' : 'pm');

  const load = useCallback(async () => {
    if (!athlete) return;
    const { data } = await supabase.from('checkins').select('*').eq('athlete_id', athlete.id).gte('checkin_date', addDays(today(), -13)).order('checkin_date', { ascending: false });
    const rows = (data as Checkin[]) ?? [];
    setHistory(rows);
    const t = rows.find((r) => r.checkin_date === today());
    setAm(t?.am_weight != null ? Number(t.am_weight).toFixed(1) : '');
    setPm(t?.pm_weight != null ? Number(t.pm_weight).toFixed(1) : '');
    setNotes(t?.notes ?? '');
  }, [athlete]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const last = history.find((r) => r.checkin_date !== today()) ?? history[0];
  const lastWeight = last ? Number(last.pm_weight ?? last.am_weight).toFixed(1) : undefined;

  async function save() {
    if (!athlete) return;
    const a = am ? Number(am) : null;
    const p = pm ? Number(pm) : null;
    if (a == null && p == null) return setError('Enter a morning or night weight.');
    for (const v of [a, p]) if (v != null && (isNaN(v) || v < 50 || v > 400)) return setError('Weight should be between 50 and 400 lbs.');
    setBusy(true);
    setError(null);
    const { error } = await supabase
      .from('checkins')
      .upsert({ athlete_id: athlete.id, checkin_date: today(), am_weight: a, pm_weight: p, notes: notes.trim() || null }, { onConflict: 'athlete_id,checkin_date' });
    setBusy(false);
    if (error) return setError(error.message);
    setSaved(new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }));
    load();
  }

  const recent = history.filter((r) => r.checkin_date !== today()).slice(0, 6);
  const todayNote = history.find((r) => r.checkin_date === today())?.coach_note;

  return (
    <Screen>
      <Header eyebrow={prettyDate(today()).toUpperCase()} title="Weigh-in" />
      {todayNote ? (
        <Card style={{ borderColor: colors.blue, backgroundColor: colors.blueSoft }}>
          <Text style={[styles.hint, { color: colors.blue }]}>COACH REPLIED</Text>
          <Text style={[styles.cardTitle, { fontSize: 15 }]}>{todayNote}</Text>
        </Card>
      ) : null}
      <Row>
        <Chip label="Morning" icon="sunny-outline" active={focus === 'am'} onPress={() => setFocus('am')} />
        <Chip label="Night" icon="moon-outline" active={focus === 'pm'} onPress={() => setFocus('pm')} />
      </Row>
      {focus === 'am' ? (
        <WeightBox label="Morning weight" icon="sunny-outline" value={am} onChange={(v) => { setAm(v); setSaved(null); }} hint={lastWeight} />
      ) : (
        <WeightBox label="Night weight" icon="moon-outline" value={pm} onChange={(v) => { setPm(v); setSaved(null); }} hint={am || lastWeight} />
      )}
      <Row style={{ gap: 8 }}>
        <Card style={{ flex: 1, padding: 12 }}>
          <Text style={styles.hint}>Morning</Text>
          <Text style={{ color: am ? colors.text : colors.muted, fontFamily: fonts.bold, fontSize: 18 }}>{am || '—'}</Text>
        </Card>
        <Card style={{ flex: 1, padding: 12 }}>
          <Text style={styles.hint}>Night</Text>
          <Text style={{ color: pm ? colors.text : colors.muted, fontFamily: fonts.bold, fontSize: 18 }}>{pm || '—'}</Text>
        </Card>
        <Card style={{ flex: 1, padding: 12 }}>
          <Text style={styles.hint}>Class</Text>
          <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 18 }}>{athlete?.weight_class ?? '—'}</Text>
        </Card>
      </Row>
      <Field label="Note (optional)" value={notes} onChangeText={setNotes} placeholder="Before/after practice, clothes on, etc." />
      <ErrorText>{error}</ErrorText>
      {saved ? <Text style={[styles.body, { color: colors.green, textAlign: 'center' }]}>Saved at {saved} — your coach can see it.</Text> : null}
      <Button title="Save weight" icon="checkmark" onPress={save} loading={busy} disabled={!am && !pm} />
      {recent.length ? (
        <>
          <Text style={[styles.sectionTitle, { marginTop: 8 }]}>RECENT</Text>
          {recent.map((c) => <WeighInRow key={c.id} c={c} weightClass={athlete?.weight_class} />)}
        </>
      ) : null}
    </Screen>
  );
}
