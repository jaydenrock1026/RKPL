import { useEffect, useState } from 'react';
import { ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { confirmDestructive } from '@/lib/confirm';
import { useAuth } from '@/lib/auth';
import { CATEGORIES, type Plan, type PlanCategory, type PlanSection } from '@/lib/types';
import { colors, fonts } from '@/lib/theme';
import { Badge, Button, Card, Chip, ErrorText, Field, IconButton, Loading, Row, Screen, SectionTitle, styles } from '@/components/ui';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const HINTS: Record<PlanCategory, { section: string; name: string; detail: string; swaps: string }> = {
  workout: { section: 'Lift — Lower body', name: 'Trap bar deadlift', detail: '4 x 5 @ RPE 7, 2 min rest', swaps: 'Swaps (optional): hex bar RDL, back squat' },
  weekly: { section: 'Practice + lift', name: 'Wrestling practice', detail: '2 hrs — live goes', swaps: 'Swaps (optional): club practice, open mat' },
  strength: { section: 'Day A — Lower', name: 'Front squat', detail: '5 x 3, add 5 lb/week', swaps: 'Swaps (optional): goblet squat, leg press' },
  wrestling: { section: 'Drilling', name: 'Single leg finishes', detail: '3 x 2 min each side', swaps: 'Swaps (optional): double leg, high crotch' },
  conditioning: { section: 'Mat sprints', name: 'Shot sprints', detail: '10 x 20 sec on / 40 off', swaps: 'Swaps (optional): bike sprints, hill sprints' },
  meal: { section: 'Breakfast', name: 'Greek yogurt bowl', detail: '1 cup yogurt, berries, granola, honey', swaps: 'Swaps (optional): 3 eggs + toast, oatmeal + protein' },
  recovery: { section: 'Evening routine', name: 'Hip mobility flow', detail: '10 min — 90/90s, couch stretch', swaps: 'Swaps (optional): foam roll, easy bike' },
};

type EditItem = { name: string; detail: string; opt: string };
type EditSection = { title: string; day: string; items: EditItem[] };
const blankItem = (): EditItem => ({ name: '', detail: '', opt: '' });
const blankSection = (): EditSection => ({ title: '', day: 'Any', items: [blankItem()] });
const toEdit = (s: PlanSection[]): EditSection[] => s.map((x) => ({ ...x, items: x.items.map((it) => ({ name: it.name, detail: it.detail, opt: (it.options ?? []).join(', ') })) }));

export default function PlanBuilder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { profile } = useAuth();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PlanCategory>('workout');
  const [description, setDescription] = useState('');
  const [isTemplate, setIsTemplate] = useState(true);
  const [sections, setSections] = useState<EditSection[]>([blankSection()]);
  const [athleteName, setAthleteName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(isNew);

  useEffect(() => {
    if (isNew) return;
    (async () => {
      const { data, error } = await supabase.from('plans').select('*').eq('id', id).single();
      if (error) return setError(error.message);
      const p = data as Plan;
      setPlan(p);
      setTitle(p.title);
      setCategory(p.category);
      setDescription(p.description ?? '');
      setIsTemplate(p.is_template);
      setSections(p.sections.length ? toEdit(p.sections) : [blankSection()]);
      if (p.athlete_id) {
        const { data: a } = await supabase.from('athletes').select('full_name').eq('id', p.athlete_id).single();
        setAthleteName(a?.full_name ?? null);
      }
      setLoaded(true);
    })();
  }, [id, isNew]);

  const hint = HINTS[category];
  const assigned = !!plan?.athlete_id;

  // ── section helpers
  const updateSection = (i: number, patch: Partial<EditSection>) => setSections((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const updateItem = (si: number, ii: number, patch: Partial<EditItem>) =>
    setSections((s) => s.map((x, j) => (j === si ? { ...x, items: x.items.map((it, k) => (k === ii ? { ...it, ...patch } : it)) } : x)));
  const addItem = (si: number) => setSections((s) => s.map((x, j) => (j === si ? { ...x, items: [...x.items, blankItem()] } : x)));
  const removeItem = (si: number, ii: number) => setSections((s) => s.map((x, j) => (j === si ? { ...x, items: x.items.filter((_, k) => k !== ii) } : x)));
  const moveSection = (i: number, d: -1 | 1) =>
    setSections((s) => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const c = [...s];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const removeSection = (i: number) => setSections((s) => (s.length === 1 ? [blankSection()] : s.filter((_, j) => j !== i)));
  const addWeek = () =>
    setSections((s) => [
      ...s.filter((x) => x.title || x.items.some((it) => it.name)),
      ...WEEK.map((d) => ({ title: d === 'Sun' ? 'Rest day' : '', day: d, items: [blankItem()] })),
    ]);

  function cleaned(): PlanSection[] {
    return sections
      .map((s) => ({
        title: s.title.trim(),
        day: s.day || 'Any',
        items: s.items
          .filter((it) => it.name.trim())
          .map((it) => {
            const options = it.opt.split(',').map((o) => o.trim()).filter(Boolean);
            return { name: it.name.trim(), detail: it.detail.trim(), ...(options.length ? { options } : {}) };
          }),
      }))
      .filter((s) => s.title || s.items.length);
  }

  async function save(): Promise<string | null> {
    setBusy(true);
    setError(null);
    const row = { title: title.trim(), category, description: description.trim() || null, sections: cleaned(), is_template: assigned ? false : isTemplate };
    const res = isNew
      ? await supabase.from('plans').insert({ ...row, coach_id: profile!.id }).select('id').single()
      : await supabase.from('plans').update(row).eq('id', id).select('id').single();
    setBusy(false);
    if (res.error) {
      setError(res.error.message);
      return null;
    }
    return (res.data as { id: string }).id;
  }

  async function saveAndClose() {
    if (await save()) router.back();
  }

  async function saveAndAssign() {
    const pid = await save();
    if (pid) router.replace({ pathname: '/coach/assign/[id]', params: { id: pid } });
  }

  async function duplicate() {
    setBusy(true);
    const { data, error } = await supabase
      .from('plans')
      .insert({ coach_id: profile!.id, source_plan_id: plan?.id ?? null, title: `${title.trim()} (copy)`, category, description: description.trim() || null, sections: cleaned(), is_template: false })
      .select('id')
      .single();
    setBusy(false);
    if (error) return setError(error.message);
    router.replace(`/coach/plan/${(data as { id: string }).id}`);
  }

  function remove() {
    confirmDestructive(assigned ? 'Remove this plan from the athlete?' : 'Delete plan?', 'This can’t be undone.', 'Delete', async () => {
          const { error } = await supabase.from('plans').delete().eq('id', id);
          if (error) return setError(error.message);
          router.back();
        });
  }

  if (!loaded) return error ? <Screen edges={['bottom']}><ErrorText>{error}</ErrorText></Screen> : <Loading />;
  const canSave = !!title.trim();

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: isNew ? 'New plan' : assigned ? 'Assigned plan' : 'Edit plan' }} />

      {assigned ? (
        <Card style={{ borderColor: colors.blue + '66' }}>
          <Row>
            <Badge label={plan?.status === 'active' ? 'ACTIVE' : 'PAST'} tone={plan?.status === 'active' ? 'green' : 'gray'} />
            <Text style={[styles.body, { flex: 1 }]}>Assigned to {athleteName ?? 'athlete'}. Saving updates their copy right away.</Text>
          </Row>
        </Card>
      ) : null}

      <Field label="Plan name" value={title} onChangeText={setTitle} placeholder="In-season strength — Week 1" />

      <View style={{ gap: 6 }}>
        <Text style={styles.label}>Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {CATEGORIES.map((c) => (
            <Chip key={c.key} label={c.label} icon={c.icon as never} active={category === c.key} onPress={() => setCategory(c.key)} />
          ))}
        </ScrollView>
      </View>

      <Field label="Notes for the athlete" value={description} onChangeText={setDescription} multiline placeholder="Focus, intent, how to scale…" />

      {!assigned ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Save as template</Text>
            <Text style={styles.hint}>Reuse it for any athlete later.</Text>
          </View>
          <Switch value={isTemplate} onValueChange={setIsTemplate} trackColor={{ true: colors.blue, false: colors.border }} accessibilityLabel="Save as template" />
        </Row>
      ) : null}

      <SectionTitle action={<Button title="Add Mon–Sun" variant="ghost" small onPress={addWeek} />}>
        {category === 'meal' ? 'Meals' : 'Sections'}
      </SectionTitle>

      {sections.map((s, si) => (
        <Card key={si} style={{ gap: 10 }}>
          <Row>
            <TextInput
              value={s.title}
              onChangeText={(v) => updateSection(si, { title: v })}
              placeholder={hint.section}
              placeholderTextColor={colors.muted}
              accessibilityLabel={`Section ${si + 1} title`}
              style={{ flex: 1, minWidth: 0, width: '100%', color: colors.text, fontFamily: fonts.bold, fontSize: 17, minHeight: 44 }}
            />
            <IconButton icon="arrow-up" label="Move section up" onPress={() => moveSection(si, -1)} color={colors.muted} />
            <IconButton icon="arrow-down" label="Move section down" onPress={() => moveSection(si, 1)} color={colors.muted} />
            <IconButton icon="trash-outline" label="Remove section" onPress={() => removeSection(si)} color={colors.red} />
          </Row>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {['Any', ...WEEK].map((d) => (
              <Chip key={d} label={d} active={(s.day || 'Any') === d} onPress={() => updateSection(si, { day: d })} />
            ))}
          </ScrollView>
          {s.items.map((it, ii) => (
            <View key={ii} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <Text style={{ color: colors.blue, fontFamily: fonts.bold, width: 18, marginTop: 14 }}>{ii + 1}</Text>
              <View style={{ flex: 1, gap: 6 }}>
                <TextInput
                  value={it.name}
                  onChangeText={(v) => updateItem(si, ii, { name: v })}
                  placeholder={hint.name}
                  placeholderTextColor={colors.muted}
                  accessibilityLabel={`Item ${ii + 1} name`}
                  style={styles.input}
                />
                <TextInput
                  value={it.detail}
                  onChangeText={(v) => updateItem(si, ii, { detail: v })}
                  placeholder={hint.detail}
                  placeholderTextColor={colors.muted}
                  accessibilityLabel={`Item ${ii + 1} details`}
                  multiline
                  style={[styles.input, { fontSize: 14, minHeight: 44, paddingTop: 12 }]}
                />
                <TextInput
                  value={it.opt}
                  onChangeText={(v) => updateItem(si, ii, { opt: v })}
                  placeholder={hint.swaps}
                  placeholderTextColor={colors.muted}
                  accessibilityLabel={`Item ${ii + 1} swap options, separated by commas`}
                  style={[styles.input, { fontSize: 14, minHeight: 44, borderStyle: 'dashed', borderColor: colors.blue + '55' }]}
                />
              </View>
              <IconButton icon="close" label={`Remove item ${ii + 1}`} onPress={() => removeItem(si, ii)} color={colors.muted} />
            </View>
          ))}
          <Button title={category === 'meal' ? 'Add food' : 'Add exercise'} icon="add" variant="ghost" small onPress={() => addItem(si)} />
        </Card>
      ))}

      <Button title={category === 'meal' ? 'Add meal' : 'Add section'} icon="add-circle-outline" variant="secondary" onPress={() => setSections((s) => [...s, blankSection()])} />

      <ErrorText>{error}</ErrorText>
      <Button title="Save" icon="checkmark" onPress={saveAndClose} loading={busy} disabled={!canSave} />
      {!assigned ? <Button title="Save & assign" icon="send-outline" variant="secondary" onPress={saveAndAssign} disabled={!canSave || busy} /> : null}
      {!isNew ? (
        <Row>
          <Button title="Duplicate" icon="copy-outline" variant="secondary" small style={{ flex: 1 }} onPress={duplicate} disabled={busy} />
          <Button title="Delete" icon="trash-outline" variant="danger" small style={{ flex: 1 }} onPress={remove} disabled={busy} />
        </Row>
      ) : null}
    </Screen>
  );
}

