import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';
import { daysUntil, prettyDate, prettyDateTime } from '@/lib/dates';
import { categoryIcon, categoryLabel, type Checkin, type Competition, type Plan, type PlanSection } from '@/lib/types';
import { Badge, Card, Ionicons, Row, styles } from './ui';

export function PlanCard({ plan, onPress, right }: { plan: Plan; onPress?: () => void; right?: React.ReactNode }) {
  const items = plan.sections.reduce((n, s) => n + s.items.length, 0);
  const badge =
    right ??
    (plan.is_template ? <Badge label="TEMPLATE" /> : plan.status === 'active' ? <Badge label="ACTIVE" tone="green" /> : plan.status === 'archived' ? <Badge label="PAST" tone="gray" /> : null);
  return (
    <Card onPress={onPress}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={categoryIcon(plan.category) as never} size={20} color={colors.blue} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Text style={styles.cardTitle}>{plan.title}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {badge}
            <Text style={styles.small}>
              {categoryLabel(plan.category)} · {plan.sections.length} {plan.sections.length === 1 ? 'section' : 'sections'} · {items} items
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}

export function SectionBlock({
  section,
  done,
  onToggle,
}: {
  section: PlanSection;
  done?: boolean;
  onToggle?: () => void;
}) {
  return (
    <Card style={done ? { borderColor: colors.green + '66' } : undefined}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          {section.day && section.day !== 'Any' ? <Text style={[styles.small, { color: colors.blue }]}>{section.day.toUpperCase()}</Text> : null}
          <Text style={styles.cardTitle}>{section.title || 'Untitled'}</Text>
        </View>
        {onToggle ? (
          <Pressable
            onPress={onToggle}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: !!done }}
            accessibilityLabel={`Mark ${section.title} complete`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 22, backgroundColor: done ? colors.green + '22' : colors.surface2, borderWidth: 1, borderColor: done ? colors.green : colors.border }}
          >
            <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={done ? colors.green : colors.silver} />
            <Text style={{ color: done ? colors.green : colors.silver, fontFamily: fonts.semibold, fontSize: 13 }}>{done ? 'Done' : 'Complete'}</Text>
          </Pressable>
        ) : null}
      </Row>
      <View style={{ gap: 8, marginTop: 6 }}>
        {section.items.map((it, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
            <Text style={{ color: colors.blue, fontFamily: fonts.bold, width: 18 }}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontFamily: fonts.medium, fontSize: 15 }}>{it.name}</Text>
              {it.detail ? <Text style={styles.body}>{it.detail}</Text> : null}
              {it.options?.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  <Text style={[styles.hint, { color: colors.blue, alignSelf: 'center' }]}>SWAP FOR</Text>
                  {it.options.map((o) => (
                    <View key={o} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: colors.blue + '55', backgroundColor: colors.blueSoft }}>
                      <Text style={{ color: colors.text, fontFamily: fonts.medium, fontSize: 13 }}>{o}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        ))}
        {!section.items.length ? <Text style={styles.hint}>No items</Text> : null}
      </View>
    </Card>
  );
}

export function CompetitionCard({ comp, onPress, athleteName }: { comp: Competition; onPress?: () => void; athleteName?: string }) {
  const d = daysUntil(comp.comp_date);
  return (
    <Card onPress={onPress}>
      <Row>
        <View style={{ width: 52, alignItems: 'center', paddingVertical: 6, borderRadius: 10, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border }}>
          <Text style={{ color: colors.blue, fontFamily: fonts.bold, fontSize: 11 }}>
            {new Date(comp.comp_date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}
          </Text>
          <Text style={{ color: colors.text, fontFamily: fonts.black, fontSize: 22 }}>{Number(comp.comp_date.slice(8, 10))}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2, paddingRight: 44 }}>
          <Text style={styles.cardTitle}>{comp.name}</Text>
          {comp.location ? <Text style={styles.small}>{comp.location}</Text> : null}
          <Text style={styles.small}>
            {[comp.weight_class ? `${comp.weight_class} lbs` : null, comp.weigh_in_at ? `Weigh-in ${prettyDateTime(comp.weigh_in_at)}` : null, athleteName]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
      </Row>
      <View style={{ position: 'absolute', top: 12, right: 12 }}>
        <Badge label={d === 0 ? 'TODAY' : d < 0 ? 'DONE' : `${d}D`} tone={d <= 3 && d >= 0 ? 'amber' : d < 0 ? 'gray' : 'blue'} />
      </View>
      {comp.notes ? <Text style={[styles.body, { marginTop: 4 }]}>{comp.notes}</Text> : null}
    </Card>
  );
}

const fmt = (n: number | null | undefined) => (n == null ? '–' : Number(n).toFixed(1));
const dayWeight = (c: Checkin) => (c.am_weight ?? c.p1_pre ?? c.pm_weight) as number | null;

/** One day's weigh-in: morning, night and the difference. */
export function WeighInRow({ c, weightClass, onReply }: { c: Checkin; weightClass?: string | null; onReply?: (note: string) => Promise<void> }) {
  const [draft, setDraft] = useState(c.coach_note ?? '');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const am = c.am_weight != null ? Number(c.am_weight) : null;
  const pm = c.pm_weight != null ? Number(c.pm_weight) : null;
  const cls = weightClass ? Number(weightClass) : NaN;
  const ref = am ?? pm;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={styles.cardTitle}>{prettyDate(c.checkin_date)}</Text>
        {ref != null && !isNaN(cls) ? (
          <Badge label={ref <= cls ? 'ON WEIGHT' : `+${(ref - cls).toFixed(1)} OVER`} tone={ref <= cls ? 'green' : 'amber'} />
        ) : null}
      </Row>
      <Row style={{ gap: 8, marginTop: 4 }}>
        {[
          ['Morning', fmt(am)],
          ['Night', fmt(pm)],
          ['Day change', am != null && pm != null ? `${pm - am >= 0 ? '+' : ''}${(pm - am).toFixed(1)}` : '–'],
        ].map(([k, v]) => (
          <View key={k} style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.surface2 }}>
            <Text style={styles.hint}>{k}</Text>
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16 }}>{v}</Text>
          </View>
        ))}
      </Row>
      {([1, 2] as const).map((n) => {
        const pre = n === 1 ? c.p1_pre : c.p2_pre;
        const post = n === 1 ? c.p1_post : c.p2_post;
        if (pre == null && post == null) return null;
        const d = pre != null && post != null ? Number(post) - Number(pre) : null;
        return (
          <Row key={n} style={{ marginTop: 6, gap: 8 }}>
            <Ionicons name="barbell-outline" size={16} color={colors.blue} />
            <Text style={[styles.body, { flex: 1 }]}>
              Practice {n}: {fmt(pre)} → {fmt(post)}
            </Text>
            {d != null ? <Badge label={`${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(1)}`} tone={d <= 0 ? 'green' : 'amber'} /> : null}
          </Row>
        );
      })}
      {c.notes ? <Text style={[styles.body, { marginTop: 6 }]}>“{c.notes}”</Text> : null}
      {c.coach_note && !editing ? (
        <View style={{ marginTop: 8, padding: 12, borderRadius: 10, backgroundColor: colors.blueSoft, borderWidth: 1, borderColor: colors.blue + '55', gap: 2 }}>
          <Text style={[styles.hint, { color: colors.blue }]}>COACH</Text>
          <Text style={{ color: colors.text, fontFamily: fonts.medium, fontSize: 15 }}>{c.coach_note}</Text>
          {onReply ? <Text style={[styles.hint, { color: colors.blue }]} onPress={() => setEditing(true)}>Edit reply</Text> : null}
        </View>
      ) : null}
      {onReply && (!c.coach_note || editing) ? (
        <View style={{ marginTop: 8, gap: 8 }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Reply — e.g. You're on weight, add a second serving of rice"
            placeholderTextColor={colors.muted}
            multiline
            accessibilityLabel={`Reply to weigh-in on ${prettyDate(c.checkin_date)}`}
            style={[styles.input, { fontSize: 15, paddingTop: 12, minHeight: 48 }]}
          />
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>
            {['On weight, eat normal', 'Add an extra carb tonight', 'Hold steady — no extras', 'Drink more water today'].map((q) => (
              <Pressable key={q} onPress={() => setDraft(q)} accessibilityRole="button" style={{ paddingHorizontal: 10, minHeight: 36, justifyContent: 'center', borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface2 }}>
                <Text style={{ color: colors.silver, fontFamily: fonts.medium, fontSize: 13 }}>{q}</Text>
              </Pressable>
            ))}
          </Row>
          <Pressable
            onPress={async () => { setBusy(true); await onReply(draft); setBusy(false); setEditing(false); }}
            disabled={busy || !draft.trim()}
            accessibilityRole="button"
            style={{ minHeight: 44, borderRadius: 12, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center', opacity: busy || !draft.trim() ? 0.5 : 1 }}
          >
            <Text style={{ color: '#fff', fontFamily: fonts.semibold }}>{busy ? 'Sending…' : 'Send reply'}</Text>
          </Pressable>
        </View>
      ) : null}
    </Card>
  );
}

/** Weight trend for the last 14 entries (morning weight where logged, else night). */
export function WeightTrend({ checkins, weightClass, completions30 }: { checkins: Checkin[]; weightClass?: string | null; completions30?: number }) {
  const recent = [...checkins].sort((a, b) => a.checkin_date.localeCompare(b.checkin_date)).slice(-14);
  const vals = recent.map(dayWeight).map((v) => (v == null ? null : Number(v)));
  const nums = vals.filter((v): v is number => v != null);
  const cls = weightClass ? Number(weightClass) : NaN;
  const lo = Math.min(...nums, isNaN(cls) ? Infinity : cls) - 1;
  const hi = Math.max(...nums, isNaN(cls) ? -Infinity : cls) + 1;
  const h = (v: number) => Math.max(4, ((v - lo) / (hi - lo)) * 72);
  const latest = recent[recent.length - 1];
  const first = nums[0];
  const last = nums[nums.length - 1];
  // overnight: last night → this morning, for the most recent pair of days that have both
  let overnight: number | null = null;
  for (let i = recent.length - 1; i > 0; i--) {
    const am = recent[i].am_weight, pm = recent[i - 1].pm_weight;
    if (am != null && pm != null) { overnight = Number(am) - Number(pm); break; }
  }
  return (
    <Card style={{ gap: 14 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={styles.cardTitle}>Weight — last {recent.length || 14} days</Text>
        {completions30 != null ? <Badge label={`${completions30} WORKOUTS / 30D`} tone="green" /> : null}
      </Row>
      {nums.length ? (
        <>
          <Row style={{ gap: 8 }}>
            {[
              ['Latest AM', fmt(latest?.am_weight)],
              ['Latest PM', fmt(latest?.pm_weight)],
              ['Overnight', overnight == null ? '–' : `${overnight >= 0 ? '+' : ''}${overnight.toFixed(1)}`],
              ['14-day', nums.length > 1 ? `${last - first >= 0 ? '+' : ''}${(last - first).toFixed(1)}` : '–'],
            ].map(([k, v]) => (
              <View key={k} style={{ flex: 1 }}>
                <Text style={styles.hint}>{k}</Text>
                <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16 }}>{v}</Text>
              </View>
            ))}
          </Row>
          <View style={{ height: 76, justifyContent: 'flex-end' }} accessibilityLabel="Weight trend">
            {!isNaN(cls) ? (
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: h(cls), borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.amber }}>
                <Text style={[styles.hint, { color: colors.amber, position: 'absolute', right: 0, top: 2 }]}>{cls} class</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
              {vals.map((v, i) => (
                <View key={i} style={{ flex: 1, height: v == null ? 3 : h(v), borderRadius: 3, backgroundColor: v == null ? colors.border : i === vals.length - 1 ? colors.blue : colors.blue + '77' }} />
              ))}
            </View>
          </View>
        </>
      ) : (
        <Text style={styles.body}>No weigh-ins yet.</Text>
      )}
    </Card>
  );
}
