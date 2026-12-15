/* In-memory stand-in for Supabase, used only when EXPO_PUBLIC_DEMO=1 (web preview).
   Implements the subset of supabase-js the app uses, with sample data. */
import { addDays, isoDate, today } from './dates';

type Row = Record<string, any>;
type DB = Record<string, Row[]>;

const uid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
  const r = (Math.random() * 16) | 0;
  return (c === 'x' ? r : (r & 3) | 8).toString(16);
});
const now = () => new Date().toISOString();
const ago = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

export const demoRole: 'coach' | 'athlete' | null = (() => {
  try {
    const p = new URLSearchParams(globalThis.location?.search ?? '').get('demo');
    return p === 'coach' || p === 'athlete' ? p : null;
  } catch {
    return null;
  }
})();

const COACH = 'c0000000-0000-4000-8000-000000000001';
const ME = 'u0000000-0000-4000-8000-000000000002';

function seed(): DB {
  const A = [
    { name: 'Marcus Bell', wc: '157', school: 'East Islip HS', grade: '11th', goal: 'Place top 3 at counties', user: ME },
    { name: 'Devin Ortiz', wc: '144', school: 'East Islip HS', grade: '10th', goal: 'Win league title', user: uid() },
    { name: 'Tyler Kim', wc: '165', school: 'East Islip HS', grade: '12th', goal: 'Qualify for states', user: uid() },
    { name: 'Chris Navarro', wc: '132', school: 'East Islip HS', grade: '9th', goal: 'Varsity starter', user: uid() },
    { name: 'Owen Walsh', wc: '190', school: 'Islip Wrestling Club', grade: '11th', goal: 'Gain strength, stay at 190', user: null },
  ];
  const athletes = A.map((a, i) => ({
    id: `a000000${i}-0000-4000-8000-00000000000${i}`,
    coach_id: COACH, user_id: a.user, full_name: a.name,
    email: a.name.toLowerCase().replace(' ', '.') + '@email.com',
    weight_class: a.wc, school: a.school, grade: a.grade, goal: a.goal,
    notes: i === 0 ? 'Left shoulder tweak in Nov — keep pressing light.' : null, created_at: ago(500 - i),
  }));
  const [marcus, devin, tyler, chris] = athletes;

  const strength = {
    title: 'In-season strength', category: 'strength', description: 'Two lifts a week around practice. Leave 2 reps in the tank — we want fresh legs on the mat.',
    sections: [
      { title: 'Lift A — Lower', day: 'Mon', items: [{ name: 'Trap bar deadlift', detail: '4 x 5 @ RPE 7' }, { name: 'Bulgarian split squat', detail: '3 x 8 each leg' }, { name: 'Neck bridges', detail: '3 x 30 sec' }] },
      { title: 'Lift B — Upper', day: 'Thu', items: [{ name: 'Weighted pull-ups', detail: '4 x 6' }, { name: 'DB bench press', detail: '3 x 8' }, { name: 'Towel grip rows', detail: '3 x 10' }] },
    ],
  };
  const week = {
    title: 'Week 6 — Counties prep', category: 'weekly', description: 'Taper week. Sharp, short, fast.',
    sections: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => ({
      title: d === 'Sat' ? 'Tournament day' : d === 'Sun' ? 'Rest + mobility' : d === 'Wed' ? 'Live goes + conditioning' : 'Practice — technique',
      day: d,
      items: d === 'Sat' ? [{ name: 'Weigh-ins 7:00am', detail: 'Hydrate after, eat breakfast you practiced' }]
        : d === 'Sun' ? [{ name: 'Hip + shoulder mobility', detail: '20 min easy flow' }]
        : [{ name: 'Drilling — single leg finishes', detail: '3 x 2 min each side' }, { name: d === 'Wed' ? 'Shot sprints' : 'Situational wrestling', detail: d === 'Wed' ? '10 x 20 sec on / 40 off' : '6 x 1 min from bottom' }],
    })),
  };
  const meal = {
    title: 'Season meal plan', category: 'meal', description: 'One plan for the whole season. Pick any swap listed — send your weights and I’ll tell you when you can add more.',
    sections: [
      { title: 'Breakfast', day: 'Any', items: [{ name: 'Greek yogurt bowl', detail: '1 cup yogurt, berries, granola', options: ['3 eggs + 1 toast', 'Oatmeal + scoop of protein'] }, { name: 'Water', detail: '16 oz' }] },
      { title: 'Lunch', day: 'Any', items: [{ name: 'Chicken rice bowl', detail: 'Palm of chicken, fist of rice, veggies', options: ['Turkey wrap', 'Tuna + crackers'] }] },
      { title: 'Pre-practice', day: 'Any', items: [{ name: 'Banana + PB toast', detail: '60–90 min before practice', options: ['Apple + string cheese', 'Rice cake + honey'] }] },
      { title: 'Dinner', day: 'Any', items: [{ name: 'Salmon, potatoes, greens', detail: 'Palm of protein, fist of carbs', options: ['Lean beef + rice', 'Chicken + pasta (1 cup)'] }] },
    ],
  };
  const recovery = {
    title: 'Nightly recovery', category: 'recovery', description: 'Same routine every night — sleep is the best supplement.',
    sections: [{ title: 'Evening routine', day: 'Any', items: [{ name: 'Mobility flow', detail: '10 min — 90/90s, couch stretch' }, { name: 'Screens off', detail: '30 min before bed' }, { name: 'Sleep', detail: '8–9 hours' }] }],
  };
  const cond = {
    title: 'Mat conditioning', category: 'conditioning', description: null,
    sections: [{ title: 'Finisher', day: 'Any', items: [{ name: 'Sprawl + sprint', detail: '8 rounds, 20s on / 40s off' }, { name: 'Rope climbs', detail: '5 total' }] }],
  };

  const plans: Row[] = [];
  const add = (p: any, extra: Row) => {
    const r = { id: uid(), coach_id: COACH, athlete_id: null, source_plan_id: null, is_template: false, status: 'draft', start_date: null, assigned_at: null, created_at: ago(300), updated_at: ago(200), ...p, ...extra };
    plans.push(r);
    return r;
  };
  const tS = add(strength, { is_template: true });
  const tW = add(week, { is_template: true });
  const tM = add(meal, { is_template: true });
  const tR = add(recovery, { is_template: true });
  add(cond, { is_template: true });
  add({ ...strength, title: 'Off-season hypertrophy', description: 'Draft for spring.' }, {});
  for (const a of [marcus, devin, tyler]) {
    add(strength, { athlete_id: a.id, source_plan_id: tS.id, status: 'active', start_date: addDays(today(), -14), assigned_at: ago(30 + plans.length) });
    add(week, { athlete_id: a.id, source_plan_id: tW.id, status: 'active', start_date: addDays(today(), -2), assigned_at: ago(5 + plans.length) });
  }
  add(meal, { athlete_id: marcus.id, source_plan_id: tM.id, status: 'active', start_date: addDays(today(), -10), assigned_at: ago(60) });
  add(recovery, { athlete_id: marcus.id, source_plan_id: tR.id, status: 'active', start_date: addDays(today(), -10), assigned_at: ago(62) });
  add({ ...week, title: 'Week 5 — Build' }, { athlete_id: marcus.id, source_plan_id: tW.id, status: 'archived', start_date: addDays(today(), -9), assigned_at: ago(200) });
  add(meal, { athlete_id: chris.id, source_plan_id: tM.id, status: 'active', start_date: addDays(today(), -3), assigned_at: ago(3) });

  const checkins: Row[] = [];
  const replies = ['On weight, eat normal', 'Add an extra carb tonight', 'Hold steady — no extras', 'Drink more water today'];
  athletes.slice(0, 4).forEach((a, ai) => {
    const cls = Number(a.weight_class);
    for (let d = 13; d >= 0; d--) {
      if (d === 0 && ai !== 1 && ai !== 2) continue; // Marcus & Chris haven't weighed in today
      if ((d + ai) % 6 === 5) continue;
      const am = Math.round((cls + 1.8 - (13 - d) * 0.12 + Math.sin(d + ai) * 0.6) * 10) / 10;
      const pm = d === 0 ? null : Math.round((am + 2.1 + Math.cos(d) * 0.5) * 10) / 10;
      checkins.push({
        id: uid(), athlete_id: a.id, checkin_date: addDays(today(), -d), am_weight: am, pm_weight: pm,
        p1_pre: d % 7 < 5 ? Math.round((am + 1.4) * 10) / 10 : null, p1_post: d % 7 < 5 && d > 0 ? Math.round((am - 1.1) * 10) / 10 : null,
        p2_pre: d % 7 === 2 ? Math.round((am + 0.6) * 10) / 10 : null, p2_post: d % 7 === 2 ? Math.round((am - 1.6) * 10) / 10 : null,
        notes: d === 1 && ai === 0 ? 'Night weight after dinner' : null,
        coach_note: d > 0 && (d + ai) % 2 === 0 ? replies[(d + ai) % 4] : null, coach_note_at: d > 0 ? ago(d * 24 - 2) : null,
        created_at: ago(d * 24),
      });
    }
  });

  const competitions = [
    { id: uid(), coach_id: COACH, athlete_id: null, name: 'Suffolk County Championships', comp_date: addDays(today(), 6), location: 'Hofstra University, Hempstead', weight_class: null, weigh_in_at: new Date(new Date().setHours(7, 0, 0, 0) + 6 * 86400000).toISOString(), notes: 'Bus leaves 5:45am. Singlet, headgear, two water bottles.' },
    { id: uid(), coach_id: COACH, athlete_id: marcus.id, name: 'Freestyle Open', comp_date: addDays(today(), 20), location: 'Islip Wrestling Club', weight_class: '157', weigh_in_at: null, notes: null },
    { id: uid(), coach_id: COACH, athlete_id: null, name: 'League Duals vs. Bay Shore', comp_date: addDays(today(), 13), location: 'East Islip HS', weight_class: null, weigh_in_at: null, notes: 'Skin check 3:30pm.' },
    { id: uid(), coach_id: COACH, athlete_id: null, name: 'Holiday Invitational', comp_date: addDays(today(), -8), location: 'Sachem East', weight_class: null, weigh_in_at: null, notes: null },
  ].map((c) => ({ ...c, created_by: COACH, created_at: ago(400) }));

  const messages: Row[] = [];
  const recips: Row[] = [];
  const msg = (subject: string | null, body: string, to: Row[], h: number, readBy: string[] = []) => {
    const m = { id: uid(), coach_id: COACH, subject, body, created_at: ago(h) };
    messages.push(m);
    to.forEach((a) => recips.push({ message_id: m.id, athlete_id: a.id, read_at: readBy.includes(a.id) ? ago(h - 1) : null }));
  };
  msg('Counties weigh-ins', 'Weigh-ins Saturday 7:00am at Hofstra. Bus leaves 5:45. Eat the breakfast you practiced with — nothing new on game day.', athletes, 2, [devin.id, tyler.id]);
  msg(null, 'Marcus — great work on the shoulder rehab. Keep the pressing light one more week.', [marcus], 26, [marcus.id]);
  msg('Film session', 'Film Thursday 3pm in the library. Bring a notebook.', [devin, tyler, chris], 50, [devin.id, tyler.id, chris.id]);

  const completions: Row[] = [];
  plans.filter((p) => p.athlete_id && p.category === 'strength').forEach((p, i) => {
    [3, 7, 10].forEach((d) => completions.push({ id: uid(), plan_id: p.id, athlete_id: p.athlete_id, section_index: (d + i) % 2, completed_on: addDays(today(), -d), created_at: ago(d * 24) }));
  });

  const profiles = [
    { id: COACH, role: 'coach', full_name: 'Coach Rice', email: 'coach@rkpl.app', push_token: null, created_at: ago(900) },
    ...athletes.filter((a) => a.user_id).map((a) => ({ id: a.user_id, role: 'athlete', full_name: a.full_name, email: a.email, push_token: null, created_at: ago(800) })),
  ];

  return { profiles, athletes, plans, checkins, competitions, messages, message_recipients: recips, workout_completions: completions };
}

const db = seed();

// Keep the coach and athlete previews in step (same-origin frames).
let chan: BroadcastChannel | null = null;
try {
  chan = new BroadcastChannel('rkpl-demo');
  chan.onmessage = (e) => {
    const next = e.data as DB;
    Object.keys(next).forEach((k) => (db[k] = next[k]));
  };
} catch {
  chan = null;
}
const broadcast = () => {
  try {
    chan?.postMessage(JSON.parse(JSON.stringify(db)));
  } catch {}
};
let session: any = null;
const listeners = new Set<(e: string, s: any) => void>();

function setUser(role: 'coach' | 'athlete' | null) {
  if (!role) session = null;
  else {
    const id = role === 'coach' ? COACH : ME;
    const p = db.profiles.find((x) => x.id === id)!;
    session = { access_token: 'demo', user: { id, email: p.email } };
  }
  listeners.forEach((l) => l(session ? 'SIGNED_IN' : 'SIGNED_OUT', session));
}
if (demoRole) setUser(demoRole);

const me = () => session?.user?.id as string | undefined;
const myAthlete = () => db.athletes.find((a) => a.user_id === me());
const isAthlete = () => db.profiles.find((p) => p.id === me())?.role === 'athlete';

/** Row visibility, mirroring the real row-level security. */
function visible(table: string, r: Row): boolean {
  if (!me()) return false;
  if (!isAthlete()) return table !== 'profiles' || true;
  const a = myAthlete();
  if (!a) return table === 'profiles' && r.id === me();
  switch (table) {
    case 'athletes': return r.user_id === me();
    case 'plans': return r.athlete_id === a.id && r.status !== 'draft';
    case 'checkins': case 'workout_completions': case 'message_recipients': return r.athlete_id === a.id;
    case 'competitions': return r.coach_id === a.coach_id && (!r.athlete_id || r.athlete_id === a.id);
    case 'messages': return db.message_recipients.some((x) => x.message_id === r.id && x.athlete_id === a.id);
    default: return true;
  }
}

function splitTop(s: string) {
  const out: string[] = [];
  let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const singular = (t: string) => t.replace(/s$/, '');

function project(table: string, row: Row, sel: string): Row {
  const parts = splitTop(sel || '*');
  let out: Row = {};
  for (const p of parts) {
    const m = p.match(/^(\w+)\((.*)\)$/s);
    if (m) {
      const [, rel, inner] = m;
      const fk = `${singular(rel)}_id`;
      if (fk in row) {
        const t = db[rel].find((x) => x.id === row[fk] && visible(rel, x));
        out[rel] = t ? project(rel, t, inner) : null;
      } else {
        const back = `${singular(table)}_id`;
        out[rel] = db[rel].filter((x) => x[back] === row.id && visible(rel, x)).map((x) => project(rel, x, inner));
      }
    } else if (p === '*') out = { ...out, ...row };
    else out[p] = row[p];
  }
  return JSON.parse(JSON.stringify(out));
}

type Filter = (r: Row) => boolean;

class Query implements PromiseLike<any> {
  private filters: Filter[] = [];
  private orders: [string, boolean][] = [];
  private lim?: number;
  private one: 'single' | 'maybe' | null = null;
  private sel: string | null = null;
  private countHead = false;
  private op: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select';
  private payload: any;
  private conflict: string[] = [];
  constructor(private table: string) {}

  select(cols = '*', opts?: { count?: string; head?: boolean }) { this.sel = cols; if (opts?.head) this.countHead = true; return this; }
  insert(v: any) { this.op = 'insert'; this.payload = v; return this; }
  update(v: any) { this.op = 'update'; this.payload = v; return this; }
  upsert(v: any, o?: { onConflict?: string }) { this.op = 'upsert'; this.payload = v; this.conflict = (o?.onConflict ?? 'id').split(','); return this; }
  delete() { this.op = 'delete'; return this; }
  eq(c: string, v: any) { this.filters.push((r) => String(r[c]) === String(v)); return this; }
  neq(c: string, v: any) { this.filters.push((r) => r[c] !== v); return this; }
  gte(c: string, v: any) { this.filters.push((r) => r[c] != null && r[c] >= v); return this; }
  lt(c: string, v: any) { this.filters.push((r) => r[c] != null && r[c] < v); return this; }
  lte(c: string, v: any) { this.filters.push((r) => r[c] != null && r[c] <= v); return this; }
  in(c: string, v: any[]) { this.filters.push((r) => v.map(String).includes(String(r[c]))); return this; }
  is(c: string, v: null) { this.filters.push((r) => r[c] == v); return this; }
  not(c: string, op: string, v: any) { this.filters.push((r) => (op === 'is' ? r[c] != v : r[c] !== v)); return this; }
  or(expr: string) {
    const conds = expr.split(',').map((e) => { const [c, op, ...rest] = e.split('.'); return { c, op, v: rest.join('.') }; });
    this.filters.push((r) => conds.some(({ c, op, v }) => (op === 'is' ? r[c] == null : String(r[c]) === v)));
    return this;
  }
  order(c: string, o?: { ascending?: boolean }) { this.orders.push([c, o?.ascending !== false]); return this; }
  limit(n: number) { this.lim = n; return this; }
  single() { this.one = 'single'; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }

  private run() {
    const t = db[this.table];
    const match = (r: Row) => visible(this.table, r) && this.filters.every((f) => f(r));
    let rows: Row[] = [];
    if (this.op === 'select') rows = t.filter(match);
    else if (this.op === 'insert' || this.op === 'upsert') {
      const list = Array.isArray(this.payload) ? this.payload : [this.payload];
      for (const v of list) {
        const ex = this.op === 'upsert' ? t.find((r) => this.conflict.every((k) => String(r[k]) === String(v[k]))) : null;
        if (ex) { Object.assign(ex, v); rows.push(ex); continue; }
        const r: Row = { id: uid(), created_at: now(), ...defaults(this.table), ...v };
        if (this.table === 'athletes' && t.some((x) => x.email === r.email)) return { data: null, error: { message: 'duplicate key value' } };
        t.push(r);
        rows.push(r);
      }
    } else if (this.op === 'update') {
      rows = t.filter(match);
      rows.forEach((r) => Object.assign(r, this.payload, this.table === 'plans' ? { updated_at: now() } : {}));
    } else if (this.op === 'delete') {
      rows = t.filter(match);
      db[this.table] = t.filter((r) => !rows.includes(r));
    }
    for (const [c, asc] of [...this.orders].reverse()) rows = [...rows].sort((a, b) => (a[c] ?? '') < (b[c] ?? '') ? (asc ? -1 : 1) : (a[c] ?? '') > (b[c] ?? '') ? (asc ? 1 : -1) : 0);
    if (this.op !== 'select') broadcast();
    if (this.lim != null) rows = rows.slice(0, this.lim);
    if (this.countHead) return { data: null, count: rows.length, error: null };
    if (this.op !== 'select' && this.sel == null) return { data: null, error: null };
    const data = rows.map((r) => project(this.table, r, this.sel ?? '*'));
    if (this.one) {
      if (!data.length && this.one === 'single') return { data: null, error: { message: 'Row not found' } };
      return { data: data[0] ?? null, error: null };
    }
    return { data, error: null };
  }

  then<A, B>(ok?: ((v: any) => A | PromiseLike<A>) | null, bad?: ((e: any) => B | PromiseLike<B>) | null) {
    return new Promise((res) => setTimeout(() => res(this.run()), 120)).then(ok, bad);
  }
}

function defaults(table: string): Row {
  switch (table) {
    case 'plans': return { athlete_id: null, source_plan_id: null, description: null, sections: [], is_template: false, status: 'draft', start_date: null, assigned_at: null, updated_at: now() };
    case 'athletes': return { user_id: null, weight_class: null, school: null, grade: null, goal: null, notes: null };
    case 'competitions': return { athlete_id: null, location: null, weight_class: null, weigh_in_at: null, notes: null, created_by: me() ?? null };
    case 'checkins': return { checkin_date: today(), am_weight: null, pm_weight: null, p1_pre: null, p1_post: null, p2_pre: null, p2_post: null, notes: null, coach_note: null, coach_note_at: null };
    case 'workout_completions': return { completed_on: today() };
    default: return {};
  }
}

async function rpc(fn: string, args: any) {
  await new Promise((r) => setTimeout(r, 150));
  if (fn === 'claim_athlete_invite') return { data: !!myAthlete(), error: null };
  if (fn === 'assign_plan') {
    const src = db.plans.find((p) => p.id === args.p_plan);
    if (!src) return { data: null, error: { message: 'Plan not found' } };
    for (const a of args.p_athletes as string[]) {
      db.plans.forEach((p) => { if (p.athlete_id === a && p.category === src.category && p.status === 'active') p.status = 'archived'; });
      db.plans.push({ ...JSON.parse(JSON.stringify(src)), id: uid(), athlete_id: a, source_plan_id: src.id, is_template: false, status: 'active', start_date: args.p_start ?? today(), assigned_at: now(), created_at: now(), updated_at: now() });
    }
    broadcast();
    return { data: args.p_athletes.length, error: null };
  }
  if (fn === 'reply_to_weighin') {
    const c = db.checkins.find((x) => x.id === args.p_checkin);
    if (c) Object.assign(c, { coach_note: String(args.p_note ?? '').trim() || null, coach_note_at: now() });
    broadcast();
    return { data: null, error: null };
  }
  if (fn === 'send_message') {
    const m = { id: uid(), coach_id: COACH, subject: args.p_subject, body: args.p_body, created_at: now() };
    db.messages.push(m);
    (args.p_athletes as string[]).forEach((a) => db.message_recipients.push({ message_id: m.id, athlete_id: a, read_at: null }));
    broadcast();
    return { data: m.id, error: null };
  }
  return { data: null, error: { message: `Unknown function ${fn}` } };
}

export function createDemoClient() {
  return {
    from: (t: string) => new Query(t),
    rpc,
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      onAuthStateChange: (cb: (e: string, s: any) => void) => {
        listeners.add(cb);
        return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
      },
      signInWithPassword: async () => { setUser('coach'); return { data: { session }, error: null }; },
      signUp: async () => { setUser('coach'); return { data: { session }, error: null }; },
      signOut: async () => { setUser(null); return { error: null }; },
      startAutoRefresh: () => {},
      stopAutoRefresh: () => {},
    },
    demo: { setUser },
  };
}

export { isoDate };
