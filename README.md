# RKPL — Rice Krispie Performance Lab

Native coaching app (React Native · Expo SDK 58 · TypeScript · Supabase).
One app, two experiences: **coach** and **athlete**, decided by the account.

## What's built

| # | Feature | Where |
|---|---------|-------|
| 1 | Login, separate coach / athlete accounts | `src/app/sign-in.tsx`, `sign-up.tsx`, `src/lib/auth.tsx` |
| 2 | Coach dashboard (athletes, today's check-ins, who's missing, upcoming comps, recently assigned) + athlete directory | `src/app/coach/(tabs)/index.tsx`, `athletes.tsx` |
| 3 | Athlete profiles (add / edit / remove, plans, check-in history, progress) | `coach/athlete-edit.tsx`, `coach/athlete/[id].tsx` |
| 4 | Plan builder — workouts, weekly schedules, strength, wrestling, conditioning, meals, recovery; swap options on any item; templates, duplicate, edit, delete | `coach/(tabs)/plans.tsx`, `coach/plan/[id].tsx` |
| 5 | Plan assignment (one or many athletes, start date; old plan moves to history) | `coach/assign/[id].tsx`, `coach/pick-plan.tsx` |
| 6 | Athlete dashboard — today's workout, meals, recovery, comps, latest coach message; mark workouts complete | `athlete/(tabs)/index.tsx`, `athlete/(tabs)/plans.tsx`, `athlete/plan/[id].tsx` |
| 7 | Daily weigh-in — morning and night weight, note; coach replies ("add an extra carb tonight") | `athlete/(tabs)/checkin.tsx`, coach Home → Weigh-ins to answer |
| 8 | Competition calendar — name, date, location, weight class, weigh-in date/time, notes; team-wide or one athlete | `coach/(tabs)/calendar.tsx`, `coach/competition.tsx`, `athlete/(tabs)/calendar.tsx` |
| 9 | Simple messaging — coach → one / many / whole team, inbox, read/unread, push notification | `coach/(tabs)/messages.tsx`, `coach/compose.tsx`, `athlete/(tabs)/inbox.tsx` |
| 10 | Progress — 14-day weight trend vs weight class, overnight change, workouts in 30 days, weigh-in streak | `athlete/progress.tsx`, profile → Progress |

No AI features (by design). Security lives in the database: every table has row-level security, so an athlete can only ever read their own data and a coach only their own roster — see `supabase/migrations/0001_rkpl_schema.sql`.

**Tested:** `npm run db:test` runs the schema on an in-memory Postgres and checks 39 permission and workflow rules (all pass). `npm run typecheck` is clean and the iOS bundle builds.

---

## 1. Set up Supabase (10 min, free)

1. Create a project at supabase.com.
2. **SQL Editor → New query** → paste all of `supabase/migrations/0001_rkpl_schema.sql` → **Run**.
   Then allow your coach account(s) — the app is invite-only:
   ```sql
   insert into coach_allowlist values ('coach@email.com');
   ```
3. **Authentication → Sign In / Providers → Email**: for a small private team you can turn **Confirm email** off so people can log in right after signing up.
4. **Project Settings → API**: copy the **Project URL** and the **publishable (anon) key**.

## 2. Run it on your computer

```bash
npm install
cp .env.example .env        # paste the URL + publishable key
npx expo start
```

Scan the QR code with **Expo Go** to click around quickly. (Push notifications only work in a real build — step 3.)

## 3. Put it on your phones — no App Store, not a web app

Paste the same URL + key into both `env` blocks in `eas.json`, then:

```bash
npx eas-cli@latest login
npx eas-cli@latest init          # links the project, fills in the projectId
```

**iPhones → TestFlight** (needs the $99/yr Apple Developer Program):

```bash
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

Then in App Store Connect → your app → **TestFlight**, add testers. Internal testers (up to 100) must be on your App Store Connect team; external testers (up to 10,000) just need an email or a public link, but the first build of each version goes through a quick Beta App Review. Everyone installs Apple's **TestFlight** app and gets RKPL from there. Builds expire after 90 days — run the build command again to refresh.

**Android → direct install (free):**

```bash
npx eas-cli@latest build --platform android --profile preview
```

You get a link to an `.apk` — open it on the phone and install.

## 4. First use

1. Coach (email on `coach_allowlist`) downloads the app and **creates an account** → lands in the coach app.
2. Coach → **Athletes → Add** with each athlete's email.
3. Athletes download the app and sign up **with that same email** → they land in the athlete app, linked to the coach.
4. Coach builds a plan in **Plans → New**, then **Save & assign**.

> Invite-only: an email that isn't on a coach's roster or on `coach_allowlist` can't create an account.
> For a private group on iPhone, invite people by email in TestFlight and don't turn on the public link.

## Notes

- `com.rkpl.app` is the bundle ID in `app.json` — change it if Apple says it's taken.
- Push messages are sent from the coach's phone through Expo's push service. Fine for a team; move to a Supabase Edge Function later if you scale up.
- "Rice Krispies" is a Kellogg's trademark. A private team app is low risk, but check before selling this or listing it publicly — the RKPL mark stands on its own.

## Free option: home-screen app (iPhone + Android, no fees)

1. Put your Supabase URL + publishable key in `.env`.
2. `sh scripts/build-web.sh` (set `REPO=YourRepoName` if the GitHub repo isn't named `RKPL`).
3. Publish the `dist-web` folder to the repo's `gh-pages` branch; in GitHub → Settings → Pages, deploy from `gh-pages`.
4. On the phone: open `https://<github-user>.github.io/RKPL/` in **Safari** → Share → **Add to Home Screen**. It opens full-screen with the RKPL icon.

Push notifications aren't used in this version — coach replies show when you open the app.
