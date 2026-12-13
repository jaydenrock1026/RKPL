// Runs the RKPL migration on an in-memory Postgres with a Supabase-like auth stub,
// then exercises every role-based rule.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';

const db = new PGlite();
const migration = readFileSync(process.argv[2], 'utf8');

await db.exec(`
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
`);
await db.exec(migration);

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log('  ✓', msg); } else { fail++; console.log('  ✗', msg); } };

async function signup(id, email, name) {
  await db.exec(`reset role; select set_config('request.jwt.claims','',false);`);
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1,$2,$3)`, [id, email, { full_name: name }]);
}
async function as(id, email) {
  await db.exec(`reset role;`);
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: id, email })]);
  await db.exec(`set role authenticated;`);
}
async function q(sql, params = []) { return (await db.query(sql, params)).rows; }
async function throws(sql, params = []) { try { await db.query(sql, params); return false; } catch { return true; } }

const COACH = '00000000-0000-0000-0000-00000000000c';
const COACH2 = '00000000-0000-0000-0000-0000000000c2';
const ATH1 = '00000000-0000-0000-0000-0000000000a1';
const ATH2 = '00000000-0000-0000-0000-0000000000a2';

console.log('1. Login & roles (coach by allow-list, athletes open)');
await db.exec(`insert into coach_allowlist values ('coach@rkpl.test'), ('other@rkpl.test');`);
// an athlete who joins BEFORE the coach exists
const EARLY = '00000000-0000-0000-0000-0000000000e1';
await signup(EARLY, 'early@x.test', 'Early Bird');
await as(EARLY, 'early@x.test');
ok((await q(`select role from profiles where id=$1`, [EARLY]))[0].role === 'athlete', 'any email signs up as an athlete');
await signup(COACH, 'coach@rkpl.test', 'Coach Rice');
await as(COACH, 'coach@rkpl.test');
ok((await q(`select role from profiles where id=$1`, [COACH]))[0].role === 'coach', 'allow-listed email signs up as coach');
ok((await q(`select count(*)::int c from athletes where user_id=$1`, [EARLY]))[0].c === 1, 'coach adopts athletes who joined first');
ok(await throws(`select count(*)::int c from coach_allowlist`), 'app users cannot read the coach allow-list');
ok(await throws(`update profiles set role='athlete' where id=$1`, [COACH]), 'user cannot change their own role');

console.log('2. Athlete directory');
const [a1] = await q(`insert into athletes (coach_id, full_name, email, weight_class) values ($1,'Jay T','jay@rkpl.test','157') returning id`, [COACH]);
const [a2] = await q(`insert into athletes (coach_id, full_name, email, weight_class) values ($1,'Sam R','sam@rkpl.test','165') returning id`, [COACH]);
ok(!!a1.id && !!a2.id, 'coach adds athletes');
await signup(COACH2, 'other@rkpl.test', 'Other Coach');
await as(COACH2, 'other@rkpl.test');
ok(await throws(`insert into athletes (coach_id, full_name, email) values ($1,'X','x@x.test')`, [COACH]), 'coach cannot add athletes for another coach');
await as(COACH, 'coach@rkpl.test');
ok(await throws(`update athletes set user_id=$1 where id=$2`, [COACH2, a1.id]), 'coach cannot link a login by hand');
await q(`update athletes set goal='State placer' where id=$1`, [a1.id]);
ok((await q(`select goal from athletes where id=$1`, [a1.id]))[0].goal === 'State placer', 'coach edits athlete profile');

console.log('3. Athlete signup');
await signup(ATH1, 'JAY@rkpl.test', 'Jay T');
await as(ATH1, 'JAY@rkpl.test');
ok((await q(`select count(*)::int c from athletes where user_id=$1`, [ATH1]))[0].c === 1 && (await q(`select id from athletes`))[0].id === a1.id, 'pre-added email links to the coach’s row (case-insensitive)');
ok((await q(`select id from athletes`)).length === 1, 'athlete sees only their own roster row');
await signup(ATH2, 'walkon@x.test', 'Walk On');
await as(COACH, 'coach@rkpl.test');
ok((await q(`select count(*)::int c from athletes where user_id=$1 and coach_id=$2`, [ATH2, COACH]))[0].c === 1, 'new athlete lands on the head coach’s roster automatically');
const fake = await (async () => { try { await signup('00000000-0000-0000-0000-0000000000f2', 'wannabe@x.test', 'Wannabe'); return (await db.query(`select role from profiles where email='wannabe@x.test'`)).rows[0].role; } catch { return 'err'; } })();
ok(fake === 'athlete', 'a non-coach email can never become a coach');

console.log('4. Plan builder');
const sections = [{ title: 'Day 1 — Lower', day: 'Mon', items: [{ name: 'Back squat', detail: '5x5 @ RPE 7' }] },
                  { title: 'Day 2 — Upper', day: 'Wed', items: [{ name: 'Pull-ups', detail: '4x8' }] }];
const [tpl] = await q(`insert into plans (coach_id,title,category,sections,is_template) values ($1,'In-season strength','strength',$2,true) returning id`, [COACH, JSON.stringify(sections)]);
ok(!!tpl.id, 'coach creates a template');
const [dup] = await q(`insert into plans (coach_id,title,category,sections,source_plan_id) select coach_id, title||' (copy)', category, sections, id from plans where id=$1 returning id, title`, [tpl.id]);
ok(dup.title.endsWith('(copy)'), 'coach duplicates a plan');
await q(`update plans set description='Edited' where id=$1`, [dup.id]);
ok((await q(`select description from plans where id=$1`, [dup.id]))[0].description === 'Edited', 'coach edits a plan');
await as(ATH1, 'jay@rkpl.test');
ok(await throws(`insert into plans (coach_id,title,category) values ($1,'hack','meal')`, [ATH1]), 'athlete cannot create plans');
ok((await q(`select id from plans`)).length === 0, 'athlete cannot see drafts/templates');

console.log('5. Plan assignment');
await as(COACH, 'coach@rkpl.test');
ok((await q(`select assign_plan($1, $2::uuid[]) as n`, [tpl.id, `{${a1.id},${a2.id}}`]))[0].n === 2, 'assign one plan to two athletes');
await q(`select assign_plan($1, $2::uuid[])`, [dup.id, `{${a1.id}}`]);
const jayPlans = await q(`select status from plans where athlete_id=$1 order by assigned_at`, [a1.id]);
ok(jayPlans.length === 2 && jayPlans[0].status === 'archived' && jayPlans[1].status === 'active', 'new assignment archives the previous one (history kept)');
await as(COACH2, 'other@rkpl.test');
ok(await throws(`select assign_plan($1, $2::uuid[])`, [tpl.id, `{${a1.id}}`]), "another coach cannot assign to someone else's athlete");

console.log('6. Athlete dashboard & completion');
await as(ATH1, 'jay@rkpl.test');
const myPlans = await q(`select id, status from plans`);
ok(myPlans.length === 2, 'athlete sees active + previous plans');
const active = myPlans.find(p => p.status === 'active');
await q(`insert into workout_completions (plan_id, athlete_id, section_index) values ($1,$2,0)`, [active.id, a1.id]);
ok((await q(`select count(*)::int c from workout_completions`))[0].c === 1, 'athlete marks workout complete');
ok(await throws(`insert into workout_completions (plan_id, athlete_id, section_index) values ($1,$2,0)`, [active.id, a2.id]), 'athlete cannot log for a teammate');

console.log('7. Daily weigh-ins');
await q(`insert into checkins (athlete_id, am_weight, notes) values ($1, 157.2, 'morning')`, [a1.id]);
await q(`update checkins set pm_weight = 159.0 where athlete_id = $1 and checkin_date = current_date`, [a1.id]);
ok((await q(`select am_weight, pm_weight from checkins`))[0].pm_weight == 159, 'athlete adds night weight to the same day');
ok(await throws(`insert into checkins (athlete_id, checkin_date) values ($1, current_date - 2)`, [a1.id]), 'an entry needs at least one weight');
ok(await throws(`insert into checkins (athlete_id, am_weight) values ($1, 160)`, [a2.id]), "athlete cannot log a teammate's weight");
ok(await throws(`insert into checkins (athlete_id, am_weight, checkin_date) values ($1, 999, current_date - 1)`, [a1.id]), 'impossible weight rejected');
await as(COACH, 'coach@rkpl.test');
ok((await q(`select count(*)::int c from checkins`))[0].c === 1, 'coach sees athlete weigh-ins');
const [ci] = await q(`select id from checkins where athlete_id=$1`, [a1.id]);
await q(`select reply_to_weighin($1, 'Good — add a second serving of rice tonight')`, [ci.id]);
await as(COACH2, 'other@rkpl.test');
ok((await q(`select count(*)::int c from checkins`))[0].c === 0, 'other coach sees none');
ok(await throws(`select reply_to_weighin($1, 'hi')`, [ci.id]), "other coach cannot reply to someone else's athlete");
await as(ATH1, 'jay@rkpl.test');
ok((await q(`select coach_note from checkins`))[0].coach_note.includes('rice'), 'athlete sees the coach reply');
ok(await throws(`update checkins set coach_note='I can eat whatever' where athlete_id=$1`, [a1.id]), 'athlete cannot write the coach note');
await q(`insert into checkins (athlete_id, am_weight, checkin_date) values ($1, 157.0, current_date - 3) on conflict (athlete_id, checkin_date) do update set am_weight = excluded.am_weight`, [a1.id]);
ok(true, 'athlete upsert of own weights works');
// exactly what the app sends (PostgREST upsert rewrites every column it was given)
await q(`insert into checkins (athlete_id, checkin_date, am_weight, pm_weight, notes) values ($1, current_date, 157.2, 158.8, null)
         on conflict (athlete_id, checkin_date) do update set athlete_id = excluded.athlete_id, checkin_date = excluded.checkin_date,
         am_weight = excluded.am_weight, pm_weight = excluded.pm_weight, notes = excluded.notes`, [a1.id]);
ok((await q(`select pm_weight from checkins where checkin_date = current_date`))[0].pm_weight == 158.8, 'app-style weigh-in save works');
await q(`insert into checkins (athlete_id, checkin_date, am_weight, pm_weight, p1_pre, p1_post, p2_pre, p2_post, notes) values ($1, current_date, 157.2, 158.8, 159.0, 156.4, 157.6, 155.9, null)
         on conflict (athlete_id, checkin_date) do update set athlete_id = excluded.athlete_id, checkin_date = excluded.checkin_date, am_weight = excluded.am_weight,
         pm_weight = excluded.pm_weight, p1_pre = excluded.p1_pre, p1_post = excluded.p1_post, p2_pre = excluded.p2_pre, p2_post = excluded.p2_post, notes = excluded.notes`, [a1.id]);
ok((await q(`select p2_post from checkins where checkin_date = current_date`))[0].p2_post == 155.9, 'two practices (before/after) save on the same day');
await q(`insert into checkins (athlete_id, checkin_date, p1_pre, p1_post) values ($1, current_date - 5, 160.0, 157.5)`, [a1.id]);
ok(true, 'a day with only a practice weigh-in is allowed');
ok(await throws(`update checkins set athlete_id = $1 where checkin_date = current_date`, [a2.id]), "athlete cannot move a weigh-in onto a teammate");

console.log('8. Competitions');
await as(COACH, 'coach@rkpl.test');
await q(`insert into competitions (coach_id, name, comp_date, location, weight_class, weigh_in_at) values ($1,'County Champs', current_date + 10, 'Islip HS', '157', now() + interval '9 days')`, [COACH]);
await q(`insert into competitions (coach_id, athlete_id, name, comp_date) values ($1,$2,'Sam only', current_date + 3)`, [COACH, a2.id]);
await as(ATH1, 'jay@rkpl.test');
const comps = await q(`select name from competitions`);
ok(comps.length === 1 && comps[0].name === 'County Champs', 'athlete sees team comps, not teammate-only ones');
const [mine] = await q(`insert into competitions (coach_id, athlete_id, name, comp_date) values ($1, $2, 'Freestyle Open', current_date + 20) returning id`, [COACH, a1.id]);
ok(!!mine.id, 'athlete adds their own competition');
await q(`update competitions set location = 'Islip' where id = $1`, [mine.id]);
ok((await q(`select location from competitions where id = $1`, [mine.id]))[0].location === 'Islip', 'athlete edits their own competition');
ok(await throws(`insert into competitions (coach_id, athlete_id, name, comp_date) values ($1, $2, 'Fake', current_date)`, [COACH, a2.id]), "athlete cannot add a comp for a teammate");
ok(await throws(`insert into competitions (coach_id, athlete_id, name, comp_date) values ($1, null, 'Team fake', current_date)`, [COACH]), 'athlete cannot add a whole-team comp');
const teamUpd = await db.query(`update competitions set name = 'hacked' where name = 'County Champs'`);
ok(teamUpd.affectedRows === 0, "athlete cannot edit the coach's competitions");
await as(COACH, 'coach@rkpl.test');
ok((await q(`select count(*)::int c from competitions where name = 'Freestyle Open'`))[0].c === 1, 'coach sees comps athletes added');
await as(ATH1, 'jay@rkpl.test');

console.log('9. Messaging');
await as(COACH, 'coach@rkpl.test');
await q(`select send_message('Weigh-ins','Skin check at 6:30', $1::uuid[])`, [`{${a1.id},${a2.id}}`]);
await q(`select send_message(null,'Sam — film at 3', $1::uuid[])`, [`{${a2.id}}`]);
await as(ATH1, 'jay@rkpl.test');
const inbox = await q(`select m.body, r.read_at from messages m join message_recipients r on r.message_id=m.id`);
ok(inbox.length === 1 && inbox[0].read_at === null, 'athlete inbox shows only their messages, unread');
await q(`update message_recipients set read_at=now() where message_id in (select id from messages)`);
ok((await q(`select read_at from message_recipients`))[0].read_at !== null, 'athlete marks message read');
ok(await throws(`select send_message('x','y', $1::uuid[])`, [`{${a1.id}}`]), 'athlete cannot send messages');
await as(COACH, 'coach@rkpl.test');
const receipts = await q(`select read_at from message_recipients r join athletes a on a.id=r.athlete_id where a.id=$1`, [a1.id]);
ok(receipts.every(r => r.read_at !== null), 'coach sees read status');

console.log('10. Progress');
await as(COACH, 'coach@rkpl.test');
ok((await q(`select count(*)::int c from workout_completions where athlete_id=$1`, [a1.id]))[0].c === 1, 'coach sees completion history');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
