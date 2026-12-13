-- RKPL — Rice Krispie Performance Lab
-- Full schema with role-based row level security.
-- Run once in the Supabase SQL editor (or `supabase db push`).


-- ─────────────────────────────────────────────────────────────
-- PROFILES (one per login)
-- ─────────────────────────────────────────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        text not null default 'coach' check (role in ('coach', 'athlete')),
  full_name   text not null default '',
  email       text not null default '',
  push_token  text,
  created_at  timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- ATHLETES (roster rows the coach creates; linked to a login on signup)
-- ─────────────────────────────────────────────────────────────
create table public.athletes (
  id            uuid primary key default gen_random_uuid(),
  coach_id      uuid not null references public.profiles (id) on delete cascade,
  user_id       uuid unique references public.profiles (id) on delete set null,
  full_name     text not null,
  email         text not null,
  weight_class  text,
  school        text,
  grade         text,
  goal          text,
  notes         text,
  created_at    timestamptz not null default now(),
  unique (coach_id, email)
);
create index on public.athletes (coach_id);
create index on public.athletes (lower(email));

-- ─────────────────────────────────────────────────────────────
-- PLANS (templates, drafts and assigned copies)
-- sections: [{ "title": "Breakfast", "day": "Any", "items": [{ "name": "...", "detail": "...", "options": ["swap 1", "swap 2"] }] }]
-- ─────────────────────────────────────────────────────────────
create table public.plans (
  id              uuid primary key default gen_random_uuid(),
  coach_id        uuid not null references public.profiles (id) on delete cascade,
  athlete_id      uuid references public.athletes (id) on delete cascade,
  source_plan_id  uuid references public.plans (id) on delete set null,
  title           text not null,
  category        text not null check (category in
                    ('workout','weekly','strength','wrestling','conditioning','meal','recovery')),
  description     text,
  sections        jsonb not null default '[]'::jsonb,
  is_template     boolean not null default false,
  status          text not null default 'draft' check (status in ('draft','active','archived')),
  start_date      date,
  assigned_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (athlete_id is not null or status = 'draft')
);
create index on public.plans (coach_id);
create index on public.plans (athlete_id, status);

-- ─────────────────────────────────────────────────────────────
-- WORKOUT COMPLETIONS
-- ─────────────────────────────────────────────────────────────
create table public.workout_completions (
  id             uuid primary key default gen_random_uuid(),
  plan_id        uuid not null references public.plans (id) on delete cascade,
  athlete_id     uuid not null references public.athletes (id) on delete cascade,
  section_index  int  not null,
  completed_on   date not null default current_date,
  created_at     timestamptz not null default now(),
  unique (plan_id, section_index, completed_on)
);
create index on public.workout_completions (athlete_id, completed_on);

-- ─────────────────────────────────────────────────────────────
-- DAILY WEIGH-INS: morning and/or night weight, one row per athlete per day
-- ─────────────────────────────────────────────────────────────
create table public.checkins (
  id            uuid primary key default gen_random_uuid(),
  athlete_id    uuid not null references public.athletes (id) on delete cascade,
  checkin_date  date not null default current_date,
  am_weight     numeric(5,1) check (am_weight between 50 and 400),
  pm_weight     numeric(5,1) check (pm_weight between 50 and 400),
  p1_pre        numeric(5,1) check (p1_pre between 50 and 400),   -- practice 1, before
  p1_post       numeric(5,1) check (p1_post between 50 and 400),  -- practice 1, after
  p2_pre        numeric(5,1) check (p2_pre between 50 and 400),   -- practice 2, before
  p2_post       numeric(5,1) check (p2_post between 50 and 400),  -- practice 2, after
  notes         text,
  coach_note    text,          -- coach's reply, e.g. "you can have an extra serving of rice"
  coach_note_at timestamptz,
  created_at    timestamptz not null default now(),
  unique (athlete_id, checkin_date),
  constraint checkins_has_a_weight check (coalesce(am_weight, pm_weight, p1_pre, p1_post, p2_pre, p2_post) is not null)
);

-- ─────────────────────────────────────────────────────────────
-- INVITE-ONLY: coach emails allowed to sign up (managed in the SQL editor only)
-- ─────────────────────────────────────────────────────────────
create table public.coach_allowlist (
  email text primary key
);

-- ─────────────────────────────────────────────────────────────
-- COMPETITIONS (athlete_id null = whole team)
-- ─────────────────────────────────────────────────────────────
create table public.competitions (
  id            uuid primary key default gen_random_uuid(),
  coach_id      uuid not null references public.profiles (id) on delete cascade,
  athlete_id    uuid references public.athletes (id) on delete cascade,
  name          text not null,
  comp_date     date not null,
  location      text,
  weight_class  text,
  weigh_in_at   timestamptz,
  notes         text,
  created_by    uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index on public.competitions (coach_id, comp_date);

-- ─────────────────────────────────────────────────────────────
-- MESSAGES (coach → one or many athletes)
-- ─────────────────────────────────────────────────────────────
create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null references public.profiles (id) on delete cascade,
  subject     text,
  body        text not null,
  created_at  timestamptz not null default now()
);
create table public.message_recipients (
  message_id  uuid not null references public.messages (id) on delete cascade,
  athlete_id  uuid not null references public.athletes (id) on delete cascade,
  read_at     timestamptz,
  primary key (message_id, athlete_id)
);

-- ─────────────────────────────────────────────────────────────
-- HELPERS (security definer so policies don't recurse)
-- ─────────────────────────────────────────────────────────────
create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'coach');
$$;

create or replace function public.my_athlete_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from athletes where user_id = auth.uid() limit 1;
$$;

create or replace function public.my_coach_id() returns uuid
language sql stable security definer set search_path = public as $$
  select coach_id from athletes where user_id = auth.uid() limit 1;
$$;

create or replace function public.coaches_athlete(a uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from athletes where id = a and coach_id = auth.uid());
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
create trigger plans_touch before update on public.plans
  for each row execute function public.touch_updated_at();

-- New login → profile.
--   * Email on coach_allowlist → coach (and adopts any athletes who joined before them).
--   * Anyone else → athlete, put on the coach's roster automatically
--     (or linked to the row the coach already added for that email).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  invite uuid;
  head_coach uuid;
  nm text := coalesce(new.raw_user_meta_data ->> 'full_name', '');
begin
  if exists (select 1 from coach_allowlist where lower(email) = lower(new.email)) then
    insert into profiles (id, role, full_name, email) values (new.id, 'coach', nm, coalesce(new.email, ''));
    insert into athletes (coach_id, user_id, full_name, email)
    select new.id, p.id, coalesce(nullif(p.full_name, ''), p.email), p.email
      from profiles p
     where p.role = 'athlete'
       and not exists (select 1 from athletes a where a.user_id = p.id);
    return new;
  end if;

  insert into profiles (id, role, full_name, email) values (new.id, 'athlete', nm, coalesce(new.email, ''));

  select id into invite from athletes
   where lower(email) = lower(new.email) and user_id is null
   order by created_at limit 1;
  if invite is not null then
    update athletes set user_id = new.id where id = invite;
    return new;
  end if;

  select p.id into head_coach
    from profiles p join coach_allowlist c on lower(c.email) = lower(p.email)
   where p.role = 'coach'
   order by p.created_at limit 1;
  if head_coach is not null then
    insert into athletes (coach_id, user_id, full_name, email)
    values (head_coach, new.id, coalesce(nullif(nm, ''), new.email), coalesce(new.email, ''));
  end if;
  return new;
end; $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Kept for the app's login check: true once this login is on a roster.
create or replace function public.claim_athlete_invite() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from athletes where user_id = auth.uid());
$$;

-- Assign a plan: copies it to the athlete and archives their previous active plan in that category.
create or replace function public.assign_plan(p_plan uuid, p_athletes uuid[], p_start date default current_date)
returns int
language plpgsql security definer set search_path = public as $$
declare
  src plans;
  a uuid;
  n int := 0;
begin
  select * into src from plans where id = p_plan and coach_id = auth.uid();
  if src.id is null then raise exception 'Plan not found'; end if;

  foreach a in array p_athletes loop
    if not coaches_athlete(a) then raise exception 'Not your athlete'; end if;

    update plans set status = 'archived'
     where athlete_id = a and category = src.category and status = 'active';

    insert into plans (coach_id, athlete_id, source_plan_id, title, category, description,
                       sections, is_template, status, start_date, assigned_at)
    values (auth.uid(), a, src.id, src.title, src.category, src.description,
            src.sections, false, 'active', p_start, now());
    n := n + 1;
  end loop;
  return n;
end; $$;

-- Coach sends a message to several athletes in one call.
create or replace function public.send_message(p_subject text, p_body text, p_athletes uuid[])
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  m uuid;
  a uuid;
begin
  if not is_coach() then raise exception 'Only coaches can send messages'; end if;
  if coalesce(trim(p_body), '') = '' then raise exception 'Message is empty'; end if;
  insert into messages (coach_id, subject, body) values (auth.uid(), p_subject, p_body) returning id into m;
  foreach a in array p_athletes loop
    if not coaches_athlete(a) then raise exception 'Not your athlete'; end if;
    insert into message_recipients (message_id, athlete_id) values (m, a);
  end loop;
  return m;
end; $$;

-- Coach answers a weigh-in ("you're good — add a second bowl of rice tonight").
create or replace function public.reply_to_weighin(p_checkin uuid, p_note text)
returns void
language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  select athlete_id into a from checkins where id = p_checkin;
  if a is null or not coaches_athlete(a) then raise exception 'Not your athlete'; end if;
  update checkins set coach_note = nullif(trim(p_note), ''), coach_note_at = now() where id = p_checkin;
end; $$;

-- ─────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────────────────────────
alter table public.profiles            enable row level security;
alter table public.athletes            enable row level security;
alter table public.plans               enable row level security;
alter table public.workout_completions enable row level security;
alter table public.checkins            enable row level security;
alter table public.competitions        enable row level security;
alter table public.messages            enable row level security;
alter table public.message_recipients  enable row level security;
alter table public.coach_allowlist     enable row level security;  -- no policies: invisible to the app

-- Explicit access for signed-in users (row level security below decides which rows).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.profiles, public.athletes, public.plans, public.workout_completions, public.checkins,
  public.competitions, public.messages, public.message_recipients
  to authenticated;
revoke all on public.coach_allowlist from anon, authenticated;

-- Column-level limits: nobody can change their own role or link logins by hand.
revoke insert, update on public.profiles from authenticated, anon;
grant update (full_name, push_token) on public.profiles to authenticated;

revoke insert, update on public.athletes from authenticated, anon;
grant insert (coach_id, full_name, email, weight_class, school, grade, goal, notes) on public.athletes to authenticated;
grant update (full_name, email, weight_class, school, grade, goal, notes) on public.athletes to authenticated;

-- Athletes write their weights; only reply_to_weighin() writes the coach's note.
revoke insert, update on public.checkins from authenticated, anon;
grant insert (athlete_id, checkin_date, am_weight, pm_weight, p1_pre, p1_post, p2_pre, p2_post, notes) on public.checkins to authenticated;
grant update (athlete_id, checkin_date, am_weight, pm_weight, p1_pre, p1_post, p2_pre, p2_post, notes) on public.checkins to authenticated;  -- row rules keep it to their own rows

revoke update on public.message_recipients from authenticated, anon;
grant update (read_at) on public.message_recipients to authenticated;

-- profiles
create policy "read own profile" on public.profiles for select using (id = auth.uid());
create policy "coach reads athlete profiles" on public.profiles for select
  using (exists (select 1 from athletes a where a.user_id = profiles.id and a.coach_id = auth.uid()));
create policy "athlete reads coach profile" on public.profiles for select using (id = my_coach_id());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- athletes
create policy "coach manages roster" on public.athletes for all
  using (coach_id = auth.uid()) with check (coach_id = auth.uid() and is_coach());
create policy "athlete reads self" on public.athletes for select using (user_id = auth.uid());

-- plans
create policy "coach manages plans" on public.plans for all
  using (coach_id = auth.uid())
  with check (coach_id = auth.uid() and is_coach() and (athlete_id is null or coaches_athlete(athlete_id)));
create policy "athlete reads assigned plans" on public.plans for select
  using (athlete_id = my_athlete_id() and status in ('active','archived'));

-- workout completions
create policy "athlete logs completions" on public.workout_completions for all
  using (athlete_id = my_athlete_id())
  with check (athlete_id = my_athlete_id()
              and exists (select 1 from plans p where p.id = plan_id and p.athlete_id = my_athlete_id()));
create policy "coach reads completions" on public.workout_completions for select
  using (coaches_athlete(athlete_id));

-- check-ins
create policy "athlete manages own checkins" on public.checkins for all
  using (athlete_id = my_athlete_id()) with check (athlete_id = my_athlete_id());
create policy "coach reads checkins" on public.checkins for select using (coaches_athlete(athlete_id));

-- competitions
create policy "coach manages competitions" on public.competitions for all
  using (coach_id = auth.uid())
  with check (coach_id = auth.uid() and is_coach() and (athlete_id is null or coaches_athlete(athlete_id)));
create policy "athlete reads competitions" on public.competitions for select
  using (coach_id = my_coach_id() and (athlete_id is null or athlete_id = my_athlete_id()));
create policy "athlete adds own competitions" on public.competitions for insert
  with check (athlete_id = my_athlete_id() and coach_id = my_coach_id() and created_by = auth.uid());
create policy "athlete edits own competitions" on public.competitions for update
  using (created_by = auth.uid() and athlete_id = my_athlete_id())
  with check (created_by = auth.uid() and athlete_id = my_athlete_id() and coach_id = my_coach_id());
create policy "athlete deletes own competitions" on public.competitions for delete
  using (created_by = auth.uid() and athlete_id = my_athlete_id());

-- messages
create policy "coach manages messages" on public.messages for all
  using (coach_id = auth.uid()) with check (coach_id = auth.uid() and is_coach());
create policy "athlete reads received messages" on public.messages for select
  using (exists (select 1 from message_recipients r where r.message_id = messages.id and r.athlete_id = my_athlete_id()));

create policy "coach reads recipients" on public.message_recipients for select
  using (coaches_athlete(athlete_id));
create policy "athlete reads own receipts" on public.message_recipients for select
  using (athlete_id = my_athlete_id());
create policy "athlete marks read" on public.message_recipients for update
  using (athlete_id = my_athlete_id()) with check (athlete_id = my_athlete_id());

grant execute on function public.claim_athlete_invite() to authenticated;
grant execute on function public.assign_plan(uuid, uuid[], date) to authenticated;
grant execute on function public.send_message(text, text, uuid[]) to authenticated;
grant execute on function public.reply_to_weighin(uuid, text) to authenticated;
