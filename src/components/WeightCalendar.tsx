import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { isoDate, today } from '@/lib/dates';
import type { Checkin } from '@/lib/types';
import { colors, fonts } from '@/lib/theme';
import { WeighInRow } from './shared';
import { Card, IconButton, Row, styles } from './ui';

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const pad = (n: number) => String(n).padStart(2, '0');
const monthKey = (y: number, m: number) => `${y}-${pad(m + 1)}`;

/** The weight shown in a day's box: morning first, then practice, then night. */
const headline = (c: Checkin) => c.am_weight ?? c.p1_pre ?? c.p2_pre ?? c.pm_weight ?? c.p1_post ?? c.p2_post;

/** Month calendar of past weigh-ins: each day shows what was weighed; tap a day for the full breakdown. */
export function WeightCalendar({
  athleteId,
  onReply,
}: {
  athleteId: string;
  onReply?: (checkinId: string, note: string) => Promise<void>;
}) {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [rows, setRows] = useState<Record<string, Checkin>>({});
  const [done, setDone] = useState<Record<string, string[]>>({});
  const [picked, setPicked] = useState<string | null>(today());
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const start = `${monthKey(ym.y, ym.m)}-01`;
    const end = isoDate(new Date(ym.y, ym.m + 1, 0));
    const { data } = await supabase
      .from('checkins')
      .select('*')
      .eq('athlete_id', athleteId)
      .gte('checkin_date', start)
      .lte('checkin_date', end);
    setRows(Object.fromEntries(((data as Checkin[]) ?? []).map((c) => [c.checkin_date, c])));
    const { data: wc } = await supabase
      .from('workout_completions')
      .select('completed_on, section_index, plans(title, sections)')
      .eq('athlete_id', athleteId)
      .gte('completed_on', start)
      .lte('completed_on', end);
    const byDay: Record<string, string[]> = {};
    for (const r of (wc ?? []) as unknown as { completed_on: string; section_index: number; plans: { title: string; sections: { title: string }[] } | null }[]) {
      const sec = r.plans?.sections?.[r.section_index]?.title;
      (byDay[r.completed_on] ??= []).push([sec, r.plans?.title].filter(Boolean).join(' — ') || 'Workout');
    }
    setDone(byDay);
    setLoading(false);
  }, [athleteId, ym]);

  useEffect(() => {
    load();
  }, [load]);

  const first = new Date(ym.y, ym.m, 1).getDay();
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const isThisMonth = ym.y === now.getFullYear() && ym.m === now.getMonth();
  const title = new Date(ym.y, ym.m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const logged = Object.values(rows);
  const heads = logged.map(headline).filter((v): v is number => v != null).map(Number);
  const pickedRow = picked ? rows[picked] : undefined;
  const pickedDone = (picked && done[picked]) || [];

  const move = (d: number) => {
    setPicked(null);
    setYm(({ y, m }) => {
      const t = new Date(y, m + d, 1);
      return { y: t.getFullYear(), m: t.getMonth() };
    });
  };

  return (
    <View style={{ gap: 12 }}>
      <Card style={{ gap: 10, paddingHorizontal: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton icon="chevron-back" label="Previous month" onPress={() => move(-1)} />
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.hint}>
              {loading ? 'Loading…' : logged.length ? `${logged.length} days logged${heads.length ? ` · ${Math.min(...heads).toFixed(1)}–${Math.max(...heads).toFixed(1)}` : ''}` : 'No weigh-ins this month'}
            </Text>
          </View>
          <IconButton icon="chevron-forward" label="Next month" onPress={() => move(1)} color={isThisMonth ? colors.border : colors.text} />
        </Row>

        <View style={{ flexDirection: 'row' }}>
          {WEEK.map((d, i) => (
            <Text key={i} style={[styles.hint, { width: `${100 / 7}%`, textAlign: 'center' }]}>
              {d}
            </Text>
          ))}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((day, i) => {
            if (!day) return <View key={i} style={{ width: `${100 / 7}%`, height: 56 }} />;
            const key = `${monthKey(ym.y, ym.m)}-${pad(day)}`;
            const c = rows[key];
            const v = c ? headline(c) : null;
            const sel = key === picked;
            const isToday = key === today();
            const future = key > today();
            return (
              <View key={i} style={{ width: `${100 / 7}%`, height: 56, padding: 2 }}>
                <Pressable
                  onPress={() => setPicked(key)}
                  disabled={future}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  accessibilityLabel={`${key}${v != null ? `, ${Number(v).toFixed(1)} pounds` : ', no weigh-in'}`}
                  style={{
                    flex: 1,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                    opacity: future ? 0.35 : 1,
                    backgroundColor: sel ? colors.blueSoft : v != null ? colors.surface2 : 'transparent',
                    borderWidth: sel || isToday ? 1 : 0,
                    borderColor: sel ? colors.blue : colors.border,
                  }}
                >
                  <Text style={{ color: isToday ? colors.blue : colors.silver, fontFamily: isToday ? fonts.bold : fonts.medium, fontSize: 12 }}>{day}</Text>
                  {done[key]?.length ? (
                    <View style={{ position: 'absolute', top: 4, right: 5, width: 5, height: 5, borderRadius: 3, backgroundColor: colors.green }} />
                  ) : null}
                  {v != null ? (
                    <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 11 }} numberOfLines={1} adjustsFontSizeToFit>
                      {Number(v).toFixed(1)}
                    </Text>
                  ) : null}
                </Pressable>
              </View>
            );
          })}
        </View>

      </Card>

      <Text style={[styles.hint, { textAlign: 'center', marginTop: -4 }]}>Green dot = workout completed that day</Text>
      {pickedRow ? (
        <WeighInRow
          key={pickedRow.id + (pickedRow.coach_note ?? '')}
          c={pickedRow}
          onReply={onReply ? async (note) => { await onReply(pickedRow.id, note); await load(); } : undefined}
        />
      ) : !picked ? (
        <Card>
          <Text style={styles.body}>Tap a day to see everything you logged.</Text>
        </Card>
      ) : (
        <Card>
          <Text style={styles.body}>
            {new Date(picked + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}: no weigh-in logged.
          </Text>
        </Card>
      )}
      {pickedDone.length ? (
        <Card>
          <Text style={styles.small}>WORKOUTS COMPLETED</Text>
          {pickedDone.map((t, i) => (
            <Row key={i} style={{ gap: 8 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.green }} />
              <Text style={[styles.body, { flex: 1 }]}>{t}</Text>
            </Row>
          ))}
        </Card>
      ) : null}
    </View>
  );
}
