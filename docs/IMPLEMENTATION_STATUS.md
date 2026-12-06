# CalDef — Implementation Status

Living record of what actually exists. Update this at the end of every
phase, before compacting context, and whenever a claim in it stops being
true.

A feature belongs under DONE only if it was **tested and verified**, not
merely written. "It compiles" is not done.

Last updated: 2026-12-05

---

## Phase plan

| # | Phase | Status |
|---|-------|--------|
| 0 | Scaffold, docs, env, git | DONE |
| 1 | Database schema and RLS | DONE |
| 2 | Auth and app shell | DONE |
| 3 | Nutrition and TDEE domain logic | DONE |
| 4 | Food providers (USDA, OFF, cache) | DONE |
| 5 | Food logging and diary | DONE |
| 6 | Weight tracking and adaptive TDEE | DONE |
| 7 | 2-Month Cut phase mode | DONE |
| 8 | Recipes, saved meals, favorites, barcode | DONE |
| 9 | AI layer | DONE |
| 10 | PWA, rate limiting, security hardening | DONE |
| 11 | Acceptance pass and Vercel deploy | IN PROGRESS — deployed and verified signed-in on production; **open until the owner's iPhone checks pass** |
| 12 | Personal Food Intelligence (spec §12) | DONE — 12A–12H live on production (2026-10-07). Not yet checked signed-in on production |
| 13 | Universal / multilingual food intelligence (spec §13) | IN PROGRESS — 13A–13C, 13G–13M done (13L/13M committed `e31090a` and deployed 2026-11-17); 13N and the parser's `original_text` remain |
| 16 | Strength training and visual identity (spec §16) | DONE — second pass 2026-11-17: "Scoreboard" redesign and the full training module, **seen in a real browser** at 360/390/430/1280 px on development. iPhone checks still open; see TODO |
| 14–19 | Later roadmap (spec §14) | Not permitted before 12 and 13 are stable |
| UX | Daily-use overhaul (owner's brief of 2026-11-17, evening) | DONE on development and deployed — iPhone checks open |
| 2.0 | CalDef 2.0 redesign — Luxury Tech / Midnight Purple (owner's brief of 2026-11-17, night) | DIRECTION APPROVED (Concept B "Chronograph", refined); v2 key screens awaiting the owner's final visual confirmation. No visual code changed. See "CURRENT WORK" and `docs/DESIGN_DIRECTION.md` |

---

## CURRENT WORK — CalDef 2.0 redesign (V3 approved 2026-11-19)

**In production since 2026-12-06.** On the owner's instruction ("fusionne
caldef-2 dans main"), `caldef-2` (phases 1–5) was merged into `main`
(`3b33ef0`, no database migration; the merged tree is identical to the
tested `caldef-2`). Vercel built it to production (`dpl_M6fL5no6…`, READY,
`caldef-woad.vercel.app`): `/login` and `/signup` 200, `/diary` and
`/weight` redirect to sign-in, the per-theme `theme-color` is served. Not
checked: production signed in, and an iPhone. Remaining: media (gated).
Phases 1–5 below are therefore no longer "awaiting review on the preview"
but live.

Resume here. The owner approved V3 "Chronograph Refined" as the design
foundation and authorised incremental implementation, after two data fixes
and the status-bar test pages. Each phase is reviewed (screenshots, both
themes, tests) before the next; visual work happens on branch `caldef-2`,
whose Vercel **preview deployments use the DEVELOPMENT database** (preview
env vars added 2026-11-19: development URL and publishable key only; no
USDA/Gemini keys, so search there runs without USDA and AI shows as off).
`main` (production) changes only when the owner approves a merge.

| Step | State |
|---|---|
| Ligature folding in food search | DONE — `6077d21` on main, migration 26 on dev + prod |
| Every food-add path written once, whole | DONE — `fabb256` on main |
| Status-bar lab (`/lab/statusbar/`, 4 variants) | DONE 2026-12-05 — owner tested on iPhone: the variants differ little, the top shows iOS's blur, nothing unreadable; owner delegated the choice → **L1 "Open porcelain"** (`default` status bar, `theme-color` per scheme). Lab removed (pages, `/lab` public prefix, X-Robots rule) |
| Exercise usage (read-only, production) | DONE — 1 completed session, 1 template, 8 exercises so far: too little for a top-20 by frequency. Ranking kept out of the public repo |
| Media wave 1 (the owner's 8 exercises) | REVIEWED by hand — 7 with licensed start/end drawings, wrist curl none; mapping kept locally (`.vercel/caldef-ops/media-wave1.json`, git-ignored) until wave 2 makes it a neutral catalogue file. wger clips: candidates, not yet watched |
| Phase 1 — tokens, Midnight palette, both themes, Geist, 12 px labels | DONE on `caldef-2` (`a1b5db6`) — awaiting the owner's review on the preview |
| Phase 2 — shell, navigation, capsule, Today | DONE on `caldef-2` 2026-12-05 — awaiting the owner's review on the preview. L1 top bar (light/near-black, `default` status bar, per-theme `themeColor` + sync to the app's chosen theme), "More" grid sheet (6 tiles), solid tab bar (purple + heavier stroke + top mark, 12 px labels, hidden while a field has the keyboard), session capsule as the tab bar's first row (training / resting countdown / "N sets waiting to sync" amber; desktop docked bottom right), `Slab` as an inset Midnight card, Today per V3 (balance card, workout card, meals as full rows with "Add", three thumb tiles incl. weigh-in sheet). Seen in a browser on development at 360/390/1280, light and dark, with a real session (training and resting states) and a simulated unsent queue (waiting state). Tests 1111, typecheck, lint, build pass. Not seen on an iPhone |
| Phase 3 — live session, training home, library (no media) | DONE on `caldef-2` 2026-12-05 (`534d42f`, `7bb195f`) — awaiting the owner's review on the preview. Live workout full screen (no top bar, no tab bar) in explicit states — set ready / saving / resting / refused / all done (`lib/training/session-flow.ts`) — one primary action ("Complete set N · 80 kg × 6", locked while saving; "Skip rest" while resting, no Complete then), set rows with state word + shape (Saved, Saving, Waiting to sync, Not saved, Now, Planned), steppers whose figure is a typed field, "Reuse" last time, saved sets corrected in place, rest arc, Finish only once nothing waits (and "Finish workout" in the menu, with what is left out said first). Exercise page: "Back to set N", "Already in this workout". Training home per V3 (one "now" card, week on a light card, three shortcuts). Library: chips with counts, "Your lifts", matched alias shown, monogram plates. Seen in a browser on development (real refusal, real offline/online, finish) at 360/390/1280, light and dark. Not seen on an iPhone. V3's "Latest record" card on the Training home is not built (an honest all-time record needs every session read) |
| Retry tokens for the remaining paths (Quick Add, recipes, saved meals, AI review) | DONE before phase 4 — `fabb256` ("Every food-add path written once, whole"), invariant 27; nothing left to do when phase 4 started |
| Phase 4 — Nutrition (usuals first, edit sheet, pips) | DONE on `caldef-2` 2026-12-06 — awaiting the owner's review on the preview. Nutrition page per V3: title, day nav on the page (round buttons, date pill, "Back to today"), Midnight balance card (eaten of target, left/over, target mark, meals logged, three macros "of target g" with bars, estimated share), meals with "· N kcal" and a "+ Add" chip. Rows: name, **pips** (exact 3 / strong 2 / estimated 1 / rough 0, said in words to a screen reader), portion and protein, kcal column. A tap opens the **edit sheet**: meal and day, food, pips with the level in words and why, amount first (stepper, typed, comma accepted, live kcal and protein in proportion), "Save · N kcal", then Log again / In words / Star / Remove (Remove now asks once). **Usuals first**: an empty meal is a dashed "Not logged yet" card offering the saved meal set for that meal ("Usual: …") and "Same as yesterday"; both open a confirmation sheet (amounts adjustable, 0 leaves a food out, total, nothing written until "Add this meal · N kcal"), one operation key. A past day with nothing logged says "unknown, not zero". Seen in a browser on development at 360/390/1280, light and dark, with a real save, a real usual meal added, and a real offline add retried online (written once). Not seen on an iPhone. The add tool's own screens (search, amount, review) are unchanged in this phase |
| Phase 5 — Progress and secondary screens | DONE on `caldef-2` 2026-12-06 — awaiting the owner's review on the preview. Progress (`/weight`) in three views behind a segmented control that is links (`?view=strength`, `?view=cut`): **Weight** — the smoothed trend as one figure with unit and "per week over the last 28 days", the chart with the trend in purple, readings as neutral dots and a dotted, labelled 7-day projection at the current rate; last weigh-in and "to your goal" (from the trend); record a weigh-in; weigh-ins to see and remove; expenditure. **Strength** — estimated 1RM per exercise (Epley, best set each session, `liftStrength` in `lib/training/lifts.ts`), "best 82.5 kg × 7", a sparkline each on its own scale, then sessions per week (this week purple). **Cut phase** — day N of 56, bar, days left and end date, start / trend now / projected / stretch (estimates labelled), the full phase page a tap away; "Start a 2-Month Cut" when none runs. Secondary screens: "‹ Back" on Settings, Recipes & foods, Cut phase, Assistant, History and Exercises (`components/back-link.tsx`: back through history, or to the page it belongs to); the History calendar in the V3 marks (done purple, planned outline colour, today purple ring). Seen in a browser on development at 360/390/1280, light and dark, no horizontal scroll at 360. The development fixture account now has a cut phase running (started for this check). Not seen on an iPhone |
| Phases 6–8 | TODO — gated: media (DESIGN_DIRECTION §9) |
| Media UI | GATED — phases 12–13 stable first |

## PREVIOUS WORK — daily-use overhaul (brief of 2026-11-17)

Resume here. The brief: push the Scoreboard design much further, judged by
three journeys — **add a food to the right meal and date**, **log a set
between two exercises**, **understand progress on opening the tab**. Ten
phases (0 audit … 9 delivery). The restaurant work (13L/13M) that sat
uncommitted beside it was finished and committed on its own on 2026-11-17
(see TEST RESULTS).

| Phase | State |
|---|---|
| 0 Audit and reference captures | DONE 2026-11-17 |
| 1 Art direction | DONE — "Ledger" chosen over "Meal tiles" (`direction-a-vs-b.png`); foundations in `7c74442` |
| 2 Data reliability (plan ↔ session link) | DONE — `54bf4e4`, migration `20261118000003` on development AND production (25), SQL suites pass on both |
| 3 Nutrition | DONE — `7c74442`; journey driven in a browser (see below) |
| 4 Live session | DONE — `df7045e` |
| 5 Training home, catalogue, workouts | DONE — `3438d41` |
| 6 Progress | DONE — `2404426` |
| 7 Today and sign-in | DONE — `2404426` |
| 8 Validation | DONE in a browser — `132ee4c`; **iPhone not done** |
| 9 Delivery | DONE — all commits pushed and deployed READY |

**Next action:** the owner's iPhone pass (checklist at the end of this
section). Then, if wanted: retry tokens for Quick Add / recipes / saved
meals / the AI review, and password recovery (not built).

### Phase 0 — audit (2026-11-17)

**State found.** Branch `main`, `975c7bd`, equal to `origin/main` and to
the production deployment (`dpl_EaTKwfo3…`, READY). Working tree: the
restaurant work only. Development database awake; 980 exercises listed
(the brief's 996 predates the 16 retired duplicates).

**How it was looked at.** Production build (`next build && next start`)
against development, signed in as the development fixture
(`caldef.studio.verify@example.com`, filled by
`.vercel/caldef-ops/design-fixture.mjs`: 21 weigh-ins, 7 foods today, 3
workouts, 4 sessions), in headless Chromium. Production was not signed
into: no test account is written there. Captures, first screen at
**360×740, 390×844, 430×932 and 1280×800**, plus the full page at 390, in
`docs/design/2026-11-17-ux/before/`: today, nutrition, add-food, training
(idle and with a session running), catalogue, exercise (Ab Crunch
Machine), new workout, session, progress, phase, login.

**The brief's findings, each checked on the current version:**

| Finding | Verdict |
|---|---|
| Nutrition: the summary pushes the meals down | Confirmed — first meal starts at 575 px of 844 |
| Date is not selectable | Confirmed. Arrows and "Today" already exist |
| No "+" per meal; context not carried | Confirmed — one "Add food", meal chosen last, date never shown |
| "1 × 100 g · 100 g" | Confirmed in code (`describePortion` + grams), for a serving named by its weight |
| Share of estimated calories | Present; what was estimated is not explained |
| Nothing says where an entry went | Confirmed — the form silently resets |
| Plan ↔ session matched on date + name | Already changed: workout + day + "started after planned". Still no occurrence id |
| Session: every exercise equal, the clock dominates | Confirmed |
| Training opens on "0 sessions this week" | Confirmed; the library is the last row; two "create" buttons when empty |
| "développé couché" | Already works (alias + accent folding, tested) |
| Ab Crunch Machine: a wall of text | Confirmed |
| Progress: one figure dominates, form open, chart below the fold | Confirmed — chart starts at ~800 px |
| "1 weeks" | Confirmed in code (`phase-dashboard.ts`) |
| Today picks the first empty meal by itself | Confirmed ("Log dinner") |
| Reached vs exceeded look the same | Partly — the words differ, the bar does not |
| Sign-in offers "Create one" while signup is closed | Confirmed; there is no password recovery at all |
| Themes and languages | English only, no translation layer; a dark token set exists and nothing switches to it |
| Tab bar covering the last row | Not reproduced — every page ends above it |

### Phases 1–3 (2026-11-17)

- **Direction.** Two compositions of Nutrition with the same data: A
  "Ledger" (compact strip, meals are the page, "+" per meal) and B "Meal
  tiles" (hero figure, swipeable meal tiles, docked add bar). A kept: the
  foods stay visible, the first meal is at ~310 px, and B had to guess a
  meal for its docked bar. Foundations: 44 px controls (button, input,
  select), `Slab size="strip"`, an arrival mark (`[data-new]`: a volt flash
  plus an ink edge that stays — readable with reduced motion), reached vs
  over (words + warning colour + a notch at the target), an Appearance
  setting (system/light/dark, next-themes, stored on the device), toasts
  at the top.
- **Plan link.** `workout_sessions.schedule_id` (unique when set,
  restrictive policy against foreign plan ids) and a 5-argument
  `start_workout` overload; the 4-argument one is unchanged for the old
  deployment. Old sessions have no link and match by the old rule,
  reported `inferred` (`lib/training/plans.ts`). Starting from a plan row,
  Today's planned card, or a workout planned today links the occurrence.
- **Retry-safe food log.** `food_logs.client_token` + unique index;
  `logCachedFood` answers a duplicate token with the first entry. Only the
  main add path sends a token so far — Quick Add, recipes, saved meals and
  the AI review do not yet.
- **Nutrition journey, driven in headless Chromium at 390×844 against the
  production build on development:** open 16 Nov with the arrow → "+" on
  Lunch (sheet says Lunch · Mon 16 Nov · Yesterday) → Search "banana" →
  Bananas, raw → 135 g (review: 135 g · 120 kcal · Lunch · Mon 16 Nov) →
  "Back to results" keeps the list → Add to Lunch → lands on
  `/diary?date=2026-11-16&saved=871`, the row marked in Lunch. A recent
  food (Onions) from My foods: one tap to the review. **Offline**: the form
  stays, says nothing was added; back online, retry → exactly one row
  (checked in the database).
- Found and fixed on the way: a submit with no connection replaced the
  whole diary with the error screen; the sheet could keep an old day if
  the day changed underneath it (now keyed by the day).

### Phases 4–9 (2026-11-17)

- **Session** (`active-session.tsx`, `rest-timer.tsx`): the current
  exercise open and marked "Now", the others folded to one line, the next
  one scrolled into view; Last / Plan / done told apart; the next set
  marked in its table and offered by a docked bar ("Next · set 2 of 4 ·
  80 × 6 · planned, not logged yet" → Done) that computes exactly what the
  tick records (a first version announced last time's 82.5 kg while the
  tick would have saved the typed 80 — caught on screen); the rest timer
  takes the bar's place and names the next set; the bar hides while a
  field has the keyboard. "Find an alternative" in the session menu
  (`alternatives-sheet.tsx`) with reasons, and a confirmation saying what
  happens to logged sets and that the workout is not edited.
- **Training home** by state (Resume / Start planned / list / Create my
  first workout), Free · Exercises · History beside the main action, the
  week strip only when it has something in it.
- **Exercise page**: facts first; the cue as steps (`lib/training/
  instructions.ts`) — Ab Crunch Machine reads Set up (3) / Move / Return
  with tips apart. **Media: none added.** The two catalogue sources carry
  no licence for images (spec §16.10), so the page stays text.
- **Picker**: the selection as removable chips, kept across searches.
- **Progress**: four figures then the chart (at phone width, legend by
  shape); weigh-in behind a button, in a sheet, comma accepted, "replaces
  that day" said. Projection sentence pure and tested (tenths, plurals).
- **Today**: "Add food · To <meal> · you can change it" from the user's
  clock; Resume / Start <name> / Open Training. Reached vs over: words,
  warning colour, a notch.
- **Sign-in**: slab and tagline; no signup link while closed. **Password
  recovery does not exist** in the app (no route, no email flow); none is
  offered. Building it needs the Supabase redirect URLs and a reset page.
- **Appearance**: System / Light / Dark in Settings (device-local). Dark
  checked on Nutrition, session and Progress; volt marks moved from
  `bg-foreground` to `bg-slab` so they stay on ink in dark.

### Test results (2026-11-17, working tree incl. the restaurant WIP)

| Command | Result |
|---|---|
| `npm run test` | 99 files, **1071 tests passed** |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0 |

Each commit was also checked on a clean checkout (`git worktree`), without
the restaurant work: tests pass there (1037 → 1047 as the commits landed).
SQL: `plan_link.sql`, `training.sql`, `rls_isolation.sql` pass on
development and on production (rolled back).

**Browser checks (headless Chromium, production build, development data):**
no horizontal overflow on 14 routes at 360 and 1280 px; on 10 routes the
last element ends ≥ 23 px above the tab bar / docked bars; journeys:
nutrition (previous day → Lunch → search → amount → saved and marked),
offline add and retry (one row), session (log from the bar, correct a
set, rest, leave, return with the rest still counting, finish, history,
restart shows the corrected sets as Last), workout creation (accents,
chips, reorder, saved order).

**Not checked:** a real iPhone (keyboard, safe areas, lock, one hand);
password recovery (absent); the barcode camera; the AI paths beyond the
add tool's tabs rendering; production signed in (no account is written
there); the toast itself (it disappears before a scripted capture).

**Development data left:** the fixture `caldef.studio.verify@example.com`
(development only) holds the design fixture, two 16 Nov entries, a "Push B
test" workout and a Push A session in progress. Remove with
`node .vercel/caldef-ops/studio-fixture.mjs remove` when no longer needed.

### iPhone checklist for this overhaul (expected result after each)

1. Nutrition: tap the date → the phone's calendar opens; pick yesterday →
   the diary of yesterday, "Back to today" shown.
2. "+" on Lunch → sheet says Lunch · that day; search, pick, type `135`
   → the review shows 135 g, its kcal, Lunch and the day; Add → the sheet
   closes, the row is marked in Lunch, a confirmation names Lunch and the
   day.
3. Airplane mode, add again → the form stays, "No connection — nothing was
   added yet"; network back, Add → one entry, not two.
4. Session: the docked bar sits above the tab bar, Done logs the set with
   the thumb; tap a reps field → the keyboard opens, the field is
   visible, the bar steps aside; `82,5` is accepted.
5. Rest: lock the phone 30 s → on unlock the remaining time is right and
   the next set is named under the timer.
6. Progress: chart visible without scrolling; "Record a weigh-in" → sheet
   with the decimal keyboard; `88,4` saves.
7. Installed app (PWA): the top bar and tab bar clear the notch and the
   home indicator; Settings → Appearance → Dark works.

**Priorities.** (1) Nutrition: compact summary, date picker, "+" per meal,
context kept to the end, visible result. (2) Session: one active exercise,
the next set next to its button. (3) Progress: chart under a compact
summary, weigh-in behind a button. Then Training home by state, Today,
sign-in, the plan link, and the catalogue details.

---

## DONE

### Phase 0 — foundation

- Next.js 16.3.0 scaffold: TypeScript, Tailwind v4, ESLint, App Router,
  `src/` layout, `@/*` import alias. React 19.2.8.
- shadcn/ui initialised (radix base, nova preset) with 18 base
  components in `src/components/ui/`.
- Vitest 4 + Testing Library configured; `npm run test`,
  `npm run typecheck` scripts added.
- Supabase project confirmed: `CalDef` (`tcgtimmyakysjdgxugfp`), org
  `Melo Org`, **free plan**, Postgres 17.6, eu-west-1, ACTIVE_HEALTHY.
- `.env.local` written with the real Supabase URL and publishable key;
  `.env.example` carries names only. `.gitignore` ignores every `.env*`
  with a single `!.env.example` exception — both directions verified
  with `git check-ignore` before the first commit.
- Private GitHub repo `Kuroki13/CalDef`, pushed.
- `docs/PRODUCT_SPEC.md`, `docs/ARCHITECTURE.md`, this file. CLAUDE.md
  extended with session-startup rules.

### Phase 1 — database

- 20 tables created through `supabase/migrations/` only (6 migrations,
  `20260810000001` … `20260810000006`). Nothing was created by hand in
  the dashboard.
- Every table has: primary key, foreign keys with deliberate
  `on delete` behaviour, indexes on all FK and lookup columns,
  `created_at`/`updated_at` with a `set_updated_at` trigger, and RLS
  enabled with exactly 4 policies (select/insert/update/delete).
- `auth.uid()` is wrapped in a scalar subquery in every policy, so it is
  evaluated once per statement rather than once per row.
- `handle_new_user` trigger creates a `profiles` row on signup —
  verified firing for both test users.
- 12 enum types; `pg_trgm` enabled with a GIN index on a generated
  `foods.search_text` column for local cache search.
- Structural safety guard: `daily_targets.calories` has a
  `check (calories between 800 and 10000)`, so no code path can persist
  a starvation-level target.
- `revoke all on all tables in schema public from anon`.

### Phase 2 — auth and app shell

Written in the session of 2026-08-10, verified and committed 2026-08-22.

- `@supabase/ssr` wiring: `src/lib/supabase/client.ts` (browser),
  `server.ts` (server components, actions, route handlers) and
  `proxy.ts` (session refresh). Only the publishable key is ever used —
  the service_role key appears nowhere in the codebase.
- Server-side identity comes from `getClaims()`, which verifies the JWT
  signature. `getSession()` is never trusted in server code.
- `src/proxy.ts` — Next.js 16 renamed `middleware` to `proxy`. Refreshes
  the session and performs the optimistic signed-out redirect. Treated
  as a convenience check, not the authorization boundary: `(app)/layout`
  re-verifies the user, and RLS is the real enforcement.
- Route groups: `(auth)` for login/signup, `(app)` for the authenticated
  shell. `/onboarding` sits outside both because it runs before setup is
  complete.
- Signup / login / logout as server actions with zod validation. The
  `next` redirect parameter is constrained to same-origin paths, so it
  cannot become an open redirect.
- `/auth/confirm` route handler exchanges the emailed OTP for a session.
- Onboarding collects profile, goal and first weigh-in in one form,
  writing `profiles`, `goals` and `weight_entries`. Settings edits the
  same data and carries the AI kill switch (`profiles.ai_enabled`).
- Dashboard renders real profile/goal/weight data — no placeholder
  figures. Responsive shell: sidebar from `md`, bottom tab bar below.
- `src/lib/env.ts` (public) and `src/lib/env.server.ts` (guarded by
  `server-only`, so a client import fails the build). Missing API keys
  disable their feature rather than crashing, per ARCHITECTURE
  invariant 3.
- Supporting domain helpers, both pure and unit-tested:
  `src/lib/units.ts` (kg/cm storage, lb/in display) and
  `src/lib/dates.ts` (calendar days resolved against the profile's
  timezone, `YYYY-MM-DD` strings to avoid Date drift).
- Navigation is grown one phase at a time — `src/lib/nav.ts` lists only
  routes that render something real, so there are no dead links.

### Phase 3 — nutrition and TDEE domain logic

Pure functions, no I/O, 130 unit tests. This is the layer the spec's
worked examples are encoded against.

`src/lib/nutrition/`

- `units.ts` — portion units (g / ml / serving) to grams. A serving
  amount with no serving attached throws rather than guessing; inventing
  a weight here would put a fabricated number in the diary. `ml` falls
  back to 1 g/ml, and a food's own `food_servings` row always wins over
  that fallback.
- `macros.ts` — every calorie figure in the app is produced here, by
  scaling a per-100 g `food_nutrients` row to a gram weight. Also macro
  targets (protein fixed from bodyweight first, fat floored at 20% of
  calories, carbohydrate taking the remainder) and a plausibility check
  that flags rows whose stated calories contradict their macros, which
  community-contributed data frequently does.
- `totals.ts` — diary aggregation. Sums stored values and never
  recomputes them from a food, so a later provider revision cannot
  silently rewrite yesterday's diary. `meanDailyIntake` divides by
  elapsed days rather than logged days: dividing by logged days would
  inflate apparent intake and corrupt the expenditure estimate.

`src/lib/tdee/`

- `constants.ts` — `KCAL_PER_KG = 7700`, the rate bands, the recommended
  band (0.75–1.0% of bodyweight/week) and both calorie floors, in one
  place per ARCHITECTURE §6.
- `bmr.ts` — Mifflin-St Jeor plus activity multipliers. A seed only.
  `sex: other` takes the mean of the two constants rather than defaulting
  to either.
- `trend.ts` — EWMA smoothing, alpha 0.1 (~19-day centre of mass). Gaps
  hold the previous value rather than interpolating, because
  interpolation would invent readings. Verified to barely move for a
  single 2 kg anomalous weigh-in.
- `adaptive.ts` — the expenditure estimate,
  `intake + (trend_change × 7700) / days`. The arithmetic is trivial; the
  substance is the refusal to publish. Gated on 14 days, 8 weigh-ins and
  10 logged days; blended toward the prior at 0–40% by confidence;
  damped a further 70% inside a phase's first fortnight (spec 8.9); and
  rejected outright if the observation falls outside 800–10000 kcal.
  A low-confidence estimate is shown but cannot move a target.
- `feasibility.ts` — the two-function split ARCHITECTURE §7 requires.
  `assessTarget` reports what a target demands, however unflattering.
  `recommendPlan` decides what the app will actually recommend, and
  cannot return a rate above the band or a figure below the floor.
  Calorie targets round **up**, never down, so rounding can never push
  the resulting rate past the top of the band.
- `milestones.ts` — the weekly roadmap, generated from a bodyweight-
  relative rate rather than a flat subtraction, with the stretch path
  produced separately and never feeding a calorie target.

Both of spec 8.2's worked examples are pinned by tests:

| Target | Required | Classification | App recommends |
|--------|----------|----------------|----------------|
| 111.8 → 99 kg / 56 d | 1.6 kg/wk, ~1760 kcal deficit, ~1597 kcal intake | Very aggressive | ~2128 kcal, projecting ~103 kg |
| 111.8 → 90 kg / 56 d | 2.7 kg/wk, ~2998 kcal deficit, ~359 kcal intake | Not realistic for the timeframe | 90 kg stays the long-term goal |

The milestone generator reproduces the spec's illustrative roadmap
(111.8 · 110.7 · 109.6 · 108.5 · 107.4 · 106.3 · 105.2 · 104.1 · 103)
and the ~103–105 kg recommended end-of-phase range, both of which fall
out of the 0.75–1.0%/week band rather than being hardcoded.

### Phase 4 — food providers

Verified end to end against the live APIs and the real database on
2026-08-23.

- `types.ts` — the neutral `Food` / `FoodServing` / `ProviderResult`
  shapes. No provider payload escapes `src/lib/food`.
- `provider.ts` — the `FoodProvider` port, a `fetch` wrapper with a 6 s
  timeout and the descriptive User-Agent Open Food Facts asks for, and
  `safeProviderCall`, which turns a failure into a value. Error text is
  sanitised in one place because a USDA request URL contains the API key.
- `usda.ts` — search only, restricted to Foundation and SR Legacy, which
  is what "generic whole food" means. Nutrients are matched on stable
  numeric ids rather than names. A row missing energy has it derived from
  its macros; a row with neither is dropped rather than logged as zero.
  Only Foundation and SR Legacy are marked verified.
- `off.ts` — v3 for barcode lookup as the spec directs, `/cgi/search.pl`
  for search. Nothing from here is ever marked verified. Sodium is
  converted from g to mg. A product with no energy value, or a serving
  whose gram weight will not parse, is skipped rather than guessed.
  - **Search endpoint corrected 2026-09-05.** It previously called
    `/api/v2/search`, which filters on tags and *ignores* a parameter it
    does not recognise instead of rejecting it. `search_terms` was
    therefore dropped on every query and the call returned page 1 of the
    unfiltered database — the same arbitrary products regardless of what
    was typed. Reported by the account owner: "dubai" returned Sidi Ali
    water and Jaouda yoghurt. `/cgi/search.pl` reads `search_terms` and
    returns the same response shape, so the mapping was unchanged.
  - The regression is covered twice, because neither test catches it
    alone: `off.test.ts` asserts the request URL is `/cgi/search.pl` and
    carries the term (a mocked fetch returns its fixture whatever URL it
    is given, so only the URL assertion has any force), and the live
    suite asserts that "dubai" returns products naming it, or none.
    Accent-folded — the matches are largely French and German and spell
    it "Dubaï", which the first version of the test wrongly rejected.
- `cache.ts` — reads and writes `foods` / `food_servings` /
  `food_nutrients`. Cache search matches each whitespace/comma-separated
  term independently rather than the whole query as one substring:
  provider names are punctuated in ways nobody types ("Chicken, breast,
  boneless, skinless, raw"), so a single-substring match missed the cache
  on essentially every multi-word query and sent us back to the provider
  for a food we already held.
- `registry.ts` — concurrent fan-out across cache, USDA and OFF, with
  per-source success reported so the UI can say a result set is
  incomplete. Deduplicates within a source but deliberately not across
  sources, since the same food from two providers has two provenances.

### Phase 5 — food logging and diary

Verified end to end against the production build with a real signed-in
session on 2026-08-23.

- `rate-limit.ts` — fixed-window counter keyed on the user id. Honest
  limitation documented in the module: serverless instances do not share
  memory, so the effective limit is per-instance. That is enough to stop
  a runaway client burning the USDA quota, which is the actual risk; it
  is not a defence against a distributed attacker and is not described
  as one. The claim that a shared limiter would need a paid add-on was
  wrong and is corrected under DECISIONS: Postgres is already there. The
  reason it stays per-instance is cost against benefit.
- `api/foods/search` and `api/foods/barcode` — authenticate, then rate
  limit, then validate, in that order. Limiting before authenticating
  would let an anonymous caller spend another user's budget. The barcode
  route's input regex matches the `foods.barcode` check constraint
  exactly, so anything it accepts the database will accept too.
- `lib/diary.ts` — day reads, joined to the food that produced each
  entry. Queries rely on RLS for scoping rather than adding a `user_id`
  filter, so a forgotten filter returns nothing rather than another
  user's rows.
- `lib/targets.ts` — computes a daily target once and stores it. Past
  days are never back-filled: the target you were working to is part of
  the record, and recomputing it later would rewrite history and make
  adherence figures meaningless.
- `tdee/daily-target.ts` — the everyday target for a goal with no end
  date, floored the same way the phase engine is. Lands at ~2130 kcal and
  179 g protein for the spec's starting subject.
- `diary/actions.ts` — the convergence point from ARCHITECTURE §4. The
  client posts the chosen food, but its nutrient values are used only to
  seed the cache; the entry's own macros are then computed from the row
  the database actually holds, so a tampered payload cannot inflate an
  entry.
- Diary UI: day navigation, per-meal grouping, totals against target,
  inline amount editing and removal. Source badges distinguish USDA
  verified from community-contributed data, as the spec requires.

Not in this phase, by design: barcode scanning has no camera UI yet. The
route exists and is tested, but nothing calls it — that is Phase 8.

### Phase 6 — weight tracking and adaptive TDEE

Verified end to end on 2026-08-23 against a 28-day fixture.

- `lib/weight.ts` — weigh-in reads plus the smoothed series. Raw entries
  exist so the user can see and correct what they typed; every decision
  reads the trend.
- `lib/expenditure.ts` — gathers the inputs for `tdee/adaptive.ts`,
  applies it, and persists to `tdee_estimates`. The BMR baseline uses the
  **trend** weight, not the last reading, so one heavy morning cannot
  move the estimate. Recomputed at most once a day, enforced by the
  table's `(user_id, computed_for)` unique constraint rather than by a
  flag in application code.
- `lib/checkin.ts` — `isAdjustmentDue` plus the `weekly_checkins` record.
- `targets.ts` — now switches to the adaptive estimate once it is
  publishable, and **carries the current target forward on every day
  inside the week**. See the invariant note below.
- `components/trend-chart.tsx` — dependency-free inline SVG. Two series
  over a date axis does not need a chart engine, and server-rendered SVG
  works without JavaScript. The raw readings are drawn faintly and the
  trend boldly, so the chart shows which one decisions use.
- Weight page: trend, rate, weigh-in form, expenditure card and history.
  Weigh-ins upsert on `(user_id, entry_date)` — re-weighing corrects the
  day rather than adding a second reading that would weight it twice.

Two invariant violations were found by verifying rather than assuming,
and both are fixed:

- **The daily target was computed from a raw scale reading.** The deficit
  and the protein floor are bodyweight-derived, which makes them
  decisions, and ARCHITECTURE §6 says decisions never read raw values.
  They now use the smoothed trend, exactly as the expenditure baseline
  already did.
- **Targets adjusted daily, not weekly.** `getOrCreateDailyTarget`
  recomputed from the current expenditure whenever a new day had no
  stored row, so the number drifted with every weigh-in — the precise
  reactivity that the smoothing and the weekly cadence exist to prevent.
  It now carries the previous target forward untouched until seven days
  have passed, which is what makes the schema's claim that targets change
  only at a check-in actually true.

### Phase 7 — 2-Month Cut mode

Built as six commits, each tested and verified live before the next.

- **§8.1–8.3, 8.5 — planning** (`tdee/phase-plan.ts`, `lib/phase.ts`).
  `planPhase` reproduces the spec's figures as consequences rather than
  constants: a 102.9–105.1 kg recommended range and the roadmap
  111.8 / 110.7 / … / 103 fall out of the 0.75–1.0%/week band. The
  stretch target is the *ask* and never the prescription — the 99 kg line
  implies ~1597 kcal and never becomes the calorie figure.
  `phaseCoversDate` treats `end_date` as exclusive, so paging back to an
  earlier diary day cannot pull a phase target onto a day it did not
  govern.
- **Target precedence.** Exactly one target is in force. An active phase
  owns it; the everyday target resumes when no phase covers the day. The
  UI names which is which ("2-Month Cut target" / "Daily target").
  - The weekly cadence gate sits **above** the phase branch, so a phase
    cannot recompute daily. Verified: a phase target dated six days
    earlier held at 2222 kcal instead of recomputing.
  - A change of régime is an event, not drift, so it applies at once —
    starting a phase does not wait a week to matter, and an ended phase
    stops governing immediately. The diary states why the number moved
    rather than changing it silently. **This was true of the policy
    function and false of the app until 2026-09-06**, when driving the
    deployed site showed a phase started today not reaching today's
    diary; see TEST RESULTS. It now holds end to end, on the day the
    phase starts and the day it ends, and is verified on production.
- **§8.4, 8.6 — dashboard and start flow** (`lib/phase-dashboard.ts`,
  `/phase`). Keeps 8.1's four concepts visibly separate — recommended
  range, projection, stretch, final goal. The projection sentence states
  the gap factually and never characterises the user; when the trend is
  flat or rising it says so instead of projecting.
- **§8.7 — progress graph** (`components/phase-chart.tsx`,
  `tdee/phase-series.ts`). Four series plus a final-goal marker, inline
  SVG, no charting dependency. The visual hierarchy carries the meaning:
  trend heaviest, recommended lighter, stretch dashed, weigh-ins faint.
  Neither actual nor trend is drawn into the future — a projection in the
  same ink as a measurement is a lie about what is known. The goal marker
  is dropped when including it would stretch the axis far enough to
  squash the real data into a sliver.
- **§8.8 — adaptive calories inside a phase.** Each weekly adjustment
  re-runs the guardrail against today's trend weight and expenditure.
- **§8.9 — early-phase damping.** The rule existed in `adaptive.ts` from
  Phase 3 but was inert: `expenditure.ts` never passed `phaseDayIndex`.
  Now wired — day 1 of a phase moves the estimate to 3211 kcal where the
  undamped path gave 3109. `refreshMilestoneActuals` was dormant in the
  same way and is now called when a weigh-in is recorded.
- **§8.10 — checkpoints and reports** (`tdee/checkpoints.ts`). Days 1, 7,
  14, 28, 42, 56, with a report at the latest reached and a Phase 2
  proposal once a phase ends. The proposal takes an adaptive timeframe
  rather than another automatic eight weeks, and is offered only after a
  phase finishes — proposing it midway would invite abandoning a phase
  before its data means anything.

Two deliberate departures worth knowing about:

- The spec asks for an **AI-written** explanation in the halfway and
  final reports. The text is deterministic instead, because
  ARCHITECTURE invariant 3 requires the app to work with the AI off — a
  report that only exists when Gemini answers is not a report. Phase 9
  may enrich it; it may not become a precondition for having one.
- **Reports average intake over logged days; the expenditure model
  averages over elapsed days.** They answer different questions and now
  sit side by side with a note on why. Caught in verification: a report
  was telling someone who logged 20 days of a 56-day phase that they had
  averaged 715 kcal a day.

### Custom user foods (Phase 11 addition)

- `foods.archived_at` (migration 0008) and `lib/food/custom.ts`, the
  owner-scoped writer of `foods` that `cacheFood` deliberately is not.
- Create, edit, remove and log, from two places: the food library on
  `/recipes` and an "Add your own food" path in the diary that jumps
  straight to the portion fields, because someone adds a food while
  holding the packet.
- Figures are entered as the packet prints them, per 100 g or per serving,
  and converted server-side in `custom-input.ts`.
- Removing a food that history references archives it; one nothing
  references is deleted. The row says which before the tap.
- Verified on the deployment, including that two edits left an existing
  diary entry untouched. See TEST RESULTS.

### Phase 8 — recipes, saved meals, favourites, barcode

Verified end to end on 2026-09-05 against the real database with a real
session, driving the library functions themselves so RLS applied exactly
as it does in the app.

- **Barcode** (`lib/barcode.ts`, `/api/foods/barcode`). Server path
  verified in Phase 5's session; the camera UI stays unverified until
  Phase 11, for the reason under KNOWN ISSUES.
- **Recipes** (`lib/recipes.ts`, `/recipes`). A composed dish that logs
  as **one** diary entry carrying `food_logs.recipe_id`, with nutrition
  summed from the ingredients' stored nutrient rows and divided by the
  serving count.
- **Saved meals** (`lib/saved-meals.ts`). A set of foods that logs as
  **several** entries, one per item. The `food_logs` XOR constraint
  between `food_id` and `recipe_id` makes the distinction structural
  rather than a naming convention.
- Both are built from entries already in the diary rather than from a
  fresh search, so every component is already a cached food with a
  nutrient row and nothing is re-resolved against a provider at log time.
- A recipe can be filled **after** it is created, not only at creation.
  Without that an empty recipe was a dead end: it said it could not be
  logged and offered no way to fix that.
- **Favourites** (`lib/favorites.ts`). A pointer to a cached food, not a
  copy, so favouriting something already logged costs nothing. Starred
  from a diary entry; a recipe-backed entry has no single food behind it
  and shows no star rather than a dead one. Favourites log straight to
  the diary in grams, against the kcal-per-100 g figure the row shows.
- **`lib/food-log.ts` — the single-food logging convergence point.**
  Manual search, favourites and (later) the AI parser all write their
  entry through `logCachedFood`, which re-reads `food_nutrients` from the
  database and computes the macros there. Previously this lived inline in
  the diary's server action, so each new caller was a fresh opportunity
  to trust a number from the client. Recipes and saved meals deliberately
  do not pass through it — they compose entries rather than log one food.

### Phase 9 — the AI layer

Verified on 2026-09-05 end to end against the production build with a
real session — twice, once with `GEMINI_API_KEY` present and once with
it unset.

- **`lib/llm/types.ts` — the port.** Both AI rules are types rather than
  discipline. `FoodIntent` is `{query, amount, unit}`, so a nutrition
  figure has nowhere to go; `FoodText` is branded and unforgeable outside
  `food-text.ts`; `AnonymousFigures` has only `number` fields, so a name
  or an id is not assignable to it.
- **`lib/llm/food-text.ts` — the data-minimization gate.** The only
  producer of `FoodText`. Refuses emails, URLs, UUIDs, JWTs and runs of
  nine or more digits, and refuses rather than strips — silently deleting
  part of what someone typed and sending the rest tells them nothing and
  hands the model a sentence with a hole in it. `trustedFoodText` is the
  separate, deliberately awkward door for text the app composed itself,
  such as a food's own name from a provider.
- **`lib/llm/gemini.ts` — the single call site.** Every request to Google
  leaves from one function, which assembles the body itself; there is no
  parameter through which extra context could be passed. The response
  schema has no nutrition fields, and the parser reads only the three
  keys — a response carrying `kcal` has it dropped rather than rejected.
  Failure text carries a status and nothing else, because the request URL
  contains the API key.
- **`lib/llm/unavailable.ts`** — "off" is a typed outcome, not an error.
  `disabled` (the user's switch) stays distinct from `unconfigured` (no
  key) because only one is fixable in settings, and `rate-limited` from
  both because waiting fixes it.
- **`/api/ai/parse` + `lib/ai/resolve.ts`** — natural-language logging.
  The model's queries go through the same `searchFoods` fan-out the
  search box uses and the macros through the same `scaleNutrients` the
  diary uses. The route proposes and does not write; the user confirms
  through `logParsedFoods`, which caches and writes via `logCachedFood`
  exactly as the manual path does, differing only by `source: "ai"`.
- **`/api/ai/correct`** — "actually that was 250g". Also proposes only.
  `unclear` is a first-class answer and offers no button, because
  rewriting a diary entry from an ambiguous sentence is worse than
  declining. Its preview is computed from the same nutrient row the
  update reads.
- **`lib/food-log.ts` gained `updateEntryPortion`**, the counterpart to
  `logCachedFood`. The manual Edit control now goes through it too, so
  the two paths cannot produce different numbers for the same change —
  and unlike the ratio-scaling it replaced it can express a change of
  unit, which a spoken correction can ask for.
- **`/api/ai/chat` + `/assistant`** — the nutrition assistant.
  `lib/ai/figures.ts` is the whole of what the app tells Gemini about the
  person asking: targets, today's totals, estimated expenditure, current
  trend weight, weekly rate. Absent figures are omitted rather than sent
  as zero. No name, email, user id, birth date, height, goal weight, or
  weight *history* — one current trend figure answers "am I on track"; a
  series would be a body-weight history leaving the machine.
- **The thread is never replayed to the model.** Stored for the user's
  screen only. A real limitation — a follow-up must restate its context,
  and the UI says so — but replaying would send back everything
  previously typed, which is the accumulation the rule exists to prevent.

Two findings from the live API, both recorded under KNOWN ISSUES: the
free-tier daily quota, and the search ordering that the AI path exposed.

### Phase 10 — PWA, rate limiting, security hardening

Verified 2026-09-05 against the production build, twice: with
`GEMINI_API_KEY` present and with it unset.

**Installable (spec §7).** Both iOS routes are provided because they are
not the same route. `app/manifest.ts` covers iOS 17.4+; the
`apple-touch-icon` link and the Apple meta tags cover everything older.
Next emits only the standardised `mobile-web-app-capable`, so the legacy
`apple-mobile-web-app-capable` is added by hand — without it an older
iPhone installs the icon and opens it in a browser tab with the address
bar showing, which is not an installed app. Found by reading the served
HTML. `start_url` is `/dashboard`, since `/` redirects and an installed
app that opens on a redirect shows a blank frame first.

- Icons come from one SVG via `scripts/generate-icons.mjs`: 192, 512, a
  maskable 512 with its mark inside the middle 80%, and a 180 apple-touch
  icon flattened to opaque RGB and left unrounded, because iOS applies
  its own mask and composites transparency onto black.

**The service worker never caches a page.** Every page here is personal,
so a cached one would leave someone's figures on disk and later show
stale numbers as today's. Navigations are network-only with a fallback
to a static `/offline` page that shows no data and says why. Only hashed
`/_next/static` assets are cache-first; `/api/*` is untouched; non-GET
is ignored.

**Rate limiting protects the quota, not the route.** The three AI routes
held three separate 10/min buckets — 30 requests a minute against a
model whose free tier allows 15, with our limiter reporting everything
fine while Gemini refused. They now also share a `gemini:` bucket, and
search and barcode share a `food-providers:` one since both reach Open
Food Facts. `rateLimitAll` consumes every bucket on every request,
including refused ones, and publishes headers for whichever bucket is
closest to refusing.

- A rate-limited response is distinguishable from a failure: 429 with
  `Retry-After` and `RateLimit-*`, plus `reason: "too-many-requests"` for
  our limiter versus `rate-limited` for the provider's own quota.

**Response headers** on every route: CSP, nosniff, referrer policy,
frame denial, a permissions policy allowing only the camera the scanner
needs, and HSTS. `connect-src` is `'self'` alone — see DECISIONS.

### Spec §16 — strength training and visual identity (2026-11-16)

Owner's amendment of 2026-11-16 (spec §16). Verified as far as it can be
without a browser; what could not be is listed under TODO, not here.

**Visual identity.** Tokens in `globals.css`: one accent (cobalt) on cool
paper with ink text, `--success` / `--warning`, three macro colours, a
matching dark set. Buttons and inputs are 40 px and up. `PageHeader`,
`Stat` and `EmptyState` (`components/page-header.tsx`) are shared by every
screen. Restyled: dashboard, diary header and summary, weight, recipes &
foods, phase, assistant, settings, sign-in. The phone tab bar is Today ·
Diary · Training · Weight · More (was seven tabs); it pads for the home
indicator, and a dark strip sits under the status bar of the installed
app, whose text iOS keeps white. The interface language is unchanged
(English); the app has no translations to preserve.

**Training.**

- **Library**: 179 catalogue exercises (`scripts/exercise-catalogue.txt`,
  written for CalDef — no third-party dataset, no media), across 14 muscle
  groups, 8 equipment types and all 4 measures. Search ignores case and
  accents, matches name or alias (French aliases included), filters by
  muscle and equipment. Custom exercises: create, edit (never the
  measure), remove — retired instead when history points at them.
- **Workouts**: create, name, add several exercises, reorder, replace,
  remove; sets, rep range, optional weight, time for timed exercises,
  rest, notes; edit, duplicate, delete behind a confirmation.
- **Live session** (`/training/session`): previous performance per
  exercise, fields by measure, tick/untick (ticking an empty set adopts
  the suggestion), add/remove set, add/replace/remove exercise for this
  session only, notes, running time, rest timer with ±15 s, finish,
  discard behind a confirmation. Save state always visible.
- **History and progress**: list, detail with duration and notes, "do
  this session again", delete; per exercise: chart (two sessions
  minimum), records (heaviest set, estimated 1RM marked as an estimate,
  best session volume, most reps, longest, furthest) and every session.
- **Dashboard**: session in progress or the last one. No calorie figure
  is derived from training.

**Database**: migrations `20261116000001_training` and
`20261116000002_exercise_catalogue`, applied to development and to
production (19 migrations on production). Six tables, RLS with four
policies each, three `security invoker` functions.

### Spec §16, second pass — "Scoreboard" and the full training module (2026-11-17)

Owner's brief of 2026-11-17: the first redesign was not liked; redo it as
an art director, looking at the real app, and complete the training
module. This time every screen was opened in a browser (see TEST RESULTS).

**Audit, from what was seen** (screenshots in `docs/design/2026-11-17/`):
the diary's entry rows were broken — the food name had gone and the
calories overlapped a badge, a regression from the first pass; "Add food"
filled the screen before the first meal; Today was four identical cards;
each workout listed all its exercises and three actions, Delete among
them; in the session a prefilled figure and a suggestion were told apart
only by a shade of grey; Weight was twenty-one "Remove" buttons; desktop
was a phone column in an empty page.

**Direction.** Three were built on Today with the same data — Scoreboard
(ink slab, condensed figures, volt), Rings (light, round, centred) and
Logbook (no cards, hairlines, serif). Scoreboard was kept: the most
recognisable, the day's figure readable at a glance, and its slab also
heads the session screen, which ties food and training together. Logbook's
hairline lists were borrowed for dense content.

**System** (`globals.css`, `components/page-header.tsx`): paper / card /
slab / volt tokens with their rules, a dark set composed rather than
inverted, Barlow Condensed for figures and titles with Geist for text
(Geist had never actually been applied — `--font-sans` pointed at itself),
visible focus on every surface, reduced-motion honoured, 40 px controls.

**Shell**: four tabs — Today, Nutrition, Training, Progress — with an ink
top bar and a menu for the rest; an ink sidebar and two-column screens on
desktop; a session bar on every screen while a session runs.

**Screens redone**: Today (slab, one next action, training, weight trend);
Nutrition (slab with day navigation, meals as hairline lists, one "Add
food" button that opens the adding tool in place, entry rows as one line
with actions beneath); Progress (weight trend slab, weigh-in, chart with
the history folded away, sessions per week, progress by exercise,
expenditure); Training home, session, exercise, history and summary
(below). Recipes & foods, Cut phase, Assistant and Settings take the new
system through the shared components and were not recomposed.

**Training, added to the first pass:**

- **Catalogue: 980 exercises listed** — 179 written for CalDef, 801 from
  free-exercise-db (public domain, data only, no media); 73 duplicates by
  name left out or retired. Push/pull and compound/isolation on 941 of them. Lists
  show forty at a time.
- **Training home**: the week on the slab (done / planned / today),
  planned workouts with start, move and cancel, workouts grouped by
  programme with Start on the row and the rest in a menu, Free session,
  Create workout, recent history, the library.
- **Programmes** and **planning for a date** (move, cancel), from the
  workout's menu.
- **Session**: slab with clock, sets done and save state; per exercise a
  Set / Previous / figures / Done table where a planned row is grey with an
  empty ring and a done row is tinted with a filled disc; tapping Previous
  copies last time's figures in as a plan; load conventions said in words;
  rest timer with pause, ±15 s and skip; notes and rest folded away;
  storage scoped to the account and cleared on sign-out.
- **Exercise page**: cue, what a set records, source, add to the session
  in progress or to a workout, **find an alternative** by stated rules,
  progress, records, sessions.
- **History**: month calendar and list; **summary** on finish with the
  records the session set; **correct a set** of a finished session.

**Database**: migrations `20261117000001_training_planning`,
`…02_exercise_catalogue_fedb`, `…03_exercise_movement`; 29 tables.

## TODO

**Still not built** (spec §16): supersets; exercise illustrations (no
licensed media exists); a recurrence engine for plans; a per-meal "add
here" shortcut (the adding tool's own file carries the uncommitted
restaurant work and was deliberately not edited — it is wrapped, not
changed); drag-and-drop reordering (the up/down buttons are the accessible
control and the only one). Recipes & foods, Cut phase, Assistant and
Settings were restyled by the system but not recomposed. There is still no
theme switch, so the dark set is unseen. The interface is English only;
there are no translations and no RTL layout to check — Arabic is handled
as food text, not as an interface language.

**Spec §16 — what is still unverified on a real phone.** The interactive screens have
**not been seen in a browser**: no automated browser is installed here and
installing one on the fly was refused. So the redesign's actual appearance
on a phone and a desktop, the live session's typing, ticking and timer,
the exercise picker sheet, the "More" sheet and contrast in practice are
all unchecked by eye. The owner's first use is that check. On the iPhone
specifically:

1. Install: Safari → Share → Add to Home Screen; opens frameless; the
   clock and battery are readable on the ink top bar; the tab bar clears
   the home indicator.
2. Tabs: Today, Nutrition, Training, Progress. The menu (top right) opens
   Recipes & foods, Cut phase, Assistant, Settings.
3. Nutrition: tap a food row — its actions open beneath; "Add food" opens
   the tool in place; search, scan and "Describe a meal" work as before.
4. Create "Push A": search "bench" and "developpe couche", tick several,
   "Add N exercises"; set sets, reps and rest; save.
5. Start. With the numeric keyboard open the field being typed stays
   visible and the page does not zoom; a comma works as a decimal.
6. Tick a set: the row tints and the disc fills. Untick it. Tap a
   "Previous" figure: it is copied in, still not done.
7. Rest timer: pause, +15, −15, skip. Lock the phone 30 s; unlock — the
   time left is right. (No sound or notification while locked: expected.)
8. Airplane mode, change a set: "Not saved yet — kept on this phone."
   Close and reopen in airplane mode: the value is still there. Network
   back: "Everything saved" on its own.
9. Leave the session for another tab: the session bar follows, with its
   clock; tap it to return. Replace an exercise from its menu.
10. Finish: the summary shows duration, sets and any record. Correct a set
    from the pencil. Start "Push A" again: "Previous" shows last time.
11. Exercise page: "Find an alternative", filter by equipment.
12. Safari console (Mac → Develop): no CSP violation on
    `/training/session`.

Not built, on purpose (spec §16.4): a programme/calendar planner; exercise
illustrations; supersets; editing a completed session's sets.

The dark token set exists and is kept in step, but nothing switches the
app to it — there was no theme switch before this work either.

Phase 12, in the order spec §15 sets:

- **12A — Custom Food Studio: DONE, live on production since 2026-10-07.**
- **12B — My Foods: DONE, live on production since 2026-10-07.**
- **12C — Personal ranking: DONE, live on production since 2026-10-07.**
  The spec's "personal recipe" signal is not a search signal yet, because
  recipes do not come back from food search. It belongs to §13's
  personal/family recipe resolution ("Mom's Maqlouba"), and will be weighed
  there.
- **12E — Log again / repeat: DONE, live on production since 2026-10-07.**
  Reusing a saved meal was already possible (Recipes, and My Foods since
  12B). Saved meals whose amounts can change at log time are 12F.
- **12D — Typical portions: DONE, live on production since 2026-10-07.**
- **12F — Flexible meal templates: DONE, live on production since 2026-10-07.**
- **12G — Quick Add: DONE, live on production since 2026-10-07.**
- **12H — Confidence foundation: DONE, live on production since 2026-10-07.**
  The levels are shown, not yet used: feeding them into the expenditure
  estimate is §14.1, which the spec places after 12 and 13.

**Phase 12 is complete.** Every step was verified on development against
the production build. Production was checked by its SQL suites, its
deployments and its runtime errors, but never signed in, because that
would mean writing a fixture account into production's `auth.users`.
The owner's next use of the diary is that check.

Phase 13, in the order spec §15 sets:
- **Multilingual normalisation, alias resolution, cultural dictionary
  (13A–13C, with the variant question of 13D/13E): DONE, live 2026-10-07.**
- **Personal recipes in search (13G): DONE, live 2026-10-08.** Logged in
  servings only. Logging a recipe in grams needs its *cooked* weight,
  because its ingredient weights are raw and a cooked plate weighs
  something else. That comes with 13H.
- **Family Foods and cooked weight (13H): DONE, live on production since 2026-10-08.**
- **Personal vocabulary (13I): DONE, live on production since 2026-10-08.**
- French and Canadian datasets (13J/13K): DONE, live 2026-10-08.
- **Restaurants and their modifiers (13L/13M): DONE, live on production since
  2026-11-17** (`e31090a`, deployment `dpl_DPX7ZTr9…` READY; see "Phase
  13L/13M — official restaurant data" under TEST RESULTS).
- Then connecting confidence to resolution (13N).
- Not yet: the AI parser preserving `original_text` (§13.1). The manual
  search path is where recognition runs today. The parser already resolves
  its queries through `searchFoods`, so recognition applies to them too.

Phase 11: everything that can be checked without a phone is done — the
migrations are applied to CalDef-prod, production permissions and RLS are
verified, the Vercel production variables are configured, the app is deployed
at `caldef-woad.vercel.app`, and authentication, food search, diary writes,
AI parsing and correction, the assistant, weight tracking, saved meals and the
cut phase were all exercised end to end against that deployment with a real
signed-in account (2026-09-06, see TEST RESULTS).

What is left, and **Phase 11 stays open until it is done**:

- The physical iPhone visit: the PWA install tap, the barcode camera —
  now with a decoder that WebKit can actually run — and a look at the
  Safari console for CSP violations. None of it can be checked from here,
  and desktop Chrome takes a different decoder path, so it is not
  evidence.

## KNOWN ISSUES

- **Development had drifted from the migration files. Fixed 2026-10-07.**
  `20260905000001_explicit_api_permissions` had never been applied to
  `CalDef`. The 2026-09-05 note says it was tried there in a rolled-back
  transaction on purpose. So development still let the API roles `TRUNCATE`
  while production did not, and the RLS audit failed on development. It is
  privilege-only and already live on production, so it was applied to
  development and recorded under its file version. `refresh_stale_cache`
  was in effect on development but missing from its history, so it was
  recorded there too. Development's history still uses the MCP-era
  timestamps for 0001–0006, 0008, 0009 and 0011. That is harmless and was
  left alone. New migrations go to development with
  `.vercel/caldef-ops/dev-migrate.mjs`, which records each file under its
  own version, so the two histories no longer drift apart.
- **The RLS audit had a clock in it. Fixed 2026-10-07.** Migration 0010
  lets any signed-in user refresh a *shared* cache row once it is more than
  30 days old. The audit's "a foreign update touches nothing" loop was
  written before that, so it passed until the cache was a month old and then
  failed on every run, on production too. It now leaves out exactly those
  stale shared rows, which the design allows. The fixture's shared row is
  fresh, so the test still checks that a shared row is refused inside the
  window.
- **One component test timed out under full-suite load.**
  `food-proposal-review.test.tsx` waited 1 s, and the parallel run uses about
  450 s of jsdom time, so it failed about one run in three. It now waits up
  to 5 s. It passed every time when run on its own.
- **Development pauses when idle.** It was `INACTIVE` on 2026-10-07 after a
  month without use. This is expected on Free (see CLAUDE.md), and
  restoring it is free. Production was up.

- ~~**Editing a custom food is three statements, not one transaction.**~~
  **RESOLVED 2026-09-07.** The whole write moved into
  `save_custom_food` (migration 0009), a `security invoker` function —
  so RLS still decides what it may touch, and a function body is one
  transaction. `supabase/tests/custom_food_atomicity.sql` fails the
  middle statement on purpose and asserts the earlier one rolled back.
- ~~**A retired custom food cannot be brought back from the UI.**~~
  **RESOLVED 2026-09-07.** The food library now has a "Show retired foods"
  section with a Restore beside each one. It is behind a toggle rather than
  in the list, because a retired food is deliberately out of the way and
  the reason to look is a specific one. Verified end to end: created a
  food, logged it, retired it, saw it leave the library and appear under
  the toggle with its retirement date, restored it, and watched it come
  back to both the library and search with its usage count intact.
- **Signup is OPEN on production since 2026-12-05** (owner's decision,
  PRODUCT_SPEC §17): `SIGNUP_ALLOWLIST=*` in Vercel production and
  `disable_signup=false` on `CalDef-prod`. Consequences now live: the rate
  limiter's "when this changes" condition below is met — the Gemini bucket
  is per instance and cannot bound the shared daily quota, so a heavy user
  can exhaust AI for everyone (a refusal, never a bill). No password
  recovery exists yet, which matters more with more users. To close again:
  unset the variable and redeploy, and set `disable_signup` back to true.
  Verified 2026-12-05 on production (`8cfbf80`, deployment
  `dpl_5Ybo3txY…` READY): `/signup` renders the form, `/login` links to
  it, and a probe signup (`caldef.open-signup.probe@example.com`) returned
  a session with a profile row; that one account was then deleted by exact
  address (users 4 → 5 → 4). The same day `CalDef-prod` was restored from
  the free-plan inactivity pause (restore requested via the Management API;
  ACTIVE_HEALTHY within a minute). Tests 1102/1102, typecheck, lint, build
  all pass.
  History of the closed state follows.
- ~~**Signup is closed, in two places, and both have to be undone to open
  it.**~~ As of 2026-09-07 `SIGNUP_ALLOWLIST` is unset in production, which
  means nobody, and `disable_signup` is `true` on the Supabase project,
  which closes `/auth/v1/signup` to the publishable key as well. To let an
  address in: add it to the Vercel variable **and redeploy** — Next inlines
  `process.env` at build time, so the variable must exist before the build
  — and turn `disable_signup` off. Sign-in is unaffected by either.
  `mailer_autoconfirm` remains `true`, so a permitted signup is usable
  immediately; that mattered when anyone could sign up and matters much
  less now that nobody can.
- **Production is no longer empty, and it is not test data.** As of
  2026-09-06 it holds 4 accounts, 8 food logs, 4 weigh-ins and 15 shared
  `foods` cache rows. Those accounts arrived between deployments and
  belong to the owner, not to any harness — **every future cleanup must
  target fixtures by their exact `caldef.<slug>.` identity and nothing
  else.** The two fixture accounts this project has created since the
  deploy were both removed that way, each verified by counting before and
  after. The shared cache rows carry `user_id is null` and no personal
  data; they refill on demand and are left alone.
- ~~**A deleted account keeps a working session until its JWT expires.**~~
  **RESOLVED 2026-09-07.** A verified token with no `profiles` row behind
  it is a deleted account — the trigger writes that row on signup and the
  cascade removes it — so the two signed-in surfaces, which load the
  profile anyway, now recognise it and send the session to
  `/auth/session-ended`. It is a route handler because a server component
  cannot write cookies, which is what an earlier attempt got wrong.
- **Leaked-password protection is unavailable on Free.** The prior "no
  cost" guidance was wrong. [Supabase password security](https://supabase.com/docs/guides/auth/password-security)
  specifies Pro and above. Leave disabled under the owner's zero-cost plan;
  an advisor warning for this is an accepted free-tier limitation.
- **There is now a real account in the database.**
  `orfalim260@gmail.com`, created 2026-08-23 14:49 UTC — the account
  owner signed up while Phase 7 was being built. It is *not* test data
  and must never be included in a teardown. Every automated cleanup from
  here on must target test accounts by their `caldef.<slug>.` email
  prefix rather than deleting broadly.
- **Browsing the diary forward used to persist a target for every future
  date visited.** Found because that real account had five
  `daily_targets` rows from a single weigh-in. Paging ahead froze a
  number computed from today's weight and expenditure onto a date weeks
  away, which then read back stale when it arrived. Fixed: only *today*
  is written; past and future dates are computed and shown, never
  stored. **Cleaned up 2026-09-05**: four of those five rows were deleted.
  The one that remains (`2026-08-23`) was created on the date it carries,
  so it is a real target for a real day, not a frozen future one — there
  is no stale row left in the table. Verified by querying `daily_targets`
  directly: the account now holds that row plus one for today, both
  written on the day they cover.
- **The barcode camera never received the stream — fixed 2026-09-07, and
  awaiting a phone to confirm.** The `<video>` is only rendered while
  scanning, and `start` assigned `srcObject` *before* setting that flag, so
  the ref was null, the `if (videoRef.current)` guard swallowed it, and the
  element then mounted with no stream: permission granted, camera light on,
  grey box, and a decode loop reading an empty element forever. Nothing
  threw, which is why nothing caught it — and the earlier "verification"
  only ever reached the paths where the camera was *refused*, so the
  success path had never once been exercised. The stream is now attached by
  a callback ref at the moment React mounts the element, `autoPlay` is set,
  a rejected `play()` is a state rather than a silence, and a live stream
  that sends no frame for six seconds says so instead of showing a grey
  rectangle. Four tests cover it and all four fail against the old
  ordering. **Still needs the phone**: this is the fix for why it could
  never have worked, not evidence that it now does.

- **The barcode camera UI is still unverified on a phone, and this is the
  one check that matters.** Two of the three things blocking it are now
  closed. HTTPS: satisfied on the deployed site, where the scanner no
  longer reports `insecure-context`. The decoder: `BarcodeDetector` is a
  Chrome and Edge feature, WebKit does not implement it, and on iOS every
  browser is WebKit — so the scanner as first built was dead on the only
  device it exists for. **Fixed 2026-09-06** by adding a ZXing fallback
  that is downloaded on the first scan when the native decoder is absent
  (`lib/barcode-fallback.ts`), which is what Safari will take.
  What remains cannot be checked from here and **cannot be checked from
  desktop Chrome either**: Chrome has the native decoder and would
  therefore exercise the path Safari never reaches. Someone has to open
  the deployed app on the iPhone, tap Scan, and point it at a packet.
  Until that happens, treat scanning as built and unverified.
  - Worth knowing before the attempt: the fallback decodes in JavaScript
    on the main thread, so it looks at five frames a second rather than
    sixty, and it needs the barcode reasonably square-on and lit. If it
    struggles, the number can be typed in — that path resolves through
    exactly the same lookup.
  - What *is* verified: the capability logic (15 unit tests), and the
    whole server path the scanner calls — a real barcode resolves through
    Open Food Facts, caches, and returns; an unknown one returns 404 with
    a body rather than an error.
  - The UI distinguishes four failure modes rather than showing one
    generic message, because three are fixable by the user and one is
    not: `insecure-context` (open over HTTPS — permissions cannot help),
    `unsupported` (no `BarcodeDetector`; Chrome and Edge have it, Safari
    and Firefox do not), `no-camera`, and `permission-denied`. Collapsing
    them would send someone to check permissions when the real problem is
    plain HTTP.
- **A dev test user is still in the development database** —
  `CalDef` (`tcgtimmyakysjdgxugfp`), **not production**. Checked directly
  on 2026-09-07: CalDef-prod holds four accounts, all real addresses
  created 2026-09-06, and **no `caldef.`-prefixed row at all**. It could
  not be there — the account predates the production project, which was
  created 2026-09-05 and started empty. The entry used to say only "in the
  database", which reads as production to anyone who did not already know.
  The account is `caldef.dev.tester@gmail.com`, created 2026-08-10, email
  confirmed. It has a `profiles` row but no `goals` or `weight_entries`, so
  it has never completed onboarding. Retained deliberately as a login
  fixture for development; delete it before any real use *of development*.
  It is the **only** test account left there:
  the Phase 8 account from 2026-08-23 and the three created by the
  2026-09-05 end-to-end run were deleted afterwards, along with the
  shared `foods` rows their fixtures wrote. The 2026-08-10 note claiming the
  database held "only the 4 seeded `meal_types` rows" was already stale
  when written — this user was created shortly afterwards.
- ~~**The onboarding form does not work without JavaScript.**~~
  **RESOLVED 2026-09-05** in the acceptance audit — it defaults to UTC,
  and settings now re-syncs the timezone from the browser so a wrong
  default can be corrected. Original note kept for the reasoning: `timezone` is
  a hidden input populated on the client from
  `Intl.DateTimeFormat().resolvedOptions()`, so a no-JS submission sends
  it empty and fails validation. Noticed while driving the form through
  its progressive-enhancement path during end-to-end testing. Harmless
  for a PWA whose whole point is a JS runtime, but it means the
  no-JS fallback React renders for free is not actually functional here.
  Fix by defaulting to UTC server-side when the field is empty.
- ~~**The one spec item that is not implemented: custom user foods.**~~
  **RESOLVED 2026-09-06.** `lib/food/custom.ts` is the owner-scoped writer
  the note called for, the form reads figures off a packet in whichever
  panel the manufacturer printed, and the foods appear in search beside
  USDA and Open Food Facts. Verified on the deployment — see TEST RESULTS.
  Every item in §10's acceptance list is now implemented and verified.
- **The PWA install tap and the barcode camera are still unverified.**
  Both need a physical iPhone, which this environment does not have.
  Everything either depends on is verified against the served bytes and
  the server path respectively — and both were re-checked against the
  live deployment on 2026-09-06 (manifest served as
  `application/manifest+json`, `display: standalone`, every icon a real
  PNG at its declared size, the worker served `no-store`, `/offline`
  reachable) — so what remains is the on-device gesture. Do both on the
  first real-device visit.
- **The CSP allows `'unsafe-inline'` for scripts.** Next's App Router
  inlines its bootstrap and the RSC payload in `<script>` tags, so
  removing the allowance needs a per-request nonce threaded through the
  proxy — the same function that refreshes the Supabase session, where
  the SDK is explicit that nothing may run between creating the client
  and reading the claims. Deferred deliberately rather than bolted on
  while adding headers. Everything else is `'self'`, and `connect-src` is
  `'self'` alone, so an injected script still cannot load a remote
  payload or send anything anywhere.
- ~~**The CSP has not been observed in a browser.**~~ **Largely closed
  2026-09-06.** The deployed site was driven through a real Chrome:
  login, dashboard, diary (search, manual log, AI parse, AI correction,
  barcode dialog), weight, phase, recipes, assistant and settings all
  rendered with **zero console errors**, which is where a CSP violation
  would surface. Not yet seen in Safari, which is the browser the owner's
  phone will use — recheck on the device visit.
- **The rate limiter is still per instance.** Unchanged from Phase 5 and
  restated here because Phase 10 is where it was reviewed: serverless
  instances share no memory, so on Vercel the effective limit is
  per-instance and resets on a cold start. Adequate against a runaway
  client loop, which is the actual risk for a single-user app; not a
  defence against a distributed attacker, and it should not be described
  as one.
- **The Gemini free tier is measured in requests, and the ceiling is
  low.** `gemini-3.8-flash` allows **20 requests per day** — the 429 body
  names `GenerateRequestsPerDayPerProjectPerModel-FreeTier` with
  quotaValue 20. That is a few meals and then nothing, and one run of the
  live suite spends six. The pinned model is therefore
  `gemini-3.5-flash-lite`, which took 16 requests in a single burst
  before refusing and refused on the **per-minute** quota (15/min) rather
  than a daily one. `GEMINI_MODEL` overrides the pin without a code
  change, because these allowances move. **Since 2026-09-07 the message
  distinguishes the two windows**: the 429 body names the quota that was
  spent, so a spent *day* says the allowance returns tomorrow and a busy
  *minute* says to try again shortly. Telling someone to wait a minute for
  the next fourteen hours was the failure worth fixing. Every one of these
  messages names what still works — search, log, build a recipe by hand —
  because a spent quota is a state, not a fault. `npm run test:live` paces
  its Gemini calls 7 s apart for the same reason.
- ~~**The assistant has no memory within a thread.**~~ **RESOLVED
  2026-09-07**, and by exactly the route the old note asked for: a way to
  carry the nutrition of a conversation without its personal content.
  `recentTurns` re-checks every stored message with `toFoodText` — the
  same gate a new question passes — and drops the ones that fail, so what
  crosses the boundary is still `FoodText` and nothing else. Six messages,
  so a thread cannot accumulate into a dossier.
- ~~**A one-word query can match a poor food.**~~ **RESOLVED 2026-09-07.**
  The owner's own diary turned out to be a better notion than "typical":
  `loggedFoodCounts` breaks the tie, so a food they have logged before
  outranks one they never have. It is a tie-break and not a term in the
  score — a familiar food must not beat an exact match on what was typed,
  and a test holds that line.
- ~~**A custom food cannot be created.**~~ **Already resolved on
  2026-09-06** by `lib/food/custom.ts`, and this entry was simply left
  behind — there were two notes for the same gap and only the other one
  was struck through. Recorded rather than deleted because a stale KNOWN
  ISSUE is worse than none: it sends the next reader to build something
  that exists.
- ~~**The food cache cannot refresh a provider food.**~~ **RESOLVED
  2026-09-07** by migration 0010, and narrowly. A shared row may be
  updated only once it is more than thirty days old; inside that window it
  is immutable to everyone. The blanket policy change the old note
  rejected is still rejected. What made the narrow version defensible is
  that any authenticated user could already *insert* a shared cache row
  with arbitrary nutrition, so this closes an asymmetry under a condition
  rather than opening a new door. A genuinely multi-tenant deployment
  would want the refresh to run as a trusted job, and the staleness window
  is what keeps that change small when it is wanted.
- **Both food providers are intermittently unreliable.** Resolved as far
  as this codebase can, on 2026-08-23; recorded because the flakiness is
  a permanent property of these APIs, not a one-off.
  - USDA answers 404 to a meaningful share of perfectly valid search
    requests — identical repeat calls were observed returning 200 and
    404 alternately, while rate-limit headers stayed healthy
    (3597/3600). It is a lying status from an unwell backend, so
    `usda.ts` treats 404 as retryable, which it would not normally be.
  - USDA answers **400** whenever `Survey (FNDDS)` is sent as a
    `dataType`; the parenthesised value does not survive the round trip.
    That dataset is dropped. Its values are modelled from Foundation and
    SR Legacy rather than measured, so nothing is lost.
  - Open Food Facts' search backend answers 503 under load while its v3
    product endpoint stays healthy. Both now retry.
  - After these fixes `npm run test:live` passes, though roughly one run
    in four still fails on an upstream blip. A failing live run is not by
    itself evidence of a defect here — check the reported status code.
- ~~**The food cache never expires.**~~ **Already resolved on 2026-09-07**
  by migration 0010 and `lib/food/staleness.ts` — this was a second entry
  for the same gap as "the food cache cannot refresh a provider food"
  above, and only that one was struck through at the time. Left visible
  rather than deleted, because a stale KNOWN ISSUE sends the next reader
  to build something that exists. That is twice this has happened now:
  **when resolving an issue, search this file for other entries describing
  the same thing.**

## DECISIONS

- **Ciqual and the Canadian Nutrient File — evaluated 2026-10-08; the owner
  decided "both, start with Ciqual" the same day.** See `docs/DATASET_EVALUATION.md`. Both are free
  and openly licensed: Ciqual 2025 under Etalab 2.0, CNF 2026 under the Open
  Government Licence – Canada, attribution required for both. They fit the
  zero-cost rule.
  - Ciqual covers 17 of the 18 §13J French foods, where USDA covers 2.
  - CNF covers the Canadian staples, but 80% of it (4,798 of 5,993 foods) is
    copied from USDA.
  - The recommendation: adopt Ciqual whole; adopt only CNF's 1,195
    non-USDA foods, with their real household measures; ship both as
    providers over compact bundled files, so there is no bulk database
    import and no running cost.
  - Neither helps Arabic coverage.
  - Both are now live: Ciqual since 2026-10-08, and the CNF's 1,195
    Canadian-original foods the same day.

- **The rate limiter stays in process, and that is a decision rather than
  a limitation.** Settled 2026-09-07, having been asked to move it to
  Postgres and having looked at what that would buy.
  - The premise the code used to state — that a shared limiter needs a
    paid add-on — was **wrong**. Supabase Postgres is already here at zero
    cost, a counter table with an atomic increment in a `security invoker`
    function would work, and `pg_cron` is available on Free to sweep old
    windows. Nothing about the zero-cost rule prevents this.
  - What made it not worth building is the threat model as it now stands.
    Signup is closed in two places, every limited route requires a session,
    and the accounts that exist are the owner's and three people they
    invited. The limiter is no longer standing between the internet and a
    quota; it is standing between a runaway `useEffect` and one, which
    per-instance counting already does.
  - **No quota it protects can produce a bill.** The Gemini key has no
    billing account attached and refuses when the free tier is spent; USDA
    and Open Food Facts refuse; Vercel Hobby throttles rather than charges.
    So the cost of the limit being loose is a provider refusal instead of
    ours — and since 2026-09-07 that refusal is a first-class state with an
    honest message naming what still works. The failure mode is a slightly
    worse sentence, not money.
  - The price would be a database write on the hot path of every food
    search and barcode frame, against the one resource with a real free
    ceiling, plus a migration, an RPC, a sweep and the tests for all three.
  - **When this changes**: if signup is ever reopened, if the app is put in
    front of people the owner does not know, or if a provider that *does*
    bill is added. The Gemini bucket is the one to move first, because its
    quota is per-day and shared across everyone, and a per-instance counter
    cannot bound a daily budget at all.

- **`connect-src` is `'self'` alone.** Settled 2026-09-05 while verifying
  the headers. `lib/supabase/client.ts` is imported by nothing — every
  read and write goes through a server component, a server action or a
  route handler — so the browser reaches no external origin, and the
  built client bundle contains neither the project URL nor the
  publishable key. Naming the Supabase origin would have permitted a
  request the app does not make.
  - The consequence is deliberate and signposted: the first component to
    import the browser client gets a CSP violation rather than a network
    call. `lib/supabase/client.ts` carries the note saying so, and what
    one line fixes it, at the place someone would trip over it.

- **Email confirmation on signup: DISABLED.** Settled 2026-08-22 by the
  account owner, enacted in the dashboard and **confirmed live on
  2026-08-23**: a signup now returns a session immediately and the user
  arrives already confirmed. This is a single-user personal app; the
  free built-in mailer is rate-limited to a handful of messages per
  hour, and confirmation added friction with no real benefit at this
  scale.
  - No code change was needed. `signUp` branches on whether a session
    comes back, so it works under either setting, and `/auth/confirm`
    stays in place for password-reset links later.

## BLOCKED / NEEDS ACCOUNT OWNER

- No account authentication blocker remains: Supabase and Vercel CLI
  logins work, and GitHub authentication is valid. Production verification
  and deployment are still in progress, not yet passed.
- Physical iPhone verification requires the owner/device after deployment.
  The §16 checklist (training, redesign) is under TODO.
- Leaked-password protection is a paid feature, not an outstanding request
  to enable a free toggle (see KNOWN ISSUES).

- **Email confirmation** — **RESOLVED 2026-08-23.** Toggle flipped; the
  full signed-in path is now verified (see TEST RESULTS).
- `GEMINI_API_KEY` — **RESOLVED 2026-08-22.** Present in `.env.local`
  and verified against the live API (HTTP 200, 50 models listed).
- `USDA_API_KEY` — **RESOLVED 2026-08-22.** Present in `.env.local` and
  verified against the live API (HTTP 200, search returns results).

## TEST RESULTS

### CalDef 2.0 phase 5 — Progress and secondary screens, 2026-12-06 (Claude Code)

On `caldef-2`, development database (fixture account), production build,
Chrome at 360, 390 and 1280 px, light and dark:

- Progress · Weight: 89.0 kg trend, "−0.23 kg per week over the last 28
  days", chart with the dotted projection to "+7 days" (the last date and
  "+7 days" overlapped at first; the last date now ends where the trend
  does, and is left out on a series too short to hold both); last weigh-in
  88.2 kg today; 7.0 kg to the 82.0 kg goal, from the trend.
- Progress · Strength: five lifts with estimated 1RM, best set and
  sparkline; frequency bars, this week purple.
- Progress · Cut phase: "No cut phase running" → Start a 2-Month Cut on
  /phase → Day 1 of 56, 56 days left, ends Sun 31 Jan, projected 87.1 kg
  labelled as an estimate.
- History opened from Progress · Strength → "‹ Back" returned to
  `/weight?view=strength`. Settings, Recipes, Cut phase, Assistant, History,
  Exercises: back link shown, no horizontal scroll at 360.
- **Process note:** writing the sparkline, an existing unused
  `components/sparkline.tsx` was overwritten without being read; it was
  restored from git before anything was committed, and is the one used.

`npm run test` 1147 passed (105 files); typecheck, lint and build pass.

### CalDef 2.0 phase 4 — Nutrition, 2026-12-06 (Claude Code)

On `caldef-2`, against the development database (fixture account, plus
`.vercel/caldef-ops/nutrition-fixture.mjs`: today's dinner emptied,
yesterday's breakfast and dinner with a Quick Add, a saved meal set for
dinner), in a production build (`next start`) and Chrome at 360, 390 and
1280 px, light and dark:

- A row opened → sheet "Breakfast · Sun 6 Dec", "Strong data", 180 g;
  Save disabled while unchanged; + + → 200 g, preview 215 kcal → "Save · 215
  kcal" → sheet closed, toast, row 215 kcal, balance 617 → 639.
- Dinner empty → "Usual: Chicken & rice bowl" and "Same as yesterday" →
  usual sheet; one food set to 0 ("Left out", "Add 2 foods · 93 kcal") →
  added: two rows, 93 kcal. **Defect found and fixed:** the sheet then
  slid onto "Same as yesterday" (the list changed under an index, and the
  sheet moved in the tree); it now keeps the suggestion itself, stays in
  one place, and closes as the answer arrives (regression test added).
- Offline → "Add this meal" → "No connection — this may not have been
  added…", "Try again"; online → Try again → three rows, not six.
- A past day with nothing logged → "Nothing logged on Tue 1 Dec… unknown,
  not zero"; meals still offer the usual. No horizontal scroll at 360.

`npm run test` 1143 passed (105 files); typecheck, lint and build pass.

### CalDef 2.0 phase 3 — live workout, Training home, library, 2026-12-05 (Claude Code)

On `caldef-2`, against the development database (fixture account), in a
production build (`next start`) and Chrome at 360, 390 and 1280 px, light
and dark:

- Start a workout → set 1 ready with the plan as the suggestion ("Complete
  set 1 · 100 kg × 5") → rest arc → Skip rest → set 2 ready.
- A real refusal: 3000 kg typed (the client then allowed 4500; the server
  caps 2000) → "Not saved" row, banner, no dock; "Edit and retry" → back
  to the set with its figures; "102,5" typed (comma) saved. The client
  limit now matches the server's, so this is flagged in the field.
- Offline (browser offline) → Complete → the set shows "Waiting to sync"
  (hatched amber) and the rest starts; back online → "All sets saved".
- A saved set opened and corrected in place; "Done correcting".
- Back → the capsule shows the set the workout is at (the shell re-reads
  its facts once on leaving the session; before the fix it showed the
  state from before the session was opened).
- (i) → the exercise page with "Back to set N" and "Already in this
  workout · open it".
- Menu → Finish workout → "9 sets are not done… left out" → finished →
  the history summary.
- Training home with and without a workout running; library default,
  "developpe couche" (alias shown), no result; no horizontal scroll at 360.

`npm run test` 1128 passed (103 files); typecheck, lint and build pass.


### Data-integrity fixes before CalDef 2.0, 2026-11-19 (Claude Code)

Two independent fixes the owner approved, each its own commit.

**1. Ligatures in food search** (`6077d21`, migration `20261119000001`,
applied to development and production before the code shipped). "œuf",
"oeuf", "OEUF" and "Œuf" now find the same foods: `fold()`, the cultural
key and dish recognition write ligatures out; the database cache, which
`ilike`-matched the raw name (so "cafe" also missed "Café"), now matches a
generated `search_folded` column (`unaccent` + `lower`). Correction to the V3
note: Ciqual writes "oeuf"/"boeuf" (145/90 names, no "œ"); the failing
direction was the iPhone's "œuf" against Ciqual, and "oeuf" against products
named "Œufs". Ranking rules unchanged; Arabic unchanged. Verified: eight
spellings return identical results through `/api/foods/search` on
development (temporary custom food removed); on production the column, the
index and the function exist and no row's folded value is null.

**2. Every food-add path written once, whole** (no migration). See
ARCHITECTURE invariant 27. Results:

- `npm run test`: **100 files, 1100 passed** · `typecheck` 0 · `lint` 0 ·
  `build` 0.
- SQL on development: `food_log_operations.sql` (new: batch all-or-nothing
  on a token clash, per-user tokens, figures kept), `plan_link.sql`,
  `quick_add.sql`, `rls_isolation.sql` — all pass, all rolled back.
- Browser replay (production build, development data, fixture account):
  each form driven once, its real server-action request captured and
  replayed twice concurrently plus once later, then once with a changed
  amount under the same key. Quick Add 1 row / +0 / refused · Log again
  1 / +0 / refused · Saved meal 2 / +0 / refused · Recipe 1 / +0 / refused ·
  Five Guys parts 2 / +0 / refused. No page errors. All test rows, the test
  saved meals and recipes removed from development afterwards.
- Not browser-driven: the AI review (reaching it needs a Gemini parse) and
  favourites; both go through the same `writeLogsOnce`, unit-tested.
- Behaviour change: AI review and "log again / copy a meal" are now
  all-or-nothing — one item that cannot be logged holds the others back and
  is named, instead of the rest being written.


### Phase 13L/13M — official restaurant data, 2026-11-17 (Claude Code)

Finished and committed separately from the redesign, at the owner's request.

- **Data.** Harvey's (4 items, reviewed by hand, identities unchanged), plus
  Subway Canada (155 items, official PDF "October 2026"), A&W Canada (209,
  official menu API, captured 2026-10-08) and Five Guys Canada (38 parts,
  official sheet "CA 12-2023"). Built by `scripts/build-restaurants.mjs` from
  `scripts/restaurant-sources/`; rebuilding gives byte-identical
  `restaurants.json` and `fiveguys-parts.json` (checked with `cmp`). Rows
  without a published weight or core figure are left out (Subway 2), and one
  physically impossible published row (Five Guys "Chocolate" mix-in) is left
  out rather than corrected.
- **Search.** An item is offered only when the query names the chain and every
  other word matches it ("subway chicken nuggets", "five guys cheeseburger"
  find nothing). The 70 KB catalogue stays on the server: the review screen
  and the source badge read the source from the stored marker
  (`lib/food/attribution.ts`); only the 4 KB Five Guys parts list ships to the
  browser (checked in `.next/static`).
- **Five Guys builder (§13M).** Five Guys publishes parts, not burgers, so a
  search for a Five Guys burger/order offers the parts with steppers; each
  part is logged as its own entry through `logCachedFood`, exact throughout.
  The server trusts only catalogue slugs and counts.
- **Fixed on the way:** a published label that carries its own count and
  weight printed both twice ("1 1 portion (14 g) · 14 g"); `portionText` now
  says "1 portion · 14 g" / "2 × portion · 130 g" (Harvey's "1 burger (281 g)"
  had the same latent defect).
- **Browser journey** (headless Chrome, production build, development data,
  fixture account): Nutrition → "+" on Dinner → Search "five guys burger" →
  builder shown, meal = Dinner → bun 1, patty 2, bacon 1 → preview 914 kcal
  (240 + 2×302 + 70) → "Log 3 parts" → "Logged 3 parts from Five Guys." →
  Dinner shows the three rows with the published figures; no page errors. The
  three test rows were then deleted by id (873–875) from development.
- `npm run test` 99 files / **1073 passed** · `typecheck` 0 · `lint` 0 ·
  `build` 0.
- **Deployed:** Vercel built `e31090a` to production (`dpl_DPX7ZTr9…`, READY);
  `/login` 200 and `/diary` redirects to sign-in afterwards. No migration.
- **Not checked:** an iPhone; production signed in. The
  builder logs without a retry token, like Quick Add, recipes and saved meals
  (known gap, invariant 27); its button disables while pending.


### Audit and fixes, 2026-11-17 (Claude Code)

**Audit.** Every route at 390 and 1280 px (22 routes, automated: no
horizontal overflow, no console error, every control labelled), then by
hand in a browser: building a workout, a whole session, the diary,
weigh-ins, imperial units. Twenty-two findings, plus one the owner
reported that the audit had missed.

**The one that was missed: the exercise picker.** Its sheet took the
height of the whole list rather than 92% of the screen — the sheet
component's own `data-[side=bottom]:h-auto` beat our height — so the
search field and the filters were above the top of the screen and could
not be reached. The earlier checks filled the search field by script and
filtered to two results, which fits; opened as a person opens it, with
the full list, it did not. Fixed, and re-checked with real keystrokes and
real clicks: the sheet is 776 px on an 844 px screen, the search field is
visible, typing "bench" letter by letter lists Barbell Bench Press first.
A scripted fill is not evidence that a field can be reached.

**Fixed, each re-checked on screen:** the diary's amount editor closes
after saving (twice running); "Log dinner" opens on Dinner; another day
reads "that day"; a future date is read as today and "next" is not a
link; one "Add food" heading; the food search field has its own row at
390 px; an exercise added mid-session shows its Previous sets; a
suggestion is pale, a typed figure ink, a done set tinted; Previous wraps
instead of being cut; a set ticked on a phone whose clock runs fast is
kept and dated now; a plan made after today's session is listed, one
made before it and carried out is not; one sidebar item lit; titles
"Recipes & foods", "Cut phase", the exercise's and the session's name;
"kg to goal"; pounds to one decimal; a visible focus outline on ink
buttons; 44 px tabs, a larger switch target, 44 px checkbox rows; forms
held to a readable width on desktop; a warning before leaving an unsaved
workout; history lists read four figures per set instead of whole
sessions, and an exercise page reads one muscle group instead of the
catalogue.

**Catalogue:** 16 duplicates retired (archived, not deleted); 980 listed
— 179 written for CalDef, 801 imported. Migrations
`20261118000001_retire_duplicate_exercises` and
`20261118000002_exercise_aliases`, on development and production (24).

**Checks:** 1041 unit tests in the working tree, 1029 on a clean checkout
of the commit; typecheck and lint clean; `training.sql` passes on both
databases; the journey passes 41 checks.

**Not covered by the audit:** the barcode scanner, the AI features
(Describe a meal, In words, the assistant), a running cut phase, recipes,
saved meals, custom foods, Quick Add, signup and login errors, the dark
set, a real iPhone, production signed in.

### Spec §16, second pass, 2026-11-17 (Claude Code)

**Seen in a browser.** Chromium (agent-browser) against the production
build on development, signed in as a fixture account filled with three
weeks of weigh-ins, a day of food, three workouts and four sessions; the
account's data was removed afterwards. Screens looked at: Today, Nutrition,
Training, session, exercise, history, summary, Progress, library, picker,
workout editor, Recipes & foods, Settings — at 390 px, with Today,
Nutrition and the session also at 360, 430 and 1280. Also seen: a long
workout name (wraps), the library of 996 (was 57 000 px tall on first
sight — now forty rows and "show more"), the empty training home, an
accent-free search ("developpe couche" finds Barbell Bench Press), two
sets ticked in a live session, and the session **offline**: the badge read
"Not saved yet — kept on this phone. Retry", and returned to "Everything
saved" by itself when the connection came back.

Not seen: the on-screen keyboard (a desktop browser has none), the dark
set, a real iPhone.

**Unit:** 1036 tests in the working tree, typecheck, lint and build clean.
New: alternatives, calendar and weekly frequency, records set by a
session, load conventions, rest pause, and the programme, planning and
correction actions.

**SQL:** `training.sql` and `rls_isolation.sql` (29 tables) pass on
development after a rolled-back dry run with both migrations; programmes
and plans are invisible to another user, a foreign id files and plans
nothing, a plan is planned once per day and moves alone, a programme
releases its workouts, a workout takes its plans with it.

**Journey (`training-e2e.mjs`, 38 checks, all pass):** as before, plus a
corrected set, a programme, a plan (planned once, hidden once done, listed
as Tomorrow when moved), alternatives on the exercise page, and training
frequency on Progress. It found one real inconsistency before it shipped:
Today still offered a workout that had already been done that day.

**Deployment:** migrations `20261117000001`–`03` applied to production (22
in all) after their commit; `training.sql` and `rls_isolation.sql` pass
there, rolled back. Commits `2ad63a0` (schema), `7d0eeaf` (application) and
`e74b883` (docs) all deployed READY — the application commit was
type-checked and tested on a clean checkout before it was pushed, so the
split-commit failure of the first pass did not recur. Checked from outside,
signed out: `/login` 200, `/training` and `/dashboard` redirect to sign-in,
the manifest serves the new theme colour. Production was not signed into.

### Spec §16 — training and visual identity, 2026-11-16 (Claude Code)

**Baseline before any change:** 915 unit tests, typecheck and lint clean
(with the uncommitted restaurant work in the tree).

**After:** **1007 unit tests** in the working tree (92 new), typecheck,
lint and `next build` clean. A clean checkout of the pushed commit —
without the restaurant work — passes **995**. New tests cover: the
catalogue's integrity and coverage; search (case, accents, aliases,
filters, ranking); volume, best set, records and progress, including that
nothing is invented from uncompleted sets; unit round-trips; timers after
a long gap with no ticks; the save queue (latest value wins, one in
flight, failure kept and retried, refusal not retried, restore after a
reload, flush); set drafts; and every server action's validation and
payload (30 tests).

One of those tests found a real defect before it shipped: weights stored
to two decimals of a kilogram turned 135 lb into 134.99 lb. They are
stored to three.

**SQL, development then production (rolled back):**
`supabase/tests/training.sql` — catalogue read-only to users; another
user's templates, sessions, sets and exercises invisible and untouchable;
a foreign id attaches nothing and starts nothing; start idempotent on its
token, one session in progress; finish keeps only completed sets and
refuses an empty session; a past session survives its template being
edited and deleted; an exercise with history cannot be deleted; anon
reaches nothing. `rls_isolation.sql` now audits **27 tables**. All seven
suites pass on development; `training.sql` and `rls_isolation.sql` pass
on production.

Writing that test also found a defect in the first draft of
`start_workout`: sets inserted in the same statement as their exercises
(a CTE) were refused by RLS, because a CTE's rows are invisible to the
rest of its statement. It is two statements now.

**Journey, development, real signed-in fixture account, production build
(`.vercel/caldef-ops/training-e2e.mjs`, 31 checks, all pass):** create
"Push A" with three exercises → `/training` shows it → a double start
opens one session → dashboard and `/training` show it in progress →
planned sets carry the target weight → four sets recorded → re-read from
the server, nothing lost → finish → `/training/session` redirects →
history shows `80 kg × 10`, `80 kg × 9`, `50 kg × 8`, `1:15` and not the
exercise that was not done → exercise page shows records, marks the
estimate, draws no chart from one session → editing the template leaves
the past session unchanged → a repeat reads last time's sets → discard
removes it → `/diary` and every other page still render → unknown session
is a 404. The fixture account was removed afterwards; development holds
0 sessions, 0 templates, 0 custom exercises and the 179 catalogue rows.

This drives the database through the same API and renders the real
pages, but **it does not click anything**: the client screens were not
exercised in a browser. See TODO.

**Deployment:** three pushes. `fd7b18a` (schema) deployed READY.
`51ae092` (training code) **failed to build on Vercel** — it imported
`formatLongDate`, which was committed one commit later; nothing was
published from it and production stayed on the previous deployment. The
mistake was in how the work was split into commits, not in the code.
`e238e4e` contains both and deployed **READY**, aliased to
`caldef-woad.vercel.app`. Checked from outside, signed out: `/login` 200,
`/training` and `/dashboard` redirect to `/login`, the manifest serves.
Production was not signed into (no fixture account is written to
production's `auth.users`), so its training pages are unseen there.

### Phase 13K — Canadian Nutrient File, 2026-10-08 (Claude Code)

- **`scripts/build-cnf.mjs`** reduces the official 2026 CSVs to
  `src/lib/food/data/cnf.json`. It keeps **only the 1,195 foods with no USDA
  NDB code**, all of which have energy and the three macros. The other
  4,798 are USDA data CalDef already searches, so keeping them would
  duplicate foods blindly. The result is 257 KB, committed. Each food brings
  up to five of Health Canada's household measures as servings, **in
  grams** ("1 pie (20 cm dia)" = 450 g; "250 ml" of poutine = 165 g, a real
  density). Inedible-refuse and bare-gram measures are skipped. The 109
  recipe compilations (source code 35) are kept but **not marked verified**.
- **`lib/food/reference-table.ts`** is the one bilingual in-memory search
  both national tables now use. Ciqual moved onto it unchanged in
  behaviour, so the two cannot drift. `cnf.ts` is the provider; English is
  preferred when both languages match equally.
- Confidence for `cnf` is **Strong**, or **Estimated** for an unverified
  recipe compilation. The badge reads "Health Canada", with the OGL credit
  line wherever a CNF result appears. No migration: 0017 already added
  `cnf`.
- A test found that **peameal bacon is not in the kept set**: CNF took it
  from USDA, so it is exactly the kind of row left out on purpose. The test
  was corrected; the data was not.

**Verified on development** with the production build in Chrome and a
fixture account removed afterwards. "tourtiere" led with "Tourtiere,
homemade — Tourtière maison · 272 kcal · 1 piece: 307 kcal · Health
Canada" and "Pie, tourtiere, commercial — Pâté, tourtière, commercial · 1
pie (20 cm dia): 1733 kcal". The OGL credit line showed. Logging **1 piece**
wrote `source = cnf`, 113 g, **307.36 kcal** (272 × 1.13), shown as
**Strong**. Neither table is in the browser bundle: 0 client files contain
either, and 4 server files each do.

**Throughout:** 903 unit tests (5 new, against the real table), with
typecheck, lint and build clean.

### Phase 13J — Ciqual, 2026-10-08 (Claude Code)

Owner's decision: "both, start with Ciqual".

- **`scripts/build-ciqual.mjs`** reduces the official 2025 XML (69 MB of
  values) to `src/lib/food/data/ciqual.json`: 3,323 foods, 432 KB,
  committed. It reads energy from constituent 328 (EU 1169/2011 kcal) and
  the seven figures CalDef stores, converting decimal commas. "traces" and
  "<x" are read as 0, "-" as missing. **161 foods without energy or a core
  macro are left out**, because logging them would put invented zeros in a
  diary. Re-run it for a new edition.
- **`lib/food/ciqual.ts`** is a provider behind the usual port that
  searches the table in memory: no key, no network, no running cost, and
  never down. Every word must appear in the French or the English name.
  Each result is named in the language the query matched, with the other
  language in `description`. Ranking reads both languages for the two
  national tables, so a cached French row still answers an English query.
  ANSES's generic "sans précision (aliment moyen)" food leads a bare query.
  `isVerified` is true, and confidence is **Strong**.
- **Migration 0017** (`20261008000003_ciqual_cnf_sources`) adds `ciqual` and
  `cnf` to the `food_source` enum. It is additive. A Ciqual food is cached
  as a shared row only when it is logged, like every provider food.
- On screen there is a "Ciqual" badge, the other-language name under the
  result ("Maple syrup — Sirop d'érable"), and **the credit line the
  licence requires** wherever a Ciqual result appears. It comes from
  `lib/food/attribution.ts`, which keeps the table out of the browser
  bundle. The build was checked: 0 client files contain the table and 4
  server files do.

**Verified on development** with the production build in Chrome and a
fixture account removed afterwards. "maple syrup" led with "Maple syrup —
Sirop d'érable · 269 kcal · Ciqual". "quiche lorraine" led with "Quiche
lorraine, préemballée · 269 kcal · Ciqual". The credit line showed.
Logging 150 g of the quiche wrote a `foods` row with `source = ciqual`,
`source_id = 25405`, verified, and an entry of **403.50 kcal**
(269 × 1.5), shown in the diary as **Strong**. For "croissant", USDA's
croissants rank ahead of Ciqual's: equal tier and both verified, so the
order falls to the fan-out, and the user's own picks will settle it.

**Throughout:** 898 unit tests (8 new, against the real bundled table), with
typecheck, lint and build clean.

**Production:** the owner applied migration 0017, so production now has 17
migrations. `rls_isolation`, `custom_food_atomicity`,
`personal_vocabulary`, `family_foods` and `quick_add` then passed against
production and rolled back. Only after that was the branch merged and
deployed.

### Phase 13I — Personal vocabulary, 2026-10-08 (Claude Code)

"warak", "my yogurt", "the usual": words that mean one particular food *to
this user*.

- **Migration 0016** (`20261008000002_personal_vocabulary`) adds
  `food_vocabulary`, one row per (user, phrase key, food or recipe), with
  the choice count and when it was last chosen. It has RLS with four
  owner-only policies and explicit grants (anon revoked, which the
  project's default privileges would otherwise have granted). It points at
  exactly one target and cascades with it. `record_food_choice` is a
  `security invoker` upsert that counts rather than overwrites.
  `rls_isolation.sql` now expects 21 tables and includes this one in both
  isolation loops.
- **Learning** happens only when a food or recipe picked **from search** is
  logged: `searchedFor` rides along with the log form and is recorded
  after the entry is written. A failure to record never costs the log.
  Picks from My foods, a scan or a new food answer no phrase and teach
  nothing. Phrases are keyed with the same spelling rules as search
  (`vocabulary-key.ts`), so "Warak", "waraq" and "200 g warak" are one
  phrase.
- **Using it:** an item chosen at least **twice** for a phrase (`PINNED_AT`)
  leads that search, ahead even of a restaurant reference. It is fetched by
  id, so "the usual" works although it names no food. It is marked
  **"Your usual for “warak”"** and closes the "which kind?" question. Once
  is not a habit: a single pick changes nothing.
- **Reversible, from where it shows:** **Not this** beside the badge forgets
  the mapping and repeats the search. The Recipes page's **Your words**
  lists everything learned ("picked 2 times · comes first"), each with
  Forget. Nothing here reaches a model (§13.2).
- `supabase/tests/personal_vocabulary.sql` (new): two picks count to 2, a
  mapping must have a target, user B can neither read nor delete A's
  vocabulary, B's own pick of the same word starts at 1 (a word is never
  redefined for anyone else), and anon cannot record. It passes on
  development, as does the 21-table `rls_isolation`.

**Verified on development** with the production build in Chrome against the
live providers, with a fixture account removed afterwards. Before any
learning, "warak" listed "Homemade style stuffed grape leaves" **5th**.
After it was picked and logged twice, it came **1st**, marked "Your usual
for “warak”". Your words read "“warak” → Homemade style stuffed grape
leaves · Picked 2 times · comes first". **Not this** removed the row and
the order returned.

**Throughout:** 890 unit tests (17 new), with typecheck, lint and build
clean.

**Production:** the owner applied migration 0016, so production now has 16
migrations. `personal_vocabulary`, `rls_isolation` (21 tables),
`family_foods` and `quick_add` then passed against production and rolled
back. Only after that was the branch merged and deployed.

### Phase 13H — Family Foods, and logging a recipe in grams, 2026-10-08 (Claude Code)

- **Migration 0015** (`20261008000001_family_foods_cooked_weight`) is
  additive. It adds `recipes.is_family` and `foods.is_family` (default
  false; a check keeps it off shared provider rows) and
  `recipes.cooked_weight_g` (optional, positive). There is **no
  family-food table**, as §13H instructs: a family dish is a recipe or a
  custom food carrying a mark.
- **Cooked weight** is the honest route to "450 g maqlouba". A recipe knows
  its *raw* ingredient weights, and a cooked plate is not a raw plate.
  `lib/nutrition/recipe-portion.ts` (pure) logs grams as a fraction of the
  weighed pot and **refuses grams for an unweighed recipe**, telling the
  user to weigh it once. A serving of a weighed dish now records its real
  cooked weight. `logRecipe` takes servings or `{amount, unit}`. A repeat
  of a recipe entry logged in grams repeats in grams.
- **Screens.**
  - Each recipe on the Recipes screen has a "Family food" checkbox and a
    "Finished dish weighed (g)" field.
  - Each custom food in the library has a Family toggle.
  - `LogRecipeForm` offers servings or grams once the dish was weighed,
    with "One serving is about 400 g of the finished dish". It is used on
    the Recipes screen, in My Foods and in search's Your recipes.
  - My Foods gains a **Family** view of marked recipes and foods.
  - Search's Your recipes badges a family recipe "Family" and nudges it
    ahead of an equal match, never past the variant that was asked for.
- `supabase/tests/family_foods.sql` (new) checks that a provider row
  cannot be a family food, that a cooked weight of 0 is refused, and that
  another user can neither read nor mark the recipe. It passes on
  development, as do `rls_isolation` and `quick_add`.

**Verified on development** with the production build in Chrome and a
fixture account removed afterwards, its recipe with it. "Mom's Chicken
Maqlouba" (600 g raw chicken + 500 g raw rice, 6 servings) was marked
Family and weighed at 2400 g. "ma2loubeh" showed it under Your recipes
badged **Family**, with "One serving is about 400 g of the finished dish".
**450 g** was logged as a recipe entry of 450 g at **457.01 kcal**
(406.23 × 450/400). My Foods → Family listed it as "Recipe · 406 kcal a
serving", and the diary line read "450 g".

**Throughout:** 881 unit tests (10 new), with typecheck, lint and build
clean.

**Production:** the owner applied migration 0015, so production now has 15
migrations. `family_foods`, `rls_isolation`, `quick_add` and
`custom_food_atomicity` then passed against production and rolled back.
Only after that was the branch merged and deployed.

### Phase 13G — Your recipes in search, 2026-10-08 (Claude Code)

Search now checks the user's own recipes. `lib/recipe-match.ts` (pure)
matches a recipe whose name holds every typed word, or names the same dish
the query named, in any spelling. It ranks the asked-for variant first and
a different variant last, and returns at most 5. In `registry.ts`, recipe
*names* are read lightly (`listRecipeNames`) and matched on the server,
then only the matches are read in full for their per-serving figures,
computed from the ingredients' nutrient rows as logging does. Empty recipes
are not offered. The recipe book never leaves the server (§13.2), and a
failure to read it leaves the search intact. A recipe hit counts as a
strong match and closes the "which kind?" question, because the user's
recipe is which kind.

On screen, a **Your recipes** block sits above the database results, with
"406 kcal · 28 g protein a serving · makes 6". A single hit opens its log
form straight away. Logging goes through the Recipes screen's own
`LogRecipeForm`, in servings. Grams are deliberately not offered: the
recipe's weight is raw-ingredient weight, and using it for a cooked plate
would invent a number.

**Verified on development** with the production build in Chrome and a
fixture account removed afterwards, its recipe with it. 600 g raw chicken
(644 kcal) and 500 g raw rice (1793 kcal) were logged and made into "Mom's
Chicken Maqlouba", 6 servings. Searching **"ma2loubeh"** showed it under
Your recipes at **406 kcal a serving**, with no variant question. Logging
1.5 servings wrote a recipe entry of **609.35 kcal**.

**Throughout:** 871 unit tests (8 new), with typecheck, lint and build
clean. No migration.

### Phase 13A–13C — Recognising dishes in any spelling, 2026-10-07 (Claude Code)

All local and deterministic: no model call, nothing leaves the server.
Three pure modules under `lib/food/cultural/`:

- **`normalize.ts`** — keys for comparing words.
  - Arabic: diacritics and tatweel removed, أ/إ/آ→ا, ة→ه, ى→ي, the article
    "ال" dropped, and a leading conjunction or preposition tried both ways.
  - Latin, collapsed by sound: Arabizi digits (2→k, 3 dropped, 7→h, 5→kh),
    French/English spellings (ou→u, dj→j, ch→sh), three vowel classes,
    doubled letters collapsed, a final -eh/-ah losing its h. So `maqlouba`,
    `maqluba`, `makloubeh`, `maqlooba` and `ma2loubeh` give one key, while
    `laban` and `labneh` stay apart.
  - `fold` (shared by ranking and match detection) used to strip Arabic
    letters as punctuation. It now keeps them, normalised.
- **`dictionary.ts`** — 26 dishes covering the §13C list. Each has a
  canonical name, Arabic name, aliases, family, region, a one-line "about",
  the phrase the databases file it under, and **variants only where they
  change nutrition** (maqluba: chicken / meat / eggplant / cauliflower /
  vegetables; warak enab: meat / rice only, with yalanji and yabrak naming
  a variant outright). **It holds no nutrition**, and a test fails if a
  calorie or macro word appears in it.
- **`recognise.ts`** — finds dishes in text, longest alias first. Exact
  matches anywhere beat fuzzy ones. Fuzzy matching allows one slip, and
  only between two words of six or more letters. Aliases of three letters
  or fewer must be typed as written ("full fat" is not ful). A variant is
  read from words within three of the dish, in any language ("djej",
  "viande", "دجاج"). When variants differ and none was named, it reports
  the question as open rather than choosing.

**In search** (`registry.ts`), a recognised dish is searched under its
database phrase ("7ummus" → "hummus"; "ma2loubeh djej" → "chicken
maqluba"). The cache is also searched with what was typed. The user's own
foods whose names name the dish are found by recognition, server-side
(`ownFoodsNamingDish`), so "Mom's Maqlouba" answers "ma2loubeh". Ranking
treats a food naming the same dish as covering the whole query. The API
returns `recognised` (names only) and a `strongMatch` verdict, which the
screen now trusts over its own spelling comparison. The screen shows the
dish, its Arabic name and one line about it. When the variant is open and
the user has no food of their own for the dish, it asks **"Which kind?"**
as buttons, and the "How do you want to add it?" choices wait for that
answer (one question at a time, §15.2). The recipe drafter starts from the
variant phrase.

**Found during the live run and fixed:** the alias "grape leaves" made
*raw* grape leaves count as the dish, ranking "Grape leaves, canned" above
real stuffed grape leaves with meat. It was removed, and a test pins it.

**Verified on development** with the production build in Chrome, against
the live providers, with a fixture account and its custom food removed
afterwards:
- "7ummus" returned USDA's hummus and showed حمص.
- "warak 3enab" showed the dish, ورق عنب and "Which kind?". Choosing "With
  meat and rice" searched "stuffed grape leaves with meat" and put the
  meat-stuffed product first.
- "ma2loubeh" put the fixture's "Mom's Maqlouba" first, with no question
  asked.

**§15.1 regression coverage now in place:** Language (all spellings,
including مقلوبة, reach maqluba), Mixed language ("À midi 8 warak enab
viande" → meat-stuffed grape leaves), Ambiguity (plain "warak enab" leaves
the variant open). Restaurant, Personal recipe, Confidence and AI privacy
come with their own steps.

**Throughout:** 863 unit tests (35 new), with typecheck, lint and build
clean. No migration.

### One question when search finds nothing, 2026-10-07 (Claude Code)

The owner's verdict on the previous version, with a screenshot: "not easy
to understand". It was four ways forward at once: a paragraph naming every
option, a bare "Describe it instead" button, a "Describe this dish" recipe
card that could sit open, and the two links underneath. Two of them both
started with "Describe".

It is now a single question, **No match for "Maqlouba" — How do you want
to add it?**, with four answers. Each has a one-line hint
(`components/no-match-choices.tsx`):
- Describe what you ate: the assistant matches it to real foods. Opens the
  Describe a meal tab with the text filled in.
- Build it from ingredients: for home cooking. Opens the recipe drafter,
  now titled the same way; Cancel returns to the choices.
- Add it from the packet: the custom food form.
- Just the calories: Quick Add.

The first two appear only with the assistant on. Nothing opens by itself.
The "Add your own food / Quick add" links are hidden while the choices are
shown, since they would repeat two of them. When results came back but
none fit, the heading says so and the results stay listed below.

**Verified on development** with the production build in Chrome, at
desktop and at 390 px width, with a fixture account that was removed
afterwards. "Maqlouba" showed the question and its four answers. "Build it
from ingredients" opened the drafter with "Maqlouba" filled in, and Cancel
returned to the choices.

**Throughout:** 830 unit tests, with typecheck, lint and build clean.

### "Describe it instead" after a fruitless search, 2026-10-07 (Claude Code)

The owner asked why describing a meal to the AI no longer appeared when a
search found nothing. On 2026-09-07 (`e0b0ebe`) it had been moved from
that spot into its own tab. What stayed was only "Describe this dish"
(recipe drafting), and that was hidden for any one-word search, because
`hasStrongMatch` treats a single word as always matched. So "maqlouba"
with zero results offered nothing from the assistant at all.

Now:
- Zero results always counts as fruitless, whatever the query's length.
- With the assistant on, the fruitless-search box offers **Describe it
  instead**. It switches Add Food to the Describe a meal tab (the tabs are
  now controlled) with what was typed already in the box (new
  `DescribeMeal initialText`), alongside the existing "Describe this dish".
- With the assistant off, nothing from it is offered, as before.

**Verified on development** with the production build in Chrome and a
fixture account that was removed afterwards. "ma2loubeh djej" returned
nothing. The box read "Nothing found. Describe it in your own words…", and
"Describe it instead" opened the Describe a meal tab holding
"ma2loubeh djej". Nothing was sent to Gemini.

**Throughout:** 828 unit tests (2 new), with typecheck, lint and build
clean. No migration.

### Phase 12H — Confidence foundation, 2026-10-07 (Claude Code)

`lib/nutrition/confidence.ts` (pure) puts each diary entry into one of the
spec's four levels (§11.3). It changes no number.

| Level | Entries |
|-------|---------|
| Exact | the user's own custom food, an official restaurant item (the reviewed catalogue), a recipe they built |
| Strong | USDA Foundation/SR Legacy, an Open Food Facts product label |
| Estimated | an AI-drafted recipe (`recipes.ai_drafted_at`), a weighed food logged in ml at 1 g/ml, an unverified USDA row |
| Rough | a Quick Add |

A drink logged in ml is not marked down, because its label is per 100 ml
(12A). `getDiaryDay` now reads each entry's food source, verification,
restaurant marker and basis, plus its recipe's drafted flag, and
`DiaryEntry` carries `confidence`. Every entry shows a small badge (quiet
for exact and strong, plainer for estimated and rough), with the
explanation in its title and accessible name. The diary card says "About
N% of this day's calories are estimates", the spec's own line, whenever
any are.

**Verified on development** with the production build in Chrome and a
fixture account that was removed afterwards. 300 g of USDA chicken (322
kcal) showed **Strong**. A Quick Add, "Cake at work", 400 kcal, showed
**Rough**. The card read "About 55% of this day's calories are
estimates", which is 400 of 722.

**Throughout:** 826 unit tests (7 new), with typecheck, lint and build
clean. No migration.

### Phase 12G — Quick Add, 2026-10-07 (Claude Code)

"Dinner out — 750 kcal, 45 g protein" without creating a food. This is the
one place where a typed calorie figure reaches the diary. It is allowed
because the entry is labelled as the user's estimate everywhere and never
becomes a food.

- **Migration 0014** (`20261007000003_quick_add_estimates`) adds
  `food_logs.is_estimate` (default false). It replaces the
  exactly-one-of-food-or-recipe check with `food_logs_what_was_eaten`,
  which keeps the same rule for every row that is not an estimate and lets
  an estimate point at nothing, provided it carries a label. `grams` may be
  null only on an estimate (`food_logs_grams_unless_estimate`), so no
  weight is invented, and one estimate is capped at 5000 kcal. No row
  changed, and the deployed code never sets the flag, so the migration is
  safe ahead of the deploy.
- `quick-add-input.ts` (pure) needs a label and calories; macros are
  optional, and blank means 0. It refuses macros that need clearly more
  energy than was entered (4/4/9, with 15% + 20 kcal of slack for label
  rounding). Macros adding up to *less* are fine: the user may know only
  the protein.
- In the diary the row reads **"Your estimate"**, with no portion and no
  weight. It has no Edit (no food to recompute from) and no star, and it
  can be removed or repeated. Repeating carries the user's own figures,
  scaled, still marked as an estimate; it is the one exception to "nothing
  is carried from an old row", because those figures were never computed.
  Estimates are left out of the Recipes screen's "save today's food"
  pickers, of My Foods and of typical portions, since none of those can use
  a row with no food.

**Verified on development** (migration applied there, `quick_add.sql`
new and passing, `rls_isolation` and `custom_food_atomicity` still passing)
with the production build in Chrome and a fixture account that was removed
afterwards:
- 300 kcal with 100 g protein was refused: "Those macros come to about
  400 kcal, more than the 300 kcal entered."
- 750 kcal with 45 g protein was stored with `is_estimate`, no food and
  null grams. The day went from 1749 to 999 kcal left, and the row read
  "Your estimate · 45P" with only Repeat and Remove.
- The account had 0 foods afterwards, and My Foods stayed empty.

**Throughout:** 819 unit tests (14 new), with typecheck, lint and build
clean.

**Production:** the owner applied migration 0014, so production now has 14
migrations. `quick_add`, `rls_isolation`, `custom_food_atomicity` and
`custom_food_studio` then passed against production and rolled back. Only
after that was the branch merged into `main` and deployed.

### Phase 12F — Flexible meal templates, 2026-10-07 (Claude Code)

Logging a saved meal, on the Recipes screen or in My foods → Meals, now
lists its items, each ticked and each amount editable in its own unit.
Leaving one out or changing an amount affects **this log only**. The saved
meal is not touched.

- `lib/meal-template.ts` (pure): `applyOverrides` scales grams and macros
  by the ratio of the new amount to the stored one. The macros being scaled
  are the ones `getSavedMeal` has just computed from the nutrient rows, so a
  typed amount reaches a calorie figure only through that ratio.
  `overridesFromForm` treats a form without item rows as "as saved".
- `logSavedMeal` gained an optional `overrides` argument and is **still one
  insert**, so a changed template is as all-or-nothing as an unchanged one.
- After logging, the form gives way to what was added plus a deliberate
  "Log it again", so a second tap cannot add the meal twice. This
  previously relied on the pending state alone.

**Verified on development** with the production build in Chrome and a
fixture account that was removed afterwards (its saved meal went with it).
Chicken 200 g and banana 120 g were logged, then saved as the meal "Studio
lunch". From My foods → Meals, the banana was unticked and the chicken set
to 150 g. The diary got one `saved_meal` row: chicken 150 g at **161.06
kcal**, which is ¾ of 214.74. The saved meal still held 200 g + 120 g, and
the form showed "Added 1 item" and "Log it again".

**Throughout:** 809 unit tests (11 new), with typecheck, lint and build
clean. No migration.

### Phase 12D — Typical portions, 2026-10-07 (Claude Code)

`lib/nutrition/typical-portion.ts` (pure) learns a usual amount from the
user's latest 10 entries of a food:
- It uses the unit and serving logged most often (a tie goes to the more
  recent), and never averages "1 pot" with grams.
- It needs at least 3 entries in that unit.
- The suggestion is the median, so one odd day does not drag it.
- It is rounded to what a person would weigh: to 5 above 50 g or ml, to 1
  below that, and servings to the half.

It is computed from the diary read My Foods already does, so it adds no
query, and it is passed to Add Food as `library.usual`. The portion step
shows "Your usual: about 185 g (from your last 4) · Use this". **The amount
is never changed until the user taps.** The suggestion is not shown for a
serving the food no longer has.

**Verified on development** with the production build in Chrome and a
fixture account that was removed afterwards, using the spec's own numbers.
178 g was logged through the UI, and 192, 185 and 181 g were added in dev
SQL. Choosing the food from My foods showed "Your usual: about 185 g (from
your last 4)" while the amount stayed at 100. Tapping "Use this" set it to
185 and the preview to 199 kcal, and the button went away.

**Throughout:** 798 unit tests (10 new, including the first AddFood
component test), with typecheck, lint and build clean. No migration.

### Phase 12E — Log again / repeat, 2026-10-07 (Claude Code)

- **Again**, on every diary entry, opens a small form: the amount is
  prefilled in the entry's own unit (g, ml or its serving), the day defaults
  to *today* rather than the day being viewed, and the meal defaults to the
  entry's own.
- **Same as the day before?** appears under any meal that had entries the
  day before. Every item starts ticked and every amount is editable, and the
  items are added to the day being viewed.
- **Nothing is copied from the old row.** `lib/repeat.ts` reads only *what*
  was eaten (food or recipe, unit, serving label) under RLS. It then logs
  through `logCachedFood` or `logRecipe` with the user's amount, so the
  figures are recomputed from the food's current nutrients. A partial
  failure names exactly what did not go in, so a retry does not log the rest
  twice. The limit is 30 items per submit.
- **Duplicates:** the submit button disables while the request is pending
  (invariant 11), and after success the form is replaced by what was added,
  with no button left. To repeat on purpose, open it afresh.

**Verified on development** with the production build in Chrome and a
fixture account that was removed afterwards. Chicken (100 g, 107.37 kcal)
and banana were logged to 2026-10-06's Breakfast. On 2026-10-07,
"Same as the day before? 2 items, 196 kcal" appeared; changing the chicken
to 200 g and adding wrote 200 g at **214.74 kcal** (recomputed) plus the
banana, and the form locked. "Again" on the banana, at 150 g into Lunch,
wrote 150 g at 133.50 kcal in Lunch. The run also caught the toggle and the
submit button sharing one accessible name; the toggle now reads "Repeat
…".

**Throughout:** 788 unit tests (14 new), with typecheck, lint and build
clean. No migration.

### Phase 12C — Personal ranking, 2026-10-07 (Claude Code)

Before this, the diary only broke exact relevance ties. So a food eaten
every day lost to a stranger on the phrase bonus alone: USDA's "Chicken,
broiler, breast, meat only" has both words but not the phrase, and lost
"chicken breast" to "Chicken breast nuggets". `lib/food/personal-rank.ts`
now ranks in two tiers:

1. **Word coverage**, the share of typed words found in the name or brand.
   Nothing personal ever crosses this tier, so a food missing a word you
   typed cannot outrank one that has them all.
2. **Within equal coverage**, a weighed score:
   - the intact phrase: 0.5
   - frequency: up to 0.45, logarithmic, saturating at 20 logs
   - last logged within 14 days: 0.15 (within 60 days: 0.05)
   - favourite: 0.25
   - the user's own food: 0.2
   - verified source: 0.05

   A habit beats a phrase-only win; a food eaten once does not.

`history.ts` now returns `personalSignals()`, which carries uses with
recency, plus favourites, in place of bare counts. Each half fails to empty
rather than failing the search. The AI parser resolves through the same
`searchFoods`, so its first proposal follows the same order.

**Verified on development** with the production build in Chrome and a
fixture account that was removed afterwards. Searching "chicken breast"
put "Chicken breast, fat-free, mesquite flavor, sliced" **8th**. After it
had been logged 8 times (once through the UI, seven copies of that entry in
dev SQL, since only the count mattered), it came **1st**. Searching "turkey
breast" with the same history put turkey in all of the top places: the
chicken matches one word of two, so it stays in the lower tier.

Also fixed: `barcode-scanner.test.tsx` timed out at 20 s about one run in
three. Each case re-imports the component tree after `vi.resetModules()`,
which is slow under full parallel load, and a timed-out case left its
render mounted, so the next case saw two alerts. The file now allows 60 s,
and three consecutive full runs were clean.

**Throughout:** 774 unit tests (12 new), with typecheck, lint and build
clean. No migration.

### Phase 12B — My Foods, 2026-10-07 (Claude Code)

Add Food now has a **My foods** tab before Search and Describe. It opens by
default once the account has anything in it, and Search opens for a new
account. One list shows at a time, chosen from Recent · Frequent ·
Favourites · Yours · Scanned · Recipes · Meals. Filters with nothing in them
are hidden, and a filter box narrows the list (every word, accents ignored,
brand included).

- **No new data.** `lib/food/library.ts` reads the diary (last 500 entries),
  `favorite_foods`, owned `foods`, `recipes` and `saved_meals`, which all
  already exist. The ordering is in `lib/food/library-rank.ts`, which is
  pure: recent by last logged; frequent needs at least two logs, ranked by
  count, with ties going to the more recent; scanned means logged from a
  barcode at least once. Each list holds up to 12. Retired custom foods are
  left out. If one part fails to load, that part comes back empty and the
  diary page still renders.
- **No second logging path.** A food chosen here goes to the same
  portion-and-log step as a search result. Recipes and meals log through the
  Recipes screen's own `LogRecipeForm` / `LogSavedMealForm`. An empty recipe
  shows no Log button. `SourceBadge` moved to `components/source-badge.tsx`
  so both lists use the same badge.

**Verified on development** with the production build in Chrome and a
fixture account that was removed afterwards. A new account opened on Search.
After two foods were logged, the diary opened on My foods, under Recent.
Logging the chicken *from My foods*, with no search, wrote an entry through
the normal path (3 entries, 375 kcal = 175 × 2 + 25). Frequent appeared only
then and listed only the chicken. Starring it made Favourites appear.
Filtering for "apple" in Favourites said so and pointed back to Search.

**Throughout:** 762 unit tests (15 new), with typecheck, lint and build
clean. No migration, so nothing about production's schema changed.

### Phase 12A — Custom Food Studio, 2026-10-07 (Claude Code)

The 12A gap check found most of it already built: identity, per 100 g or
per serving, optional nutrients, edit, archive/delete, owner-only access,
history preserved, and the "Yours" badge. Three things were missing, and
all three are now built:

- **Notes.** A new column, `foods.notes`. It is not `description`, because
  the restaurant catalogue uses `description` to recognise a food it
  imported. A check stops a note being put on a shared provider row. Notes
  are never sent to Gemini: the correction route sends only the food's name
  and brand.
- **Per 100 ml.** A new column, `foods.basis_unit`, `g` or `ml`. Nutrients
  are still stored per 100 g. The app already treats 1 ml as 1 g, so a
  per-100 ml label stored unchanged logs exactly in millilitres: 250 ml is
  2.5 × the label, whatever the drink's density. A drink shows
  "kcal / 100 ml" everywhere, starts in millilitres when logged, and shows
  its serving sizes in ml (`lib/food/basis.ts`). A per-serving label can say
  its serving is measured in ml ("1 can, 330 ml").
- **Several named portions.** "1 pot", "1 spoon": up to four beyond the main
  serving. Two portions with the same name are refused rather than one
  silently overwriting the other.

Also found and fixed during the live run: switching the unit to "serving"
kept the amount at 100, so the preview showed 100 glasses (12,500 kcal).
The amount now resets to 1 or 100 when the kind of unit changes. And the
preview no longer adds "· 100 g" to 100 ml of a drink.

**Schema:** migration `20261007000001_custom_food_studio` is additive. It
adds the two columns with safe defaults, plus a *ten-argument overload* of
`save_custom_food`. The production code sends eight arguments, so the
overload lets the migration go in before the deploy without saving ever
failing in between. Applied to development only.

**Verified on development**, by driving the production build in Chrome
with a fixture account that was deleted afterwards (exact identity
only):
- Created "Studio oat drink" at 46 kcal per 100 ml, with a 250 ml
  "1 glass", a 30 ml "1 splash" and a note. The database held
  `basis_unit = ml`, the note, 46 kcal and both portions, with "1 glass" as
  the default.
- Searched it from the diary: "46 kcal / 100 ml · 1 glass: 115 kcal ·
  Yours". It opened in millilitres. Logged 250 ml: the stored row was 250 ml,
  115.00 kcal.
- Edited it to 50 kcal, cleared the note and removed the splash. The
  database then held 50 kcal, no note and one portion, and **the diary entry
  stayed at 115 kcal**.
- After the rebuild: "1 × 1 glass" showed 125 kcal · 250 ml.

SQL suites run on development (all roll back): `custom_food_studio`
(new: notes custom-only, create, blank clears the note, user B cannot read
or edit, anon refused), `custom_food_atomicity`, `rls_isolation`, and
`cache_refresh_history` all pass.

**Throughout:** 747 unit tests (up from 730), with typecheck, lint and
build clean.

**Production, the same day, with the owner's approval.** The permission
layer refused the production migration twice, so the owner ran
`prod-migrate.mjs` for 0012 themselves. 12 migrations were then applied.
The four SQL suites passed against production and rolled back. The branch
was fast-forwarded into `main` and pushed, and the deployment became READY
on `caldef-woad.vercel.app`. `/login` returns 200, signed-out pages redirect
to login, the search API returns 401 without a session, and Vercel reported
no runtime errors after the deploy. Then migration
`20261007000002_drop_old_save_custom_food` removed the eight-argument
overload on development and production (13 migrations), and
`custom_food_atomicity.sql` now calls the ten-argument signature. The
suites passed again on both.

**Not done on production:** a signed-in run. Signup is closed, so it would
mean inserting a fixture account straight into production's `auth.users`,
and that was not done without asking. The signed-in flow was verified
against development on the same production build. The owner's next use of
the food library is the production check.

### Five items from real use, 2026-09-07 (Claude Code)

**1. The barcode camera never received the stream.** Root cause as
reported: the `<video>` is only rendered while `scanning` is true, and
`start` assigned `srcObject` before setting that flag, so the ref was null
and the `if` guard swallowed it. The element then mounted with no stream —
permission granted, light on, grey box, decode loop reading an empty
element. My own earlier verification never reached this path: headless
Chrome has no camera, so every run ended in `no-camera` and the ordering
was never once executed. Now a callback ref attaches the stream when React
mounts the node, `autoPlay` is set, a rejected `play()` is a stated failure,
and a stream that sends no frame within six seconds says so. Four tests,
all of which fail against the old ordering. **Needs the phone**: this is
the fix for why it could not have worked, not evidence that it now does.

**2. The dashboard leads with what is left of today.** Calories and protein
are deliberately not rendered alike: calories are a ceiling counted down
("800 left"), protein a floor counted up ("60 g to go" / "Target met"),
because as two identical bars a protein shortfall reads as spare room.
Overshoot is stated in ordinary text, never the destructive colour. Below
it: today's entries, the phase countdown when one is running, the weight
trend. Height, age and activity are gone — settings that change twice a
year, taking the third of a screen a phone shows first. The governing label
is carried through verbatim, so "2-Month Cut target" and "Daily target"
mean the same here as in the diary. 8 tests.

**3. Macros before committing, not after.** `PortionMacros` is one line
shown by every screen that asks for an amount, computed by the same
`toGrams`/`scaleNutrients` the server uses to write the row. Manual logging
had none of this — it was the genuine gap. The AI review and the recipe
draft already computed live figures; what they lacked was shared code and
shared wording, which they now have. Search results keep per-100 g, the
only figure that compares two foods fairly, and gain the food's own serving
beside it. 10 tests.

**4. "Describe a meal" is one component, and a peer of search.** It existed
twice with different wording and placement; the diary's separate card is
gone and Add Food now has Search and Describe as two tabs, both always
available. Gating it behind a failed search made the faster path the
invisible one. "Describe this dish" — recipe drafting — deliberately keeps
its failed-search trigger: that is a different feature, and a failed search
is exactly when drafting a recipe is the right suggestion. 5 tests.

**5. Assistant routing, measured before and after.** Against 27 realistic
messages — statements, questions, quantities, follow-ups, French, English,
mixed — the old classifier scored **18/27**, and every miss was the same
shape: a food with an amount falling through to "question". It now scores
**27/27**. The missing signal was the quantity; a question still wins over
one. Deterministic rather than a model call, argued in the module: a
classification request would spend a request to decide how to spend a
request against a tens-per-day free tier, and the rules have to be good
anyway for when the model is over quota. The invariant is now a test:
routing chooses a screen, never a write.

**Throughout:** 730 unit tests, up from 683 at the start of the session.
Typecheck, lint and build clean. No migrations. Nothing was run against
production.

### Five requested items, 2026-09-07 (Claude Code)

Two of the five turned out to be already done or not true; the other three
were real. Each was committed and pushed on its own.

**1. Cache expiry — already built, half-tested.** The staleness window and
refresh path landed on 2026-09-07 (migration 0010). KNOWN ISSUES carried a
*second* entry for the same gap that was never struck through, which is why
it still read as outstanding — the second time that has happened, so the
entry now carries a note to search for duplicates when resolving one. What
was genuinely missing was the other half of the guarantee: the SQL test
proved a refresh leaves written rows alone but never that a *new* log picks
up the corrected figure. `logCachedFood` — the convergence point every
logging path goes through — had no direct test at all. It has six now,
including the same food logging 200 kcal for 200 g and then 500 after a
refresh to 250. The SQL test states the pairing explicitly and its negative
control fires. Passes against development and production.

**2. Gemini quota as a first-class state — partly there, and misleading.**
The three states were already distinct in the types, and a 429 already
mapped to `rate-limited`. What was wrong was the sentence: "try again in a
minute", which is right for the per-minute allowance and wrong for the
per-day one that the free tier also meters. The 429 body names which quota
was spent, so that is now read — yielding "day", "minute" or "not stated"
and never any of the body's text, because an error body can quote the
request and the request URL carries the key. Every failure message now
names what still works. **Simulating a 429 caught a regression the change
introduced**: a throw while parsing the body landed in the outer catch and
sent the call back round the retry loop, turning one over-quota request
into three. Fixed, with a test for a 429 whose body cannot be read at all.
Verified with four simulated 429s (per-day, per-minute, unnamed,
unparseable) and at the route level.

**3. Dev test user in production — not there, and could not be.**
Checked directly over the authorized connection: CalDef-prod holds four
accounts, all real addresses created 2026-09-06, and **no `caldef.`-prefixed
row of any kind**. Nothing was deleted because there was nothing to delete;
the fixture lives in development and predates the production project by
almost a month. The KNOWN ISSUE said only "in the database", which reads as
production to anyone who does not know there are two — that ambiguity is
the actual defect, and it is fixed. Row count before and after: 4 and 4.

**4. Restoring a retired custom food — real, and built.** Archiving was
reversible in the database and irreversible in the app. The library now has
a "Show retired foods" toggle with a Restore beside each, each row dated.
`restoreCustomFood` writes one column and touches one table, asserted by a
test so it cannot become a second path that rewrites nutrition. Verified
end to end against a production build: created a food, logged it so removal
would retire rather than delete, retired it, watched it leave the library
and appear under the toggle dated today, restored it, and found it back in
the library with "used once" intact and back in search.

**5. Shared rate limiter — recommended against, with the reasoning
corrected.** See DECISIONS. The code's stated justification ("needs a paid
add-on") was false and is fixed; Postgres is already here. The real reason
is that signup is closed, every limited route needs a session, and none of
the protected quotas can produce a bill — they refuse. What would change
that is written down, along with which bucket to move first.

**Throughout:** 678 unit tests (up from 663), typecheck, lint and build
clean. No migrations were needed. Development is back to 2 accounts after
the fixture was removed; production was read but never written.

### AI-drafted recipes, 2026-09-07 (Claude Code)

Built for the case that started it: "chicken maqlouba", a home-cooked dish
no food database holds.

- **What the model contributes, and the shape that bounds it.**
  `draftRecipe` returns `{query, amount, unit}` — `DraftedRecipe` is an
  alias of `ParsedFoods`, not a new type, and the response schema sent to
  Gemini has the same three properties as the parser's. A unit test feeds
  the reader a response carrying `kcal`, `protein_g`, `calories_total`,
  `totalCalories` and a nested `nutrition` object, and asserts the result
  contains none of it — not because it was rejected, but because there is
  nowhere for it to go. The per-parse cap is now one shared constant
  (`MAX_INTENTS`), asserted from both sides.
- **Where it is offered, and a defect found by running it.** The trigger
  was built for an empty search, and "chicken maqlouba" does not return an
  empty search: it returns chicken spread, chicken fat, chicken
  frankfurters and five more. `hasStrongMatch` now asks whether any result
  accounts for every word typed, which is what "nothing useful" meant. The
  registry imports the same `fold` rather than keeping a second copy.
- **Verified end to end against a production build, with the real model.**
  Searched the dish, saw the offer appear, drafted it, and got seven
  ingredients — chicken, basmati rice, eggplant, cauliflower and three
  more — each resolved against real providers with real nutrition beside
  it. Saved it, and checked the result in the database:
  - 7 ingredients, 4 servings, `ai_drafted_at` set to today.
  - **The stored nutrition agrees from three independent directions**: the
    UI showed 4250 kcal for the batch; summing the payload's foods by hand
    (per-100 g × amount) gives 4250; recomputing in SQL from the stored
    `food_nutrients` rows gives 4249.6.
  - Nothing named "maqlouba" exists in `foods`: the recipe is a private
    recipe, and the only shared rows written are the provider foods
    themselves.
  - The recipe card carries "Ingredient list drafted by the assistant on
    2026-09-07 and confirmed by you. The nutrition above is computed from
    the matched foods, not from the assistant."
- **An unresolved ingredient**, in tests rather than live because the
  providers resolved everything the model proposed: the route returns it
  with `match: null` instead of dropping it, the review shows it as
  unmatched, the save button stays disabled while one is present, and the
  payload cannot carry it — every item requires a resolved food, so an
  unmatched one cannot reach the server at all.
- **Degradation checked, not assumed.** A production build with
  `GEMINI_API_KEY` blanked answers 503 `unconfigured` on the draft route,
  and the diary's message points at building the recipe by hand instead.
- **Live model check kept:** `draft-recipe.integration.test.ts` asks
  Gemini for the dish and asserts every intent has exactly three keys, a
  usable unit, and that chicken and rice are among them — a claim about a
  model, checked against one.
- **Suites:** 663 unit tests (up from 629), 15 live, typecheck, lint and
  build all pass. Migration 0011 applied to development and production.
  The development fixture was deleted afterwards; development is back to
  2 accounts and 0 recipes.

### Hardening pass, 2026-09-07 (Claude Code)

Six items, each committed, pushed and deployed on its own, and each tested
before the next was started.

**1. Signup closed.** `SIGNUP_ALLOWLIST` gates the signup action before
Supabase is reached; unset means nobody, which is the direction it has to
fail in. The allowlist alone would not have closed this: the publishable
key is in the client bundle by design, so Supabase's own `/auth/v1/signup`
is reachable without going near our code — verified by creating an account
that way against development, which the gate never saw. `disable_signup`
is therefore set on the production project, and that endpoint now answers
422 `signup_disabled` while the sign-in endpoint still answers 400 on bad
credentials. Verified against `npm run build` + `npm start`: a
non-allowlisted address is refused and creates no row; an allowlisted one
passes and the account appears in the database. Both fixtures deleted.
Live: `/signup` on the deployment renders the closed state, not a form.

**2. Custom food edits are atomic.** `save_custom_food` (migration 0009)
does the whole three-table write in one `security invoker` function, so
RLS still decides what it may touch and a function body is one
transaction. `supabase/tests/custom_food_atomicity.sql` hands it a calorie
figure the column will not accept and asserts the name and brand changed
by the earlier statement are back as they were; it also checks the good
path lands in full, that another user cannot edit through the function,
and that anon cannot execute it. Inverting one assertion makes the run
fail. Passes against development and production.

**3. A deleted account's session ends.** A verified token with no
`profiles` row behind it is a deleted account, and the signed-in surfaces
already load the profile, so nothing extra is asked of the database. The
sign-out happens in `/auth/session-ended` because a server component
cannot write cookies — the first attempt cleared them from the layout,
which looked like it worked and left the browser presenting the same dead
token. Verified against the production build: signed up, deleted the
account underneath the live session, and watched `/dashboard` go 307 to
`/auth/session-ended` to `/login`, with four Supabase cookies before and
zero after.

**4. The food cache expires.** `foods.refreshed_at` and a thirty-day
window (migration 0010). A search already fans out to the providers, so a
stale row whose provider answered in that same search is written back for
no extra request; a barcode lookup adds one request, because a scanned
packet is where a corrected figure matters most. The permission is
narrow — a shared row is writable only when stale, and a fresh one is
immutable to everyone. `supabase/tests/cache_refresh_history.sql` logs an
entry, refreshes the food underneath it, and asserts the entry still reads
200 kcal; then that the refresh closed the window behind it, that a
private food is never unlocked by staleness, and that anon can write
nothing. Inverting the history assertion makes it fail.

**5. The assistant remembers a thread.** `recentTurns` carries the last
six messages back through `toFoodText` — the same gate a new question
passes — and drops what fails, so the boundary is unchanged in kind.
Verified against the real model: asked for the calories in chicken breast,
then asked "and how much protein was that?", a sentence naming no food,
and got an answer about chicken breast's protein. That check is kept as a
live test.

**6. One-word searches rank by what the owner eats.** `loggedFoodCounts`
breaks a relevance tie with the user's own diary, so a food they have
logged before outranks one they never have. Strictly a tie-break: with
fifty logged entries behind "Chicken breast", a search for "dubai
chocolate" still returns Dubai chocolate first.

**Throughout:** 629 unit tests (up from 591), 14 live provider tests,
typecheck, lint and build all pass. Migrations 0009 and 0010 applied to
development and production, and the production RLS audit passes with them.
Production data untouched: 4 accounts, 8 food logs, 4 weigh-ins, 15 shared
cache rows, as before.

### Named restaurant meals and assistant intent, 2026-09-06 (Claude Code)

Finishing work the Codex session left uncommitted when it hit its usage
limit. That session reported "all 574 tests, type checking, lint and the
production build pass" and said it was still checking the real Gemini
parsing path before committing. The first claim did not hold; the second
check had not been done.

| Check | Result |
|-------|--------|
| `npm run test`, first run | **572/574** — 2 failed in `barcode-scanner.test.tsx` |
| Same file, run alone | PASS 6/6 in 394ms |
| `npm run test`, second run | **570/574** — 4 failed across 3 different files |
| `npm run test`, third run | 574/574 |
| After raising the timeout budget | PASS — three consecutive runs, 574/574 each |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS, 0 problems |
| `npm run build` | PASS |
| `npm run test:live` | **PASS 13/13** against the real providers |

**The suite was flaky, not broken.** Every failure was a timeout, none
was an assertion, and the files involved changed between runs. The same
barcode-scanner file took 394ms alone and over five seconds inside a
full run: fifty jsdom environments start across all 32 cores at once,
and its cases reset the module registry and re-import a component graph
per test. Vitest's 5s default budgets a test's own work, not its share
of a loaded machine. `testTimeout` and `hookTimeout` raised to 20s.

A run that passes on the third attempt is not a passing suite, and
reporting it as one is how a real regression gets waved through later.

**The Gemini path is verified.** `test:live` exercised it against the
real API on the pinned model, `gemini-3.5-flash-lite`: the spec's worked
example parsed to intent only, a branded product resolved, text
describing no food returned nothing, the correction example read
correctly, an unspecified amount came back as unclear rather than
guessed, and a nutrition question was answered from anonymous figures.
This closes the check the Codex session named but did not complete.

The model note in `gemini.ts` stands: `gemini-2.5-flash` is closed to
new keys and answers 404, so the pin matters and is not cosmetic.

**Not verified here.** Neither the restaurant import nor the proposal
review UI has been exercised in a browser or against production — only
their unit tests and the build. The owner's iPhone checks remain open,
and Phase 11 stays IN PROGRESS for that reason.

### Custom user foods, 2026-09-06 (Claude Code)

Built, tested locally, migrated, deployed and then exercised against the
live deployment with a fixture account, which was removed afterwards.

- **Schema:** one additive migration, `20260906000001_custom_food_archive`,
  adding `foods.archived_at`. Applied to development through the Supabase
  MCP server — which stays pointed at development only — and to production
  through the authorized migration connection over TLS. Production now
  reports 8 migrations applied.
- **Reading a label:** figures go in per 100 g or per serving, and the
  conversion happens server-side in `custom-input.ts`. The caps are
  checked after the conversion, where an impossible figure actually shows
  up: 20 g of protein in a 45 g bar is ordinary, the same figure against
  a 5 g serving is 400 g per 100 g and is refused by name rather than by
  constraint violation.
- **Search:** custom foods come back from the cache query, badged "Yours",
  and are visible to nobody else — RLS does that, and the query does not
  filter by user at all.
- **Ownership, proven from outside the app:** the RLS suite now has a
  custom-food section. As user B: A's food is invisible, and rename,
  archive and delete each match zero rows; an insert claiming A's
  ownership is rejected outright. The section was checked by inverting one
  of its assertions and watching the audit fail, so it is not passing
  vacuously.
- **History, proven at the database level:** the same section logs an
  entry against a custom food, corrects the food's calories and protein,
  and asserts the entry's own figures are unchanged; then archives the
  food and checks the entry still resolves; then confirms the database
  refuses to delete a food a diary entry references.
- **History, proven on the deployment:** a food entered as 200 kcal per
  45 g bar stored as 444 kcal/100 g and logged at 200 kcal. Editing it
  twice — to 500, then to 600 kcal/100 g with the bar re-weighed to 50 g —
  left that entry at exactly 45 g and 200 kcal, in the UI and in the
  database, while a fresh log of the same food came out at 50 g and
  300 kcal. Retiring it removed it from the library and from search and
  left both entries named and intact.
- **DEFECT FOUND AND FIXED during that pass:** the second edit of any food
  with a serving failed with `food_servings_food_label_key`. Servings were
  being replaced wholesale, but a serving pinned by a diary entry is
  deliberately kept, so the row being re-inserted was still there.
  Servings are now matched by label and the default flag is cleared before
  it is reclaimed. Two regression tests cover it. The failure also left
  nutrition already written while the page showed the old figures, so the
  writes are now ordered servings-first; the residual window is under
  KNOWN ISSUES.
- **Barcode changes confirmed deployed** at the same time: with no
  `BarcodeDetector` in the audit browser the scan button is enabled and
  carries no "this browser cannot read barcodes" alert, which is the whole
  point of the fallback. Pressing it fails with `no-camera` rather than
  `decoder-unavailable`, and since the decoder loads before the camera is
  requested, that is proof the ZXing chunk downloaded and instantiated
  from the deployment. Typing 3017624010701 into the new manual field
  resolved Nutella (Ferrero, 539 kcal/100 g) through Open Food Facts.
- **Tests:** 539 total, up from 512. New: 14 on reading a label, 11 on the
  CRUD decisions (including that the update path writes to no logging
  table, and that a rejected edit writes no nutrition), 2 on `cacheFood`
  refusing to create an ownerless custom food. `npm run typecheck`,
  `npm run lint` and `npm run build` all pass.
- **Production afterwards:** the RLS audit passes, and the fixture account
  was deleted by exact identity — 4 users, 4 profiles, 8 food logs,
  4 weigh-ins, 0 custom foods, and 15 shared cache rows (one more than
  before, from the barcode lookup). Those 4 accounts are the owner's; see
  KNOWN ISSUES.
- **Deployment:** `caldef-woad.vercel.app` serves the build containing all
  of this. **The project auto-deploys `main`** — confirmed by watching a
  production build start six seconds after a `git push` and take the
  production alias when it went ready. That is new since the CLI deploys
  earlier in the session, and it changes what a push means: pushing to
  `main` now ships to production. Nothing here relies on it — every
  deployment in this session was also made explicitly — but a future
  session should not treat a push as an internal act.

### Pending states on every server-bound control, 2026-09-06 (Claude Code)

- **The complaint:** tapping a control gave no sign it had registered, so
  the app read as broken and invited a second tap.
- **What was actually true**, established by a probe test rather than by
  eye: the `useActionState` forms — logging a food, saving settings,
  recording a weigh-in — did disable on pending and did *not* double-fire.
  The plain `<form action={serverAction}>` forms had no pending state at
  all and **did** fire twice on two clicks: Remove entry, the favourite
  star, delete weigh-in, delete recipe, delete saved meal, remove
  ingredient, end phase, sign out, delete conversation. On the star that
  is not harmless — twice means back where it started.
- **One component, everywhere:** `PendingButton` takes its pending state
  from `useFormStatus` when it sits in a form and from a `pending` prop
  otherwise, so a plain server-action form in a server component gets
  feedback without becoming a client component. It disables, sets
  `aria-busy`, swaps in a spinner, and takes an optional `pendingLabel`.
  It also refuses a second click within 600 ms — `disabled` arrives with
  a re-render, and a re-render is what a loaded phone defers, which is
  exactly when people tap twice.
- **Navigation too.** Every page here is server-rendered per request, so
  a nav tap is a round trip. `LinkPending` swaps a nav icon (or the
  diary's day arrows) for a spinner via `useLinkStatus` while the route
  loads. Error-boundary retries run through a transition and show the
  same state.
- **Reduced motion:** the spinner carries `motion-reduce:animate-none`.
  The label change, the dimming and `aria-busy` do not depend on motion,
  so nothing is lost when the animation is off.
- **Verified in a real browser**, against the production build running
  locally with a real signed-in account on the development database:
  Search read "Searching…" with `aria-busy="true"`, disabled, spinning;
  Add to diary read "Adding…" the same way; and Remove — the plain
  server-action form that previously showed nothing — came back
  `aria-busy="true"`, disabled, spinning. A nav spinner was observed
  during a real navigation by sampling the DOM across the transition.
  No console errors. The fixture account was deleted afterwards by exact
  identity; development is back to 2 accounts, 2 food logs, 1 weigh-in.
- **Tests:** 512 total, up from 501. Eleven new: the pending states, the
  double-submit guard (including that it clears itself, so a form the
  browser rejected cannot leave a button stuck), the reduced-motion
  class, and `LinkPending` in both states.
- **Still true afterwards:** `npm run typecheck`, `npm run lint`,
  `npm run build` all pass.

### Barcode decoding on iOS, 2026-09-06 (Claude Code)

- **The scanner could never have worked on the owner's phone.**
  `checkScannerSupport` returned `unsupported` and disabled the scan
  button whenever `BarcodeDetector` was absent, which is every browser on
  iOS. The app reported it accurately and the reporting was verified;
  what nobody had checked was that the honest report was the only thing
  an iPhone would ever see.
- **Fixed with a decoder fallback.** `BarcodeDetector` is used where the
  browser has it; where it does not, `@zxing/browser` (MIT, with
  `@zxing/library`, Apache-2.0 — both free, no service and no account) is
  loaded through `await import()` and wrapped in the same interface, so
  the scanning loop has one code path. Formats are restricted to EAN-13,
  EAN-8, UPC-A, UPC-E and CODE-128 — what food packaging carries — and
  the fallback looks at a frame every 200 ms rather than every animation
  frame, because it decodes on the main thread.
- **Bundle:** the decoder is 478 KB uncompressed and lands in its own
  chunk, absent from every page's initial JavaScript. Verified against
  the build output: exactly one chunk contains ZXing, it is not in
  `rootMainFiles`, and nothing on the server side references it.
- **Failure states are now five, not four**, with `decoder-unavailable`
  added for a fallback that fails to download — a network problem, so it
  offers "Try again" rather than sending the user to permissions.
- **Manual barcode entry added.** The number under the barcode can be
  typed at any time, not only after a failure, and resolves through the
  same `/api/foods/barcode` lookup the camera feeds. It is validated
  against the same rule as a scan, so a typo cannot reach a provider.
- **Tests:** 501 total, up from 493. Six new component tests cover the
  Safari-shaped browser (scan offered, not refused), the no-camera and
  insecure-context messages, and manual entry accepting, rejecting and
  clearing. `npm run typecheck`, `npm run lint` and `npm run build` pass.
- **Not verified, and not verifiable here or in desktop Chrome:** the
  fallback decoding an actual barcode through an actual camera. Chrome
  has the native decoder and takes the other branch. This needs the
  iPhone.

### Deployed production verification, 2026-09-06 (Claude Code)

Ran against the live deployment at `https://caldef-woad.vercel.app` with a
real signed-in account, not against a local build.

- **Signed-out surface (re-run after the redeploy):** `/dashboard`,
  `/diary`, `/weight` and `/settings` all 307 to `/login`;
  `/api/foods/search` and `/api/ai/parse` answer 401 as JSON; the login
  page carries CSP, nosniff, frame denial, permissions policy and HSTS;
  the manifest, all icons at their declared pixel sizes, the `no-store`
  service worker and `/offline` all serve correctly; neither
  `GEMINI_API_KEY` nor `USDA_API_KEY` appears in the login HTML or in any
  of the 12 deployed client scripts. PASS.
- **Authentication:** sign-in through the deployed server action returns
  303 to `/dashboard` and sets the session cookie; the no-JS form path
  works, so the progressive-enhancement fallback is real. Sign-out clears
  it and `/dashboard` goes back to `/login?next=%2Fdashboard`. PASS.
- **Food search:** "greek yogurt" returned live USDA and Open Food Facts
  results, correctly labelled "USDA verified" and "Community". PASS.
- **Diary write:** 170 g of USDA Greek yogurt logged from search; the
  stored row is 124.10 kcal against a cached 73.00 kcal/100 g. Every one
  of the seven rows in the account satisfied kcal = grams x per-100 g,
  so the "nutrition is recomputed from the cached row, never taken from
  the client" invariant held on production. PASS.
- **AI parse and log:** "2 large eggs and 40 g of cheddar cheese" was read
  by Gemini into two intents, resolved to real foods, and confirmed into
  the diary. PASS.
- **AI correction:** "it was only 100 grams" on that entry proposed
  "Change to 100 g — 55 kcal instead of 110" and applied it. PASS.
- **Assistant:** answered a nutrition question against the account's own
  targets. PASS.
- **Weight:** a second weigh-in for the same day corrected the existing
  one rather than adding a row — 1 weigh-in, 110.20 kg. PASS.
- **Saved meals, favourites, recipes, phase:** a two-item meal saved and
  listed; a cut phase started, planned to a 101.4–103.6 kg recommended
  band, and ended early. PASS.
- **Barcode:** on HTTPS the scanner reports `unsupported` rather than
  `insecure-context`, which closes the secure-context half of that known
  issue. The camera itself still needs a phone.
- **Browser console:** zero errors across every page visited.
- **DEFECT FOUND AND FIXED — a phase did not govern the day it started.**
  Starting a phase left the diary reading "Daily target · 2015 kcal"
  instead of the phase target, and ending one left the phase target in
  place, until the next day. Cause: today's `daily_targets` row is
  written the first time the diary is opened, and a row for the date
  returned straight out of `getOrCreateDailyTarget` before the régime was
  considered — so rule 1 of `shouldRecomputeTarget`, "a change of régime
  is an event and takes effect immediately", was true in that function
  and nowhere else. Its four unit tests passed throughout, because they
  test the policy and not the read-through. Fixed by reconsidering
  today's stored row when the governor under it has changed, writing with
  an upsert (an insert would have bounced off the row as a duplicate and
  left the superseded number), and never touching a past day. Four new
  tests cover it; two of them fail against the previous code. Redeployed
  and re-verified live: starting a phase now flips the diary to
  "2-Month Cut target · 2008 kcal" the same day, and ending it falls back
  the same day with the "your cut phase has ended" notice.
- **Production database, before and after:** the corrected RLS audit
  passed in a single rolled-back transaction both with the smoke
  account's data present and after cleanup — 20 RLS tables, 80 policies,
  `authenticated` can SELECT, cannot TRUNCATE, `anon` denied. The smoke
  account was then deleted by exact identity, leaving 0 users, 0
  profiles, 0 goals, 0 food logs, 0 weigh-ins, 0 daily targets, 0 private
  foods, 4 reference meal types and the 7 shared cache rows noted under
  KNOWN ISSUES.
- **Production auth configuration verified live:** site URL and redirect
  allow-list are the production origin, minimum password length 8,
  signups enabled, `mailer_autoconfirm` true (see KNOWN ISSUES).
- **Production advisors:** security — 1 WARN,
  `auth_leaked_password_protection`, the accepted free-tier limitation,
  and nothing else; performance — 13 INFO `unused_index` only, expected
  with no traffic.
- **Local suites after the fix:** `npm run test` 493 tests / 40 files
  PASS, `npm run typecheck` PASS, `npm run lint` PASS, `npm run build`
  PASS, `npm run test:live` 13/13 PASS against real USDA, Open Food Facts
  and Gemini.
- Not verified, and not verifiable here: the iPhone install tap and the
  barcode camera.

### Codex takeover and deployment preparation, 2026-09-05–06

- Started from clean `main` at `c431b7c`, tracking `origin/main`; inspected
  the recent acceptance-audit commits and all five handoff documents.
- Vercel connector works; `kuroki13s-projects` reports **Hobby**. Listed
  projects before creating `caldef` (`prj_tlLt15kOBInTkBXMTlQwit3zkwzR`).
  CLI login works and this checkout is linked. Linking appended an OIDC
  token to ignored `.env.local`; all four existing app values remain present.
- No Supabase connector is exposed in this Codex session. CLI login now
  works. Management API verified Melo Org `yvervpwghnrnmguopkdu` is **Free**
  and listed only development `CalDef` before production creation.
- Created `CalDef-prod` (`ccllzuelnjikmdtpuyhj`), eu-west-1,
  `ACTIVE_HEALTHY`, in the second free slot. No branching, paid instance
  size, billing, or paid feature enabled. Generated database password is
  stored privately under ignored `.vercel/`; never printed or committed.
- **Reproduced baseline:** 489 tests / 40 files, TypeScript and lint pass;
  live USDA/OFF/Gemini suite 13/13, with no reported skips. `npm run build`
  passes with 20 routes. Initial sandbox Turbopack port error was cached;
  moving the failed build cache aside and retrying with approved execution
  resolved it. Application source was unchanged.
- **Audit defect fixed:** committed SQL previously selected foreign parent
  IDs after assuming the role that could not see them, and displayed read
  counts without asserting them. Now saves real IDs before the role switch,
  raises on failed reads/writes, tests update/delete isolation on all 20
  tables, and rolls back the whole test instead of leaving seed/teardown
  batches to the operator. Fixed-identity conflicts abort safely.
- **Migration reproducibility defect confirmed:** replaying the six original
  migrations in fresh temporary Postgres (PGlite with a minimal Supabase
  auth schema) creates 20 RLS tables but grants no authenticated reads.
  Added `20260905000001_explicit_api_permissions.sql` to specify CRUD and
  sequence access explicitly and deny API `TRUNCATE`/schema creation.
  Seven-migration local replay and corrected RLS audit pass; rollback leaves
  0 users, 0 foods, 0 logs and exactly 4 reference meal types. This local
  result does not substitute for a production Supabase check.
- **Development verified live:** corrected RLS audit passed in a single
  rollback transaction. 20 RLS tables / 80 policies. Before/after user and
  profile fingerprints match; 2 accounts, 2 food logs, 1 weight entry remain.
  Existing authenticated role has `TRUNCATE`, confirming the new migration
  removes an unnecessary permission. The new migration plus stricter grant/role assertions passed in a second
  development rollback transaction; no persistent dev change was made.
- Development CLI dry-run found historical remote migration timestamps
  `20260810035422` … `20260810035940` differ from committed filenames.
  No migration repair/reset was performed; development history is preserved.
  Production is empty and will be built from committed files directly.
- **Production migration/RLS verification passed:** the initial database
  had 0 users / 0 public tables over a TLS connection validating Supabase's
  root CA. CLI dry-run listed exactly seven committed migrations, then all
  seven applied successfully using the authorized migration connection.
  Live SQL audit passed and rolled back: 20 RLS tables, 80 policies,
  authenticated CRUD, no API truncate, anon denied. Afterwards 0 users,
  foods, food logs and weigh-ins; 4 reference meal types only.
- Vercel production variables configured: public Supabase URL/publishable
  key, sensitive Gemini/USDA keys, pinned Gemini model. No production values
  assigned to preview/development. Canonical domain: `caldef-woad.vercel.app`.
  `.vercelignore` explicitly excludes local env files and operational secrets.
- Chrome login-page render and browser error check passed locally using
  temporary Linux libraries; no system package installation was needed.
- Deployed flows and physical iPhone checks are **not yet verified**.


| Date | Command / suite | Result |
|------|-----------------|--------|
| 2026-08-10 | `npm run typecheck` | PASS |
| 2026-08-10 | `npm run build` (post-scaffold) | PASS — 2 static routes |
| 2026-08-10 | Supabase security advisors | PASS — 0 findings |
| 2026-08-10 | Supabase performance advisors | 30 INFO `unused_index` only; expected with no traffic yet |
| 2026-08-10 | `supabase/tests/rls_isolation.sql` §1 read isolation | PASS — all 20 tables matched expected visibility |
| 2026-08-10 | `supabase/tests/rls_isolation.sql` §2 write isolation | PASS — 0 cross-user rows updated or deleted; own profile update = 1 |
| 2026-08-10 | `supabase/tests/rls_isolation.sql` §3 forged ownership | PASS — inserts claiming another user rejected |
| 2026-08-10 | `supabase/tests/rls_isolation.sql` §4 anon access | PASS — anon denied on every probed table |
| 2026-08-10 | `handle_new_user` trigger | PASS — profile auto-created for both test users |
| 2026-08-22 | `npm run test` (Phase 2) | PASS — 18 tests, 2 files (`units`, `dates`) |
| 2026-08-22 | `npm run test` (Phase 3) | PASS — 148 tests, 10 files |
| 2026-08-22 | Spec 8.2 worked examples | PASS — both encoded as tests; 99 kg classified very aggressive, 90 kg not realistic |
| 2026-08-22 | Spec 8.5 milestone roadmap | PASS — generated path matches 111.8 → ~103 kg to within 0.1 kg |
| 2026-08-22 | `npm run typecheck` | PASS |
| 2026-08-22 | `npm run lint` | PASS — 0 problems |
| 2026-08-22 | `npm run build` | PASS — 8 routes, proxy compiled |
| 2026-08-22 | Auth routing probe (dev server) | PASS — `/`, `/dashboard`, `/settings`, `/onboarding` all 307 to `/login` with `next` preserved; `/login` and `/signup` 200 |
| 2026-08-22 | Secret leakage probe on `/login` HTML | PASS — no `service_role` string in the served page |
| 2026-08-22 | Supabase security advisors | 1 WARN — `auth_leaked_password_protection` (see KNOWN ISSUES). No RLS findings. |
| 2026-08-22 | Live schema vs. migrations | PASS — 20 tables, RLS on 20/20, 80 policies (4 per table), 6 migrations applied |
| 2026-08-22 | `npm run test` (Phase 4) | PASS — 190 tests, 13 files |
| 2026-08-22 | `npm run test:live` — OFF barcode (v3) | PASS — real product resolved and mapped; unknown barcode returns null |
| 2026-08-22 | USDA + OFF payload shapes | PASS — both confirmed by hand against live responses |
| 2026-08-23 | `npm run test` | PASS — 200 tests, 14 files |
| 2026-08-23 | `npm run test:live` (after retry + Survey fix) | PASS — 5/5 on 3 of 4 consecutive runs; the fourth hit an upstream blip |
| 2026-08-23 | `npm run typecheck` / `lint` / `build` | PASS |
| 2026-08-23 | Supabase security advisors | 1 WARN — `auth_leaked_password_protection` only. No RLS findings. |
| 2026-08-23 | Email-confirmation setting | Verified still **ON** by signup probe; probe user deleted afterwards |
| 2026-08-23 | `npm run test` (Phase 5) | PASS — 242 tests, 18 files |
| 2026-08-23 | API routes, unauthenticated (dev server) | PASS — `/api/foods/search` and `/api/foods/barcode` return JSON 401; page routes still 307 to `/login` |
| 2026-08-23 | Route handlers with a stubbed session | PASS — 20 tests covering auth, validation, rate limiting, degradation and error sanitisation |
| 2026-08-23 | `npm run test` (Phase 5 complete) | PASS — 252 tests, 19 files |
| 2026-09-05 | `npm run test` | PASS — 374 tests, 28 files |
| 2026-09-05 | `npm run test:live` | PASS — 6/6 on 4 consecutive runs, including the new search-relevance check |
| 2026-09-05 | `npm run typecheck` / `lint` / `build` | PASS — 14 routes, 0 lint problems |
| 2026-09-05 | Supabase security advisors | 1 WARN — `auth_leaked_password_protection` only. No RLS findings. |
| 2026-09-05 | `npm run test` (Phase 9) | PASS — 465 tests, 36 files |
| 2026-09-05 | `npm run test:live` — Gemini | PASS — 7/7 on the pinned lite model |
| 2026-09-05 | `npm run typecheck` / `lint` / `build` | PASS — 17 routes, 0 lint problems |
| 2026-09-05 | `npm run test` (Phase 10) | PASS — 473 tests, 37 files |
| 2026-09-05 | `npm run build` (Phase 10) | PASS — 19 routes incl. `/offline` and `/manifest.webmanifest` |

### Acceptance criteria, verified 2026-09-05

Every item in `PRODUCT_SPEC.md` §10, with how it was checked. "HTTP"
means driven over the wire against `next start` with a real Supabase
session cookie; "lib" means the real modules called with a real session
so RLS applies; "unit" means the committed suite.

| Criterion | How | Result |
|-----------|-----|--------|
| Signup / login / logout | HTTP | PASS — session returned immediately, profile auto-created, sign-out returns to `/login` |
| Authorization | HTTP | PASS — signed-out pages 307 to login, API routes 401 JSON, unknown path 404s in-app |
| RLS on every table | SQL | PASS — 20/20 tables, RLS on, 80 policies; read, write, forged-ownership and forged-parentage all denied; anon denied on all 20 |
| Food search | HTTP | PASS — 36 results merged from cache, USDA and OFF |
| USDA provider | HTTP | PASS — verified generic foods returned |
| Open Food Facts provider | HTTP | PASS — branded results, never marked verified |
| Food caching | HTTP | PASS — a cached food ranks first for a query naming it |
| Servings | lib | PASS — 2 × "1 fillet (172 g)" resolved to 344 g |
| Unit conversion | lib | PASS — and a serving amount with no serving is refused, not guessed |
| Diary | HTTP + lib | PASS |
| Daily totals | lib | PASS — 2100 kcal, 160 g protein from stored rows |
| Macros | HTTP | PASS — and the split never exceeds the target |
| Editing / deleting food | lib | PASS — 200 g → 250 g recomputed to 412.5 kcal from the nutrient row; serving amend to 100 g; delete removes the entry |
| Saved meals | lib | PASS — logs as two separate entries |
| Recipes | lib | PASS — logs as one entry, nutrition divided by servings |
| Favourites | lib | PASS — star, list, unstar |
| Barcode lookup | HTTP | PASS — real product resolves; unknown code 404s with a body; malformed code 400s |
| Weight entry | lib | PASS |
| Weight trend | lib | PASS — 104.49 kg latest, 105.86 kg trend; the trend lags, as smoothing should |
| Adaptive TDEE | lib | PASS — 3123.7 kcal, adaptive, high confidence on 56 days |
| Weekly check-in | lib | PASS |
| Goal projection | lib | PASS — "At this pace 90 kg is about 18 weeks away" |
| 2-Month Cut: feasibility engine | unit + lib | PASS — both spec 8.2 worked examples |
| 2-Month Cut: rate guardrails | unit | PASS — swept across every weight and expenditure |
| 2-Month Cut: milestones | lib | PASS — START + W1..W8, and future rows rebase onto the trend |
| 2-Month Cut: four-line graph | lib | PASS — 56 points; actual and trend stop at today, recommended and stretch span the phase |
| 2-Month Cut: checkpoints | lib | PASS — days 1, 7, 14, 28, 42, 56 |
| 2-Month Cut: day-56 report | lib | PASS — 5.31% bodyweight lost, 0.756 kg/week average, 56-day streak, Phase 2 proposed |
| AI food parsing | HTTP | PASS — three proposals, macros from the matched food, no nutrition on the intent |
| AI correction | HTTP | PASS — "actually that was 250g" previews without writing |
| AI assistant | HTTP | PASS |
| With `GEMINI_API_KEY` unset | HTTP | PASS — 19/19; every page renders, search and barcode work, AI controls are absent rather than broken, routes 503 `unconfigured` |
| Error handling | HTTP | PASS — 404 renders in-app; four boundaries added this pass |
| Mobile layout | HTTP | PASS — sidebar hidden below `md`, bottom tab bar shown, content padded clear of it, `viewport-fit=cover` |
| PWA install | HTTP | PASS on everything the tap depends on; **the tap itself is unverified** — see KNOWN ISSUES |
| Rate limiting | HTTP + unit | PASS — 429 with `Retry-After`, `reason: "too-many-requests"`, and the shared upstream bucket binds across routes |
| Privacy / data minimization | unit | PASS — every request body asserted against a battery of real personal data, by value and by shape |
| API-secret security | build | PASS — neither key, neither provider host, nor the system prompts appear in `.next/static`; a client string does |
| TypeScript | `tsc --noEmit` | PASS |
| Lint | `eslint` | PASS — 0 problems |
| Tests | `vitest run` | PASS — 489 tests, 40 files |
| Production build | `next build` | PASS — 20 routes |
| No TODO/FIXME/placeholder/mock/fake/hardcoded data | grep | PASS — none in shipped paths |
| No unimplemented buttons | grep + audit | PASS — two found and fixed this pass |

**Starvation-level targets.** No path can produce one.
`safety.property.test.ts` sweeps `dailyTargetFor` and `recommendPlan`
across 8 weights × 8 expenditures × 4 goal types × 6 protein settings ×
5 targets × 6 windows and asserts every result sits at or above
`max(1200, 60% of expenditure)`. `daily_targets.calories` carries a
`check (calories between 800 and 10000)` as a structural backstop that
should never be what stops a bad number.

**The 90 kg goal is never an 8-week prescription.** `assessTarget`
reports it honestly as unachievable (implied intake ~359 kcal);
`recommendPlan` caps the rate at the top of the recommended band and
floors the calories regardless of the ask; the phase stores the four
concepts separately; and the dashboard states the goal as a date at the
current pace.

**Gemini receives only food text.** `privacy.test.ts` captures every
request body the provider produces across all three call paths and
asserts that an email, a user id, a display name, a birth date, an
address, a phone number, a JWT and the Supabase key prefixes appear in
none of them — and that nothing email-, UUID- or JWT-shaped survives
whatever its value. The correction prompt is asserted as an exact
string; the figures render from a fixed label list, so a field added to
`AnonymousFigures` cannot start being sent without someone writing its
label.

### Acceptance audit, 2026-09-05

A hostile pass over every requirement in `PRODUCT_SPEC.md` §10, run as
though another team had built this. Findings were fixed, not merely
listed; each fix is its own commit.

**Eleven defects found and fixed.**

Safety, from an adversarial grid over every weight, expenditure, goal
type, protein setting, target and window:

1. `recommendPlan` skipped the calorie floor on its maintenance branch,
   so an expenditure estimate below 1200 kcal printed a sub-floor
   target — while `dailyTargetFor` floored that identical situation.
   Two paths disagreeing about the same day, and the disagreeing one was
   the path used inside a cut phase.
2. `macroTargets` could allocate more energy than the target contained.
   `protein_g_per_kg` accepts up to 4.0 and bodyweight-derived protein
   grows at roughly the rate the floor does, so a heavy user at a high
   setting could ask for more protein energy than the whole target held.
   It answered by zeroing carbohydrate and pushing fat below the 20%
   floor its own doc promised. Fat now keeps its floor; protein is
   capped at what remains.
3. `RecommendedPlan.projectedGoalDate` was declared, documented and
   `null` on every path, read by nothing.

Correctness and completeness:

4. The phase graph plotted 57 points for a 56-day phase, and the stretch
   line therefore reached its goalpost one day after the phase ended.
5. The milestone table rendered week 0 as a bare "0" in a Week column.
6. **Nothing recomputed the milestones.** Spec 8.5 says they are
   estimates recomputed as real data arrives and `milestones.ts`
   documents them as bending with the trend; the ladder stayed frozen at
   the rate set on day one. `rebaseFutureMilestones` now runs on each
   weigh-in, rebasing future rows onto the current trend and leaving past
   rows as the record of what was projected at the time.
7. **There were no error boundaries at all.** Every `src/lib` module
   throws on a Supabase failure, and this runs on a free plan that pauses
   after a quiet week. Added `(app)/error.tsx`, `error.tsx`,
   `global-error.tsx` and `not-found.tsx`.
8. The diary offered a "Describe a meal" box and an Amend control gated
   on the user's AI switch but not on whether a model key exists — so a
   deployment without one showed controls that could only ever answer
   "not configured". The acceptance criteria forbid unimplemented
   buttons and these were two.
9. **An open-redirect bypass on the post-login hop.** `?next=` was
   guarded with "starts with `/`, not `//`", which misses `/\evil.example`
   — browsers normalise the backslash and navigate off-site. Replaced
   with a whole-value path match in `lib/safe-redirect.ts`.
10. Onboarding did not work without JavaScript (a known issue carried
    across four phases with its own fix written down and never applied),
    and the timezone it defaulted could not be corrected afterwards
    because settings never exposed the field. Settings now re-syncs it
    from the browser on every save. Settings was also missing
    onboarding's 13–120 age range, so an out-of-range date reached the
    column check and showed a raw Postgres message as guidance.
11. `deleteConversation` was written, documented as letting the owner
    delete what they had asked, and never wired up. Also removed two
    genuinely dead exports (`recomputeMilestones`, `resolveToCachedId`).

**Two things fixed that were about the suite rather than the app.** The
live provider suite failed when Open Food Facts was merely overloaded —
confirmed by hand as a 503 — which is the shape of a test people learn to
ignore. It now reports and skips that specific condition, as the Gemini
quota case already did. The retry backoff behind it was also too short to
help: 150 ms retried straight back into the same overload, now 0.4 s and
0.8 s, which helps real users too.

**Three things checked and found correct**, recorded because "I looked"
is worth as much as "I fixed": the recommended range is derived from the
safe rate band independently of the stretch ask, so the two may
legitimately overlap and `describeProjection` already handles it; the
nine milestone rows are START plus W1..W8, which is spec 8.5's own
roadmap; and the final goal is always given as a date at the current pace
("At this pace 90 kg is about 18 weeks away"), never as an eight-week
prescription.

### Phase 10 install path, 2026-09-05

The tap on a real iPhone is the one thing not verified here — there is no
device in this environment, and it is scheduled for Phase 11 alongside the
barcode camera, which has been waiting for the same reason. Everything the
tap depends on **is** verified, against the served bytes rather than the
source.

| Check | Result |
|-------|--------|
| Manifest served as `application/manifest+json` | PASS |
| `display: standalone` | PASS |
| `start_url` is a real page, not a redirect | PASS — `/dashboard` |
| Maskable icon declared | PASS |
| Every icon is a real PNG at its stated size | PASS — 192², 512², maskable 512², apple-touch 180² |
| `<link rel="manifest">` in the served HTML | PASS |
| `<link rel="apple-touch-icon">` | PASS |
| `apple-mobile-web-app-capable` (iOS < 17.4) | PASS — added by hand; Next does not emit it |
| `mobile-web-app-capable` (iOS 17.4+) | PASS |
| `apple-mobile-web-app-title` | PASS — home-screen name is "CalDef" |
| `theme-color` and `viewport-fit=cover` | PASS |
| Service worker served signed out, as JavaScript | PASS — the redirect that broke this is fixed |
| Service worker not cached | PASS — `no-store` |
| `/offline` reachable signed out, no redirect | PASS |

### Phase 10 headers and rate limiting, 2026-09-05

| Check | Result |
|-------|--------|
| `Content-Security-Policy` | PASS — `default-src 'self'`, `connect-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'` |
| `X-Content-Type-Options` | PASS — nosniff |
| `Referrer-Policy` | PASS — strict-origin-when-cross-origin |
| `X-Frame-Options` | PASS — DENY |
| `Permissions-Policy` | PASS — `camera=(self)`, everything else denied |
| `Strict-Transport-Security` | PASS — one year, includeSubDomains |
| Headers apply to authenticated pages too | PASS |
| Rate-limit headers on a normal response | PASS — limit 30, remaining 29 |
| Search refuses past its limit | PASS — 429 |
| Refusal is distinguishable from a failure | PASS — `reason: "too-many-requests"`, `Retry-After: 43` |
| Refusal reports zero remaining | PASS |
| Shared Gemini bucket binds across routes | PASS — 6 parse + 6 chat, then the 13th refused though neither route hit its own 10 |
| Provider not called once refused | PASS |
| Buckets are per user | PASS |

### Phase 10 security re-verification, 2026-09-05

| Check | Result |
|-------|--------|
| Supabase security advisors | 1 WARN — leaked-password protection (see BLOCKED). No RLS findings. |
| Supabase performance advisors | 10 INFO `unused_index` only, expected with near-zero traffic |
| RLS structural check | PASS — 20/20 tables, RLS enabled, exactly 4 policies each (one per command) |
| RLS read isolation | PASS — all 20 tables; B sees only its own profile and the shared rows |
| RLS write isolation | PASS — every cross-user update/delete affected 0 rows; own profile 1 |
| RLS forged ownership | PASS — forged `weight_entries`, `goals`, `recipes`, `favorite_foods` all rejected |
| RLS forged parentage | PASS — ingredient, saved-meal item and AI message into another user's parent all rejected |
| Anon access | PASS — denied on all 20 tables |
| `GEMINI_API_KEY` / `USDA_API_KEY` in client JS | PASS — absent from `.next/static` |
| Gemini host, USDA host, system prompt in client JS | PASS — absent |
| `service_role` in the codebase | PASS — one mention, in a comment saying it is never used |
| Positive control | PASS — a client-component string *is* in `.next/static` |

### Phase 10 with `GEMINI_API_KEY` unset, 2026-09-05

| Check | Result |
|-------|--------|
| Dashboard, diary, weight, phase, recipes, assistant, settings | PASS — all 200 |
| Manual food search | PASS — 15 foods |
| `/api/ai/parse` | PASS — 503 `unconfigured`, message names the manual path |
| `/api/ai/chat` | PASS — 503 `unconfigured`, message names the manual path |

### Phase 9 end-to-end run, 2026-09-05 (production build, real session)

Driven over HTTP against `next start` with a genuine `@supabase/ssr`
session, so the routes, the proxy and RLS all applied. Throwaway account,
deleted afterwards with its fixtures.

| Check | Result |
|-------|--------|
| Spec worked example parses | PASS — "200g chicken, 150g rice, one tablespoon olive oil" → 3 proposals |
| Every proposal matched a real food | PASS — all three resolved through the search fan-out |
| Macros come from the food, not the model | PASS — each equals `match.nutrients.kcal × grams / 100` exactly |
| Intent carries no nutrition key | PASS — every intent is exactly `{amount, query, unit}` |
| "50g Dubai chocolate" is heard | PASS — query "Dubai chocolate", 50 g |
| …and matched to the real product | PASS — J.D. Gross "Dubai chocolate", 531 kcal/100 g → **265.50 kcal** |
| Correction reads the spec's example | PASS — "actually that was 250g, not 200g" → amount 250 g |
| Preview computed from the stored row | PASS — 1327.5 kcal, matching 531 × 2.5 |
| Correction writes nothing until confirmed | PASS — the entry still read 200 g afterwards |
| Ambiguous correction | PASS — "more of a lunch than a snack" → `unclear`, no guess |
| Assistant answers from the figures | PASS — quoted the 179 g protein remaining and the calories left |
| Assistant stores the thread | PASS — both turns in `ai_messages` |
| A question carrying a user id | PASS — 400 `identifier`, nothing left the machine |
| Teardown | PASS — 4 test accounts and 2 fixture `foods` rows deleted |

### Phase 9 with `GEMINI_API_KEY` unset, 2026-09-05

The same production build, started with the key removed from the
environment. This is the check that ARCHITECTURE invariant 3 is true.

| Check | Result |
|-------|--------|
| Diary renders | PASS |
| Diary still offers the manual search box | PASS |
| Dashboard / Recipes / Weight render | PASS |
| Manual food search | PASS — 29 foods returned |
| `/api/ai/parse` | PASS — 503 `unconfigured`, message names the manual path |
| Text carrying an email | PASS — 400 before any model call |
| Unauthenticated call | PASS — 401 JSON, not a redirect |

### Secret containment, 2026-09-05

| Check | Result |
|-------|--------|
| `GEMINI_API_KEY` in `.next/static` | PASS — absent (and absent from `.next` entirely) |
| `USDA_API_KEY` in `.next/static` | PASS — absent |
| Gemini host referenced in client JS | PASS — absent |
| System prompt in client JS | PASS — absent |
| Positive control | PASS — a string from the new client component *is* in `.next/static`, so the grep proves something |

### Open Food Facts search relevance, 2026-09-05

The defect and its cause are described under Phase 4.

| Check | Result |
|-------|--------|
| `/api/v2/search?search_terms=dubai` (the old call) | REPRODUCED — `count` 4,730,718, i.e. the whole database; page 1 was Moroccan water and yoghurt |
| `/cgi/search.pl?search_terms=dubai&json=1` | PASS — `count` 1,202, top hits "Dubai chocolate" (531 kcal/100 g) and Lindt "DUBAI Style CHOCOLATE PISTACHIO & KADAYIF" (563) |
| `fields=` and `nutriments` on the cgi endpoint | PASS — energy, macros and `serving_quantity` all present, so the mapping is unchanged |
| Endpoint flakiness | PASS — one probe in three answered 503, which `providerFetch` already retries |
| Unit: request URL carries the term | PASS |
| Live: "dubai" returns only matching products, or none | PASS — first version of the assertion correctly failed on "Dubaï"; now accent-folded |

### Phase 8 end-to-end run, 2026-09-05 (real database, real session)

A throwaway account, driving `lib/` directly with a genuine
`@supabase/ssr` session so every call went through RLS. Deleted
afterwards along with its fixtures.

| Check | Result |
|-------|--------|
| Cache a food, log 200 g | PASS — 330.00 kcal, 62.00 g protein, computed from the stored row |
| Star a food | PASS — idempotent; a second `addFavorite` is not an error |
| Favourite appears in the list and marks its diary entries | PASS |
| Log 50 g from favourites | PASS — 82.50 kcal, `source = 'favorite'` |
| Empty recipe refuses to log | PASS — "That recipe has no ingredients yet." |
| Add ingredients to an existing recipe | PASS — the path that did not exist before |
| Append a second ingredient later | PASS — 2 distinct rows, no `sort_order` collision |
| Recipe nutrition | PASS — 412.50 kcal total over 2 servings = 206.25 per serving |
| Log a recipe | PASS — **one** entry at 206.25 kcal, `food_id` null, no star offered |
| Remove an ingredient after appending | PASS — 2 → 1 |
| Save a meal from 2 entries | PASS — totals 412.50 kcal |
| Log a saved meal | PASS — **two** separate diary entries |
| RLS: add ingredients to another user's recipe | PASS — rejected by the database, not by application code |
| Teardown | PASS — 3 e2e accounts, the stale Phase 8 account and the fixture `foods` rows deleted; 2 users remain |

### End-to-end run, 2026-08-23 (production build, real Supabase session)

Driven against `next start` with a genuine `@supabase/ssr` session
cookie, exercising the real server actions rather than mocks.

| Step | Result |
|------|--------|
| Signup returns a session | PASS — user auto-confirmed, confirmation is off |
| `handle_new_user` trigger | PASS — `profiles` row created automatically |
| Routing while signed in | PASS — `/`→`/dashboard`, `/login`→`/dashboard`, `/dashboard`→`/onboarding` while setup is incomplete |
| Onboarding server action | PASS — 303 to `/dashboard`; `profiles`, `goals` and `weight_entries` all written correctly under RLS |
| Dashboard render | PASS — 111.8 kg current, 90.0 kg goal, 21.8 kg to go, age 31 from birth date |
| Daily target created | PASS — 2063 kcal, 179 g protein, basis TDEE 3292.7 (BMR 2124.25 × 1.55 moderate, minus a 1.118 kg/week deficit) |
| Food search, authenticated | PASS — 200 with rate-limit headers; USDA returned 4 verified generic foods |
| Degradation, live | PASS — with OFF down the response set `degraded: true` and still returned USDA results |
| Log a food | PASS — 200 g of a 107.37 kcal/100 g food stored as 214.74 kcal, 45.00 P, 0 C, 3.86 F |
| Cache round trip | PASS — `foods`, `food_nutrients` and `food_servings` written; entry computed from the stored row, not the payload |
| Cache idempotency | PASS — logging the same food three times left exactly one `foods` row |
| Cache hit on re-search | PASS — cached food returned first with its database id |
| Edit amount | PASS — 200 g → 150 g recomputed to 161.06 kcal, 33.75 P, 2.90 F |
| Delete entry | PASS — entry removed, shared cached food correctly retained |
| RLS: cross-user read | PASS — only own profile visible; other user's profile and weigh-ins return `[]` |
| RLS: forged insert | PASS — writing a row owned by another user rejected with `42501` |
| RLS: anon access | PASS — `permission denied for table profiles` |
| Teardown | PASS — test account and cached food deleted; cascades removed goals, weigh-ins, logs and targets |

### Phase 6 end-to-end run, 2026-08-23 (production build, 28-day fixture)

A test account seeded with 28 days of weigh-ins (111.8 kg falling ~0.9
kg/week, with noise) and 28 days of food logs at 2100 kcal.

| Check | Result |
|-------|--------|
| Trend vs. raw | PASS — latest reading 108.5 kg, trend weight 109.3 kg; the trend lags, as smoothing should |
| Rate over 28 days | PASS — −0.72 kg/wk from the smoothed series |
| Observed expenditure | PASS — 2890 kcal, matching 2100 + (2.88 × 7700)/28 computed by hand |
| Blended estimate | PASS — 3109 kcal, matching prior 3254 + 0.4 × (2890 − 3254) exactly |
| Confidence | PASS — `high` at 28 days with full coverage |
| Estimate persisted | PASS — `tdee_estimates` row: 3109.8 kcal, adaptive, high, 28 days of data |
| Sufficiency gate | PASS — thinned to 4 weigh-ins, fell back to "Starting estimate… Needs 8 weigh-ins in the window; 4 so far" |
| Target uses adaptive figure | PASS — 1906 kcal / 175 g protein from the 3109 basis, not the 3254 formula seed |
| Target uses trend weight | PASS — protein moved 174 → 175 g once the raw reading was replaced by the trend |
| Weekly cadence, inside week | PASS — target dated 6 days earlier carried forward unchanged at 2500 kcal |
| Weekly cadence, at 7 days | PASS — recomputed to 1906 kcal with `source: weekly_adjustment` |
| Weekly check-in recorded | PASS — week of 2026-08-17: trend 110.09 → 109.33, −0.760 kg, 100% adherence, 7 logged days, 2500 → 1906 |
| Weigh-in upsert | PASS — re-weighing the same day corrected the row rather than adding a second |
| Teardown | PASS — account deleted; cascades cleared goals, weigh-ins, logs, targets, estimates and check-ins |

### Phase 7 end-to-end runs, 2026-08-23 (production build)

| Check | Result |
|-------|--------|
| Phase created through the real action | PASS — anchored at the 109.33 kg **trend**, not the 108.5 kg reading; 9 milestones written |
| Recommended range | PASS — 100.58–102.77 kg, the 0.75–1.0%/week band over 56 days |
| Precedence | PASS — diary rendered "2-Month Cut target · 1906 kcal", row stored with `source: phase` |
| Cadence inside a phase | PASS — a phase target dated 6 days earlier carried forward at 2222 kcal instead of recomputing |
| Cadence at seven days | PASS — recomputed with `source: weekly_adjustment` |
| Visible fallback | PASS — ending the phase switched to "Daily target", moved the number, and explained why |
| Early-phase damping | PASS — day 1 gave 3211 kcal where the undamped path gave 3109 |
| Progress graph | PASS — four series, goal marker at 90.0, no NaN coordinates, one dashed path (stretch) |
| Milestone backfill | PASS — weeks 0–3 of a 21-day-old phase stamped; weeks 4–8 left null |
| Mid-phase report | PASS — "Day 22 check-in" with rate, projection and the stretch gap stated neutrally |
| Final report | PASS — percentage bodyweight lost, average weekly, best logging run; no forward projection |
| Phase 2 proposal | PASS — "19.88 kg still separates you from 90 kg… the goal following in a later phase" |
| Intake attribution | PASS after fix — "Across the 20 days you logged, you averaged 2180 kcal" |
| Teardown | PASS — test accounts removed by email prefix; the real account and login fixture untouched, 0 orphaned foods/milestones/estimates |

Historical Phase 6 teardown result: its test accounts were removed and
fixture tables were empty then. This is not the current development data
state; the owner's real account and history now exist and are preserved.
