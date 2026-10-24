# SWON mobile — screen inventory (Phase 0)

Audit for `UI_PLANNING.md`. **No UI files were modified to produce this document.**

## Repository / build facts

| Item | Value |
| --- | --- |
| Repo root | `C:\Users\kathi\WorkBridge` |
| App | `Mobile App/` (Expo / React Native) |
| Branch / HEAD | `main` / `fc3ebff2210ab41384b1082db9f4d3f6b154320a` |
| Uncommitted work | 299 entries **pre-existing and preserved** (see `GIT-INFO.txt` in the backup) |
| Expo | `~57.0.27` |
| React Native | `0.86.3` |
| expo-router | `~57.0.25` |
| reanimated | `4.5.1` |
| New architecture / Hermes / edge-to-edge | all **enabled** (`android/gradle.properties`) |
| Navigation | expo-router file routes (`src/app/**`), role-aware bottom tabs |
| RTL / localisation | `src/i18n/strings.ts` (en) + `src/i18n/ta.ts` (Tamil) |
| Tests present | `src/lib/__tests__/mapRegion.test.ts`, `msg91.test.ts`, `msg91-unconfigured.test.ts`, `src/store/__tests__/session.test.ts` |
| Command scripts | `npx tsc --noEmit`, `npx expo lint` (per `Mobile App/AGENTS.md`) |

### Reference materials status
- `Documentation/Current-App-UI-Prototype.html` — **present** (82 KB interactive prototype of the current UI).
- **Ziggers reference screenshots — NOT PRESENT in the repository.** The product owner did not supply image files with the approval. Consequence, recorded per plan §3.8: the remodel follows the **plan's §4.3 pattern list** ("layout inspiration to apply") and the prototype's structure, rather than reproducing a specific competitor screen. If the images are supplied later, layouts should be re-checked against them.

### Theme (source of truth: `src/constants/theme.ts`)
Plan §4.1 listed the prototype tokens; **verified against the runtime theme — they match**: primary `#0F766E`, primaryDark `#115E59`, primaryDeep `#0B4540`, primaryLight `#CCFBF1`, tint `#EFFCF9`, canvas `#F6F3EC`, card `#FFFFFF`, line `#EFEAE0`, border `#E4DDD0`, text `#10201E`, muted `#4F5F5C`, success `#15803D`, warning `#B45309`, danger `#B91C1C`, info `#1D4ED8`. Scales also verified: `Spacing`, `Radius {sm8 md12 btn14 lg18 xl24 xxl30 pill}`, `Touch.min = 48`, `Elevation`, dark theme present.

### Navigation model (source of truth: `src/components/TabBar.tsx`, `src/app/**/_layout.tsx`)
- Root `_layout.tsx`: server-state + session providers, top-level navigator.
- `index.tsx`: entry router — no token → `/login`; no role → `/role`; else role home.
- Worker tabs (5): Home `/worker` · Explore `/jobs` · Work `/attendance` · Earnings `/earnings` · Profile `/worker/profile`.
- Host tabs (5): Home `/employer` · Opportunities `/employer/jobs` · Workers `/employer/workers` · Payments `/employer/payments` · Profile `/employer/profile`.

### Shared UI surfaces (candidates for Phase 1)
`screen.tsx` (Screen container/header, `Button`), `ui.tsx` (primitives), `feedback.tsx` (empty/error/loading states), `inputs.tsx` (fields), `MultiSelectField.tsx`, `marketplace.tsx`, `TabBar.tsx`, `wingMotif.tsx`, `brandLogo.tsx`, `kycGate.tsx`, `OfflineBanner.tsx`, `motion.tsx`, `searchRadar.tsx`, `QR.tsx`, `SplashScreen.tsx`, `LocationPicker.tsx`, `LocationMap.tsx` / `.web.tsx`, `OpportunityMapView.tsx` / `.web.tsx`, `constants/theme.ts`, `constants/areaGeo.ts`, `constants/jobPhotos.ts`.

## Route inventory (37 route files)

Status legend: **R** = remodel, **K** = keep (verify only), **D** = dev-only (not production UI).

| # | Route | Role | File | Purpose (from source) | Decision |
| --- | --- | --- | --- | --- | --- |
| 1 | `/` | all | `app/index.tsx` | Entry router: hydrate tokens → `/login`, `/role` or role home | K (no visual surface) |
| 2 | root | all | `app/_layout.tsx` | Providers + top-level navigator | K (structure) |
| 3 | `/login` | public | `app/(auth)/login.tsx` | Phone entry + OTP request, MSG91 widget | R (plan §5A) |
| 4 | `/otp` | public | `app/(auth)/otp.tsx` | OTP verification (6-digit control, resend) | R (plan §5B) |
| 5 | `/role` | public | `app/(auth)/role.tsx` | Role selection — worker / employer (one per account) | R (plan §5C) |
| 6 | `/profile` | public | `app/(auth)/profile.tsx` | Minimal profile + `POST /me/onboarding` (role commit) | R (plan §5C) |
| 7 | auth layout | public | `app/(auth)/_layout.tsx` | Auth stack | K |
| 8 | `/worker` | worker | `app/worker/index.tsx` | Worker home (greeting, profile/KYC prompt, quick actions, nearby jobs) | R (plan §5D) |
| 9 | `/jobs` | worker | `app/jobs.tsx` | Job discovery: filters/chips, cards, empty/error | R (plan §5E) |
| 10 | `/job/[publicId]` | worker | `app/job/[publicId].tsx` | Job detail + apply | R (plan §5F) |
| 11 | `/applications` | worker | `app/applications.tsx` | My applications ("ACTIVITY"): filter chips + cards | R (plan §5G) |
| 12 | `/attendance` | worker | `app/attendance.tsx` | My Work / attendance: live shift block, check-in/out, proof | R (plan §5H) |
| 13 | `/event-attendance/[publicId]` | worker (manager) | `app/event-attendance/[publicId].tsx` | Event attendance manager (only for designated manager) | R (plan §5O) |
| 14 | `/earnings` | worker | `app/earnings.tsx` | Earnings / payouts: balance, available vs pending, history | R (plan §5I) |
| 15 | `/worker/profile` | worker | `app/worker/profile.tsx` | Profile mgmt (skills/availability/photo) — "Me" | R (plan §5J) |
| 16 | `/offers` | worker | `app/offers.tsx` | Quick-match offers (accept/decline, reason codes) | R (plan §5O) |
| 17 | `/rate` | worker | `app/rate.tsx` | Double-blind rating of a completed job | R (plan §5O) |
| 18 | `/verify` | worker | `app/verify.tsx` | KYC: consent + ID upload, status timeline, retry | R (plan §5O) |
| 19 | `/prefs` | worker | `app/prefs.tsx` | Notification prefs: push/SMS mute + quiet hours | R (plan §5M) |
| 20 | `/inbox` | all | `app/inbox.tsx` | Notification inbox (unread-first, mark-all-read) | R (plan §5O) |
| 21 | `/complaints` | all | `app/complaints.tsx` | Complaints: list + timelines, file, reply | R (plan §5O) |
| 22 | `/employer` | employer | `app/employer/index.tsx` | Host home ("workforce today" hero, seats, action tiles) | R (plan §5D-equiv) |
| 23 | `/employer/jobs` | employer | `app/employer/jobs.tsx` | My opportunities: filter chips + cards + "New" | R (plan §5E-equiv) |
| 24 | `/employer/post` | employer | `app/employer/post.tsx` | Post a job (RHF form; category/area/skills) | R (plan §5K-equiv) |
| 25 | `/employer/workers` | employer | `app/employer/workers.tsx` | Workers tab: crew aggregated across jobs | R (plan §5J-equiv) |
| 26 | `/employer/quickhire` | employer | `app/employer/quickhire.tsx` | Quick Hire hub (reuses existing endpoints) | R (plan §5O) |
| 27 | `/employer/quickmatch/[publicId]` | employer | `app/employer/quickmatch/[publicId].tsx` | Quick-match invites for a job | R (plan §5O) |
| 28 | `/employer/queue/[publicId]` | employer | `app/employer/queue/[publicId].tsx` | Application queue + crew tabs for a job | R (plan §5G-equiv) |
| 29 | `/employer/candidates/[publicId]` | employer | `app/employer/candidates/[publicId].tsx` | Server-scored candidates (match ring) | R (plan §5O) |
| 30 | `/employer/attendance/[publicId]` | employer | `app/employer/attendance/[publicId].tsx` | Attendance + token TTL ring + QR | R (plan §5H-equiv) |
| 31 | `/employer/earnings/[publicId]` | employer | `app/employer/earnings/[publicId].tsx` | Earnings/approval detail (money hero, approve) | R (plan §5I-equiv) |
| 32 | `/employer/payments` | employer | `app/employer/payments.tsx` | Payments: ready-to-approve money hero + rows | R (plan §5I) |
| 33 | `/employer/profile` | employer | `app/employer/profile.tsx` | Host "Me": profile header, TrustScore, bars | R (plan §5J) |
| 34 | employer layout | employer | `app/employer/_layout.tsx` | Host tabs | K |
| 35 | worker layout | worker | `app/worker/_layout.tsx` | Worker tabs | K |
| 36 | `/dev` | dev | `app/dev.tsx` | TEMPORARY dev hub — not a production surface | D (untouched) |
| 37 | `/design-kit` | dev | `app/design-kit.tsx` | Token/component gallery (U2) — review aid | D (kept; useful for review) |

## Baseline screenshots

Captured on the emulator (`emulator-5554`, production build) before any UI edit.

| Screen | Status |
| --- | --- |
| `/login` | see `screenshots/before/` |
| `/otp` | see `screenshots/before/` |
| `/role` | see `screenshots/before/` |
| `/profile` (worker minimal profile) | see `screenshots/before/` |
| Worker tabs + host tabs + detail routes | captured per phase (entering each screen is the phase's own first step); unreachable screens are listed with the reason in `implementation-report.md` |

## Open items carried into the plan (non-UI, no silent change)

1. **Host RAM 7.2 GB / ~1 GB free** → release packaging OOM'd (`java.lang.OutOfMemoryError: Java heap space` in `ApkFlinger`). Mitigation applied: `android/gradle.properties` heap raised to `-Xmx3072m -XX:MaxMetaspaceSize=768m` (documented inline); **stop the emulator before release builds**. No app behaviour changed.
2. **Field-of-work data gap** — 37 skills, 0 linked to a category in production, so the (already-shipped) category grouping in the picker renders flat. Awaiting owner decision.
3. **Work-type wording** — "Daily wage" / "Contract / shift" shipped; owner confirmation pending.
