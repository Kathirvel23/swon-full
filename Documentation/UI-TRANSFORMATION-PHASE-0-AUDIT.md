# SWON UI Transformation — Phase 0: Existing UI Audit

**Scope:** `C:\Users\kathi\WorkBridge\Mobile App` (Expo / React Native client)
**Type:** READ-ONLY audit. No file in the app, backend or admin was modified. This document is the only artifact produced.
**Date:** 2026-11-02
**Baseline commit:** `d9f178e` (working tree already had unrelated dirty files before this audit; none were touched)
**Approved target:** Navy + Mint, minimal/professional, shared component library, role-specific layouts.

**How to read this document.** Every number here was extracted from the code by command, not recalled. `[MEASURED]` = computed from source or a contrast calculation. `[OPINION]` = judgement. `[DEBT]` = a defect with evidence attached (count, ratio or file). A separate functional audit already exists (`Documentation/SWON-FRONTEND-AUDIT.md`, 359 lines) — it answers "does it work"; this one answers "how is it built and how does it look".

**Verification limits.** No physical device or emulator was attached. Nothing was rendered, screenshot or clicked. Every statement about appearance is derived from style code and measured colour ratios. Where the device would disagree with the code, the device is right.

---

## 0. Headline findings

| # | Finding | Evidence |
|---|---|---|
| 1 | **The palette is not navy — it is teal/pine.** Approved Navy + Mint is a *token remap*, not a component rewrite. | `theme.ts` `primary #0F766E`, `primaryDeep #0B4540`, `primary Dark #115E59`, `primaryLight #CCFBF1` |
| 2 | **50 of 63 `.tsx` files reference the brand tokens**, but only **9 colour literals** exist outside `theme.ts` — so a palette change propagates automatically and cheaply. | token grep + hex census |
| 3 | **The design system already exists and is already used.** 65 runtime component exports, 23 files, `Theme/Spacing/Radius/TypeScale/Motion/Elevation` all present. This is a *consolidation* job, not a greenfield build. | `src/components/*`, `src/constants/theme.ts` |
| 4 | **The real problem is duplication, not absence.** 4 section-heading implementations, 5 status-pill implementations, 3 identical money-row copies, 6 copies of `rupees()`. | local-component census §3 |
| 5 | **`EmptyState` and `SegmentedTabs` are exported and never rendered** — zero screens use them, so every screen hand-rolls its own "nothing here" state. | grep: 0 files |
| 6 | **No screen has pull-to-refresh. No screen uses the dark palette.** `RefreshControl` = 0 hits, `useColorScheme` = 0 hits. | grep |
| 7 | **Input borders fail contrast at 1.22:1** (WCAG needs 3:1 for a control edge). This is the single biggest usability defect for outdoor use. | measured §4.1 |
| 8 | **Typography bypasses the scale.** 24 distinct raw font sizes (7→44) against an 8-step `TypeScale`; 56 labels at 11px and 44 at 12px, below the project's own 16px body floor. | census §4.2 |

---

## 1. Project architecture

### 1.1 Entry point and shell

| Layer | File | Notes |
|---|---|---|
| App entry | `package.json` → `"main": "expo-router/entry"` | Expo Router file-based routing |
| Root layout | `src/app/_layout.tsx` (124 lines) | `QueryClientProvider` → `LocaleProvider` → `SafeAreaProvider`; `OfflineBanner`; `Stack screenOptions={{ headerShown: false }}`; holds the OS splash until fonts load, then paints `SplashScreen` over the app |
| Boot router | `src/app/index.tsx` (172 lines) | hydrate session → refresh token → `/me` → no token `/login`, no role `/role`, `worker` `/worker`, `employer` `/employer`, else `/dev` |
| Route groups | `(auth)/`, `worker/`, `employer/` | both role groups wrap a role guard: `useRoleGuard('worker' \| 'employer')` → `Redirect` on mismatch |

**Consequence for the redesign:** the shell owns no visible chrome. Every header, tab bar and background is drawn by screen code. That means a redesign of chrome touches `Screen`, `TabBar`, `Screen` consumers — not a navigator config.

### 1.2 Navigation architecture

- **Mechanism:** Expo Router stacks only. All four `_layout.tsx` files set `headerShown: false`. No drawer, no modal navigator, no native tab navigator.
- **Tab bar is a component, not a navigator.** `src/components/TabBar.tsx` (154 lines) renders five `Pressable`s and calls `router.navigate()`. Two configs: `WorkerTabKey = home | explore | work | earnings | profile`, `HostTabKey = home | opportunities | workers | payments | profile`. Role is resolved by `Screen` from the pathname (`pathname.startsWith('/employer') ? 'host' : 'worker'`).
- **Two ways to render the same tab bar** `[DEBT]`: 9 tab screens pass `tab="..."` to `Screen`; `worker/index.tsx:628` renders `<TabBar role="worker" active="home" />` directly. Both work, one is not the documented path.

**Worker flow (verified, every route reachable):**
```
/index → /login → /otp → /role → /profile(role=worker) → /worker
/worker ─┬─ /jobs ──── /job/[publicId] ── apply/know more
         ├─ /attendance ── /event-attendance/[publicId]
         ├─ /earnings ── /payouts
         ├─ /worker/profile ─┬─ /verify, /applications, /offers, /rate,
         │                   ├─ /complaints, /inbox, /prefs
         └─ (from home) /inbox, /offers
```

**Host flow (verified):**
```
/employer ─┬─ /employer/jobs ── /employer/queue/[publicId]
           │                     ├─ /employer/candidates/[publicId]
           │                     ├─ /employer/quickmatch/[publicId]
           │                     ├─ /employer/attendance/[publicId]
           │                     └─ /employer/earnings/[publicId] ── /employer/pay/[publicId]
           ├─ /employer/workers
           ├─ /employer/payments ── /employer/earnings/[publicId]
           ├─ /employer/profile ── /prefs
           └─ /employer/post, /employer/quickhire, /inbox, /complaints, /verify
```

### 1.3 Directory map

| Path | Contents | Lines |
|---|---|---|
| `src/app/` | 39 route files = **33 user-facing screens + 4 layouts + 2 internal** (`dev.tsx`, `design-kit.tsx`) | 18,908 |
| `src/components/` | 24 files, **65 runtime exports + 22 type exports** | 6,779 |
| `src/constants/theme.ts` | the entire token system (355 lines): colour, gradients, type, space, radius, elevation, motion, map style, touch | 355 |
| `src/api/` | typed transport + 17 domain modules (`auth, jobs, applications, matching, attendance, payments, employer, kyc, ratings, staff, complaints, capabilities, client`) | — |
| `src/i18n/` | `strings.ts` 875, `hi.ts` 855, `ta.ts` 866, `active.ts` 26 (Proxy for call sites outside `useT()`) | 2,630 |
| `src/lib/` | `alert, authFlow, dob, geolocation, mapRegion, msg91, useRoleGuard` | — |
| `src/store/session.ts` | zustand session (SecureStore-backed) | 3,604 B |
| `assets/` | `brand/` (wordmark dark + light, icon), `letters/` (SWON slices), `jobs/` (CC work photos + CREDITS.md), `images/`, `intro.mp4` (unused) | — |

### 1.4 Styling architecture — one token file, three styling languages `[DEBT]`

| Style mechanism | Where | Note |
|---|---|---|
| `StyleSheet.create` + tokens | all 63 files | the intended path |
| `StyleSheet.create` + raw numbers | everywhere | 24 font sizes, 14 radii, ad-hoc paddings |
| Inline `style={{...}}` | 5 files, 5 sites (`motion`, `marketplace`, `brandLogo`, `candidates`, `design-kit`) | negligible |
| Local palette aliases | `worker/index.tsx:88` `DASH = { forest, forestDeep, primary, ink, cream, card, mint, muted, border, terracotta, amber, blue }` | all 12 values alias `Colors.light.*`, so no divergent colours — but a **second vocabulary** for the same tokens |

`[DEBT]` Two names for one token means a designer or new engineer reads "cream/mint/ink/terracotta" in the worker home and "background/tint/text/warning" everywhere else, and greps miss half the usage. `DASH` is used ~30 times.

---

## 2. Screen inventory

**Counts:** 39 route files → 4 layouts (`_layout.tsx` root/auth/worker/employer) → 35 screens → 2 internal (`design-kit`, `dev`) → **33 user-facing**.
**Split:** 11 worker-specific, 13 host-specific, 4 auth/onboarding, 4 genuinely shared, 1 boot router.

### 2.1 Worker screens (role-specific)

| Screen | File (lines) | Functionality (from API calls in the file) | Key components | Styling |
|---|---|---|---|---|
| Worker home | `app/worker/index.tsx` (1168) | Greeting hero, search, category shortcuts, profile-completion strip, **wallet** (week total + waiting/paid + 7-day strip), recommended photo rail, offers card, inbox entry | `TabBar` (direct), `SearchBar`, `Skeleton`, `Ionicons`; local `DASH`, `SectionHead`, `HeroBell`, `OffersCard`, `WeekChart` | tokens + `DASH` aliases |
| Explore / discovery | `app/jobs.tsx` (1021) | Map-first feed: `OpportunityMapView`, 3-snap bottom sheet, search over map, filter sheet with active-count badge, client-side filtering | `OpportunityCard`, `SearchBar`, `StatusChip`, `Skeleton`, `Sheet`; local `SelectedCard`, `JobFacts` | tokens, `fullBleed` |
| Job detail | `app/job/[publicId].tsx` (1124) | Hero photo, overlapping summary card, sentence-case sections, facilities icon grid, eligibility pills, sticky CTA + pay, KYC gate | `KycGateSheet` via `useKycGate`, `SeatDots`, `WhiteWingBadge`; local `StatusPill`, `MatchPill` | tokens |
| Work day / attendance | `app/attendance.tsx` (721) | Live-work dark hero, rotating check-in QR + countdown, status record, event-manager entry | `AttendanceQR`, `CountdownRing`, `Timeline`; local `ShiftRing`, `InfoRow` | tokens + `Colors.dark.*` on the dark hero |
| Earnings | `app/earnings.tsx` (529) | Month summary, payment rail, week chart, earning rows, complaint link, payouts entry | `MoneyDisplay`, `Skeleton`; local `PaymentRail`, `WeekChart` | tokens |
| Payouts | `app/payouts.tsx` (105) | Payout list, back button | local `PayoutCard` | tokens |
| My applications | `app/applications.tsx` (398) | Application list, status, KYC flag | `StatusChip`; local `KycFlag` | tokens |
| Offers | `app/offers.tsx` (619) | FlashMatch offers, reason-code chips, accept with KYC gate | `KycGateSheet`; local `FlashRing` | tokens |
| Rate | `app/rate.tsx` (326) | Rating entry, score readout, tags, comment | local `TagChip` | tokens |
| Event attendance | `app/event-attendance/[publicId].tsx` (351) | Worker-side roster for a designated event: date switch, server summary, read-only incentive | local `DAY_CHIPS`, `WorkerRow` | tokens |
| Worker profile | `app/worker/profile.tsx` (906) | Mini profile, **KYC banner**, strength bar, performance metrics, editors in sheets, account rows, sessions, sign out | `ActionRow`, `MetricTile`, `ProgressBar`, `SectionHeading`, `MultiSelectField`, `Dropdown`, `DateField` | tokens — **the only screen using the shared patterns** |

### 2.2 Host screens (role-specific)

| Screen | File (lines) | Functionality | Key components | Styling |
|---|---|---|---|---|
| Host home | `app/employer/index.tsx` (1007) | One aggregate (`/jobs/mine/summary`): workforce hero, attention banners, live opportunities, quick tiles, money, attendance | local `WorkforceHero`, `AttentionRow`, `SeatRow`, `Pay`, `QuickTile`, `SectionHead` | tokens |
| My opportunities | `app/employer/jobs.tsx` (524) | Job list with seat rows, pay, media | local `SeatRow`, `Pay`, `OppMedia` | tokens |
| Team | `app/employer/workers.tsx` (321) | Crew roster, KYC indicator, stats | local `GradientAvatar`, `KycIndicator`, `StatBox` | tokens |
| Payments | `app/employer/payments.tsx` (630) | Three states + hold, timeline, per-job ledger | `Timeline`, `AttentionBanner`; local `EarningRowLine` | tokens |
| Host profile | `app/employer/profile.tsx` (718) | Mini profile, trust ring, account rows, sessions, sign-out | local `BlockTitle`, `SettingsRow`, `Bar` | tokens |
| Post an opportunity | `app/employer/post.tsx` (387) | Create-job form | `Dropdown`, `DateField`; local `Field` | tokens |
| Quick hire | `app/employer/quickhire.tsx` (502) | Search radar over live availability counts | `SearchRadar`; local `Pay`, `CountRow`, `JobRow`, `RADII` | tokens — **16 literal English labels `[DEBT]`** |
| Applicant queue | `app/employer/queue/[publicId].tsx` (774) | Applicant pipeline, actions to match/candidates/attendance | `SearchBar`, `Chip`, `IconButton`; local `ToneTag`, `GradientAvatar`, `KycIndicator`, `StatBox`, `ConflictRow` | tokens |
| Candidates | `app/employer/candidates/[publicId].tsx` (257) | Matched candidate list | local `MatchPlate` | tokens |
| Quick match | `app/employer/quickmatch/[publicId].tsx` (617) | Ranked workers by band, per-row pay/counts | local `BAND_ORDER`, `Field`, `CountRow` | tokens |
| Day attendance | `app/employer/attendance/[publicId].tsx` (726) | Date chips, presence card, QR, sticky approve footer, QR sheet | `AttendanceQR`; local `ToneTag`, `RosterCard`, `DAY_CHIPS` | tokens |
| Job earnings | `app/employer/earnings/[publicId].tsx` (546) | Money hero, 3 states, external-payment record form, hold state | local `EarningLine` | tokens |
| Record payment | `app/employer/pay/[publicId].tsx` (244) | Capability-gated payment recording | local `Row` | tokens |

### 2.3 Auth / onboarding

| Screen | File (lines) | Functionality | Note |
|---|---|---|---|
| Login | `app/(auth)/login.tsx` (422) | Phone → OTP send; MSG91 widget **or** API OTP depending on build env | photo hero + white card; local `PhoneField`, `WORDMARK` |
| OTP | `app/(auth)/otp.tsx` (630) | 6-digit entry, invisible real input over painted cells, auto-submit | deep-teal field; `WingMotif`; local `VerifyButton` |
| Role select | `app/(auth)/role.tsx` (514) | Two large cards, held role renders disabled, "Request role switch" → complaints | local `WORDMARK` |
| Profile onboarding | `app/(auth)/profile.tsx` (747) | **Worker: one page.** Host: three steps | `Dropdown`, `DateField`, `LocationPicker`; local `StepIndicator`, `SkillChip`, `PillField` |

### 2.4 Shared screens

| Screen | File (lines) | Used by | Functionality |
|---|---|---|---|
| Complaints | `app/complaints.tsx` (357) | worker + host + role-switch | Complaint form, status pills, type chips, deep-links `?linkType=JOB\|EARNING` |
| Inbox | `app/inbox.tsx` (163) | worker + host | Notification list |
| Preferences | `app/prefs.tsx` (187) | worker + host | Language, push toggle |
| Verify (KYC) | `app/verify.tsx` (461) | worker + host home link | Two numbered cards: ID details, three compulsory photos |

**`[DEBT]` Only 4 of 33 screens are shared.** The approved direction ("role-specific screen layouts") is already the de-facto architecture — 24 of 33 screens are role-specific. Good news for the transformation: very little needs un-sharing.

**`[DEBT]` Shared screens have no tab bar and no header back button.** `Screen` renders a back affordance only if the caller passes `headerLeft`. `inbox`, `prefs`, `complaints`, `verify` pass none and carry no tab — they are reachable only from a tab screen and exit only by Android hardware back. On iOS-style UX this is a dead end.

---

## 3. Component inventory

**65 runtime exports + 22 types across 23 files** (6,779 lines).

### 3.1 What exists, and whether it is actually used

| Category | Component | File | Consumers | Verdict |
|---|---|---|---|---|
| **Layout** | `Screen` | `screen.tsx` | 29 files / 36 uses | core — keep, extend |
| | `Card` | `screen.tsx` | 10 files / 35 uses | keep |
| **Buttons** | `Button` (7 variants × 2 sizes, loading/disabled) | `screen.tsx` | 33 files / 96 uses | **strongest primitive** — keep as-is |
| | `IconButton` | `ui.tsx` | 2 files | under-used |
| **Inputs** | `SearchBar` | `ui.tsx` | 3 real screens | keep |
| | `TextField` | `ui.tsx` | 3 files | overlaps raw `TextInput` (16 sites) `[DEBT]` |
| | `Dropdown`, `DateField` | `inputs.tsx` | 3 files | keep |
| | `MultiSelectField` | `MultiSelectField.tsx` | 1 file | keep |
| | `LocationPicker` | `LocationPicker.tsx` | 1 file | keep |
| **Cards / data** | `OpportunityCard` | `marketplace.tsx` | `jobs.tsx` + design-kit only | keep |
| | `MoneyDisplay`, `SeatDots`, `ProgressRing`, `MatchRing`, `TrustScore`, `WhiteWingBadge`, `FormationAvatars`, `AttentionBanner` | `marketplace.tsx` | 1–9 files each | keep |
| **Badges** | `StatusChip` | `ui.tsx` | 13 files / 15 uses | **should be the only status pill** |
| | `Chip`, `CategoryShortcut`, `Avatar` | `ui.tsx` | 11 / 1 / 5 files | keep |
| | `VerificationBadge` | `verification-badge.tsx` | 2 files | keep |
| **Navigation** | `TabBar`, `tabBarConfig` | `TabBar.tsx` | `Screen` + worker home | keep |
| **Overlays** | `Sheet` | `feedback.tsx` | 5 files | keep |
| | `Toast`, `useToastTimer` | `feedback.tsx` | 1 file | under-used |
| | `KycGateSheet` + `useKycGate` | `kycGate.tsx` | 2 screens | keep |
| **State** | `Skeleton`, `SkeletonLines` | `motion.tsx` | 7 files / 28 uses | good coverage |
| | `Enter`, `useReducedMotion` | `motion.tsx` | 8 files / 12 uses | keep |
| | `EmptyState` | `patterns.tsx` | **0 renders** | `[DEBT]` dead |
| | `OfflineBanner` | `OfflineBanner.tsx` | 1 (root) | keep |
| **Misc** | `SectionHeading`, `ActionRow`, `ProgressBar`, `MetricTile`, `SegmentedTabs` | `patterns.tsx` | 1 file / **0** / 1 / 1 / **0** | 3 of 5 effectively dead `[DEBT]` |
| | `CountdownRing`, `Timeline`, `EarningsChart` | `feedback.tsx` | 3 / 4 / design-kit only | mixed |
| | `SplashScreen`, `WingMotif`, `BrandLogo`, `AttendanceQR` | own files | 1 / 2 / 0 direct / 2 | keep |

### 3.2 Duplicated components — the core finding

These are re-implementations of primitives that already exist in `src/components/`. Counts are from a definition census of every screen file.

| Concept | Implementations | Evidence | Status |
|---|---|---|---|
| **Section heading** | **4** — `SectionHeading` (`patterns.tsx`), `SectionHead` (`worker/index`), `SectionHead` (`employer/index`), `BlockTitle` (`employer/profile`) | the two `SectionHead`s have **identical prop signatures** `{title, actionLabel?, onAction?}` and identical markup | consolidate → 1 |
| **Status pill** | **5** — `StatusChip` (`ui.tsx`), `StatusPill` (`complaints`), `StatusPill` (`job/[publicId]`), `ToneTag` (`employer/attendance`), `ToneTag` (`employer/queue`) | both `StatusPill`s call `statusColors(status)` and paint `{backgroundColor: bg, borderColor: fg}` — the same thing `StatusChip` does | consolidate → 1 |
| **Money row ("₹X /day")** | **3** — `Pay` in `employer/index`, `employer/jobs`, `employer/quickhire` | **byte-identical** bodies; only the stylesheet variable differs (`s`) | consolidate → 1 |
| **Rupee formatter** | **6** — `employer/index`, `payments`, `pay/[publicId]`, `payouts`, `event-attendance`, and inline in `earnings` | **two behaviours**: `Math.round(paise/100)` in 3 files, raw `(paise/100).toLocaleString()` in 3 → ₹451 vs ₹450.5 for the same value `[DEBT]` | consolidate → 1 |
| **Day label formatter** | **2** — `employer/attendance/[publicId]`, `event-attendance/[publicId]` | same `dayLabel(iso)` helper | consolidate → 1 |
| **Week chart** | **2** — `WeekChart` in `earnings`, `worker/index` | separate implementations of the same 7-bar strip | consolidate → 1 |
| **Gradient avatar** | **2** — `GradientAvatar` in `employer/queue`, `employer/workers` | same component name, two copies | consolidate → 1 |
| **KYC indicator** | **3** — `KycIndicator` ×2 (`queue`, `workers`), `KycFlag` (`applications`) + `VerificationBadge` + `KycGateSheet` | five different visual languages for one concept | consolidate → 2 (badge + gate) |
| **Stat box / metric tile** | **2** — `StatBox` ×2 (`queue`, `workers`) + unused `MetricTile` | shared primitive exists and is used by 1 screen | consolidate → 1 |
| **Count row** | **2** — `CountRow` in `quickhire`, `quickmatch` | same | consolidate → 1 |
| **Seat row** | **2** — `SeatRow` in `employer/index`, `employer/jobs` | same | consolidate → 1 |
| **Earning row** | **2** — `EarningRowLine` (`payments`), `EarningLine` (`earnings/[publicId]`) | same | consolidate → 1 |
| **Form field wrapper** | **2** — `Field` in `post`, `quickmatch` + `TextField` (`ui.tsx`) | 3 patterns for a labelled input | consolidate → 1 |
| **Date chip row** | **2** — `DAY_CHIPS` in `employer/attendance`, `event-attendance` | same | consolidate → 1 |
| **Wordmark sizing** | **3** — `WORDMARK` + `WORD_ASPECT` in `login`, `otp`, `role` | same logo constants triplicated | consolidate → `BrandLogo` |
| **Raw `TextInput`** | **16 sites** in 12 screens | bypasses `TextField`/`SearchBar`; placeholder colours and focus rings differ per site | consolidate |
| **Bottom "Back" button** | **~16 screens** append `<Button label="Back">` at the end of the scroll body | `applications, attendance, earnings, employer/jobs, employer/earnings, employer/pay, employer/post, employer/profile, employer/queue, quickhire, quickmatch, candidates, event-attendance, offers, payouts, prefs` — user must scroll to the bottom to leave a detail screen `[DEBT]` | replace with header back |

**Estimated effect:** removing the duplicates above deletes roughly 600–900 lines of component code without changing a single API call.

### 3.3 Loading / empty / error coverage

| State | Mechanism available | Actual coverage |
|---|---|---|
| Loading (list) | `Skeleton`, `SkeletonLines` | 7 screens (`worker/index` 10 uses, `employer/index`, `payments`, `workers`, `job`, `jobs`, `applications`, `earnings`) |
| Loading (single value) | `ActivityIndicator` | only 5 screens: `index`, `employer/index`, `employer/pay`, `payouts`, `verify` — the rest render stale `undefined` or zeros |
| Empty | `EmptyState` exists | **0 screens use it**; empties are hand-written text or simply nothing |
| Error | per-screen inline blocks | present everywhere (err references 3–19 per screen) but with **no shared component** — each screen invents its own box |
| Offline | `OfflineBanner` | wired once at root, good |
| Pull-to-refresh | `RefreshControl` | **0 screens** `[DEBT]` |

`[DEBT]` A worker landing on Payments or Offers during a slow network sees no spinner and no skeleton — the number simply is not there yet. This is the most likely "app feels broken" complaint.

---

## 4. Design audit

### 4.1 Colour

**Token file:** `src/constants/theme.ts` — single source of truth, two modes.

| Role | Light value | What it actually is |
|---|---|---|
| `background` | `#F6F3EC` | warm cream canvas |
| `card` | `#FFFFFF` | white |
| `text` | `#10201E` | near-black pine |
| `textMuted` | `#4F5F5C` | slate-green |
| `primary` | `#0F766E` | **teal-700** |
| `primaryDark` | `#115E59` | **teal-800** |
| `primaryDeep` | `#0B4540` | **deep pine** — splash, OTP, boot cover |
| `primaryLight` | `#CCFBF1` | **mint-100** |
| `tint` | `#E6F5F1` | very pale mint |
| `border` / `line` | `#E4DDD0` / `#ECE7DB` | warm hairlines |
| accents | `orange #C2762B`, `amber #B45309`, `yellow #FDE047`, `coral #B91C1C`, `green #15803D`, `sage #B9D4B5`, `blue #1D4ED8`, `lavender #6D5FA3` | 8 named accents |

**So: the current brand is Teal + Mint, on a warm cream canvas. The approved direction is Navy + Mint.** Mint (`#CCFBF1` / `#E6F5F1`) already matches; navy does not exist anywhere in the palette.

**Hardcoded colours outside `theme.ts` — 19 hits, of which 9 are real values:**

| File:line | Value | Why it matters |
|---|---|---|
| `components/SplashScreen.tsx:250-252` | `#CCFBF1` ×3 | SVG gradient stops of the mint halo — will not follow a token change |
| `components/verification-badge.tsx:24-26` | `#EAFBF4`, `#FFE9A8`, `#F2EDE2` + 3 rgba | badge colours bypass the token system |
| `app/worker/profile.tsx:695-696, 707` | `#FFFFFF` ×2, `#7C4A06` | KYC card icons + sub-copy |

Remaining hits are inside comments. **This is a clean codebase by token discipline** — the stated target of "zero hex outside theme.ts" is 9 values away, all in 3 files.

**Native surfaces that are also teal and must move with the palette:**

| File | Key | Current |
|---|---|---|
| `android/app/src/main/res/values/colors.xml` | `splashscreen_background` | `#0B4540` |
| `android/app/src/main/res/values/styles.xml` | `android:windowBackground`, `windowSplashScreenBackground` | `@color/splashscreen_background` |
| `app.json` | `expo-splash-screen.backgroundColor` | `#0B4540` |
| `splash-zoom-preview.html` | preview field | teal (the owner judges motion from this file) |

`[DEBT]` Token collisions: `backgroundSelected`, `tint` and `sageSurface` are all `#E6F5F1` (3 names, 1 colour); `backgroundElement` = `card`; `textSecondary` = `textMuted`. These legacy aliases make the token file read as larger and more expressive than it is.

#### Measured contrast (WCAG 2.1, computed from the real hex pairs)

| Pair | Ratio | Min | Verdict |
|---|---|---|---|
| Body text on canvas | 15.19 | 4.5 | PASS |
| Body text on card | 16.84 | 4.5 | PASS |
| Muted text on canvas | 6.07 | 4.5 | PASS |
| Muted text on card | 6.72 | 4.5 | PASS |
| Primary text on card | 5.47 | 4.5 | PASS |
| Primary text on canvas | 4.94 | 4.5 | PASS |
| White on `primary` (main button) | 5.47 | 4.5 | PASS |
| White on `primaryDark` | 7.58 | 4.5 | PASS |
| White on `primaryDeep` (headers) | 10.83 | 4.5 | PASS |
| `primaryDark` on `primaryLight` (active tab) | 6.73 | 4.5 | PASS |
| Primary on `tint` | 4.87 | 4.5 | PASS |
| Success / Warning / Danger / Info on card | 5.02 / 5.02 / 6.47 / 6.70 | 4.5 | PASS |
| Lavender on card | 5.50 | 4.5 | PASS |
| **Yellow `#FDE047` on card** | **1.32** | 4.5 | **FAIL** |
| **Orange `#C2762B` on card** | **3.55** | 4.5 | **FAIL** |
| **White on `disabledBg #C9CFC7`** | **1.59** | 4.5 | **FAIL** |
| **Input border on canvas** | **1.22** | 3.0 | **FAIL** |
| Hairline on card (decorative) | 1.23 | 3.0 | FAIL (acceptable for a divider) |
| **Skeleton vs card** | **1.28** | 3.0 | **FAIL** — skeleton is effectively invisible |

**Status chip pairs** (all measured): every pair passes 4.5 except `ACTIVE`/`HIRED` = `#15803D` on `#E6F4EA` at **4.42** — a hair under.

**Three failures that matter in the field:**
1. **Input border 1.22:1.** Inputs read as "no field here" in sunlight on a cream canvas. This is the top visual defect before any redesign.
2. **Not-disabled-looking disabled buttons** (white on `#C9CFC7` = 1.59) — the disabled state is nearly invisible, so users tap dead controls.
3. **Skeleton at 1.28 against white** — the loading placeholders the team built are not perceivable, which is why loading still reads as "blank".

### 4.2 Typography

- **Families (loaded once at root):** `BricolageGrotesque` 600/800 (display), `Manrope` 400/600/700/800 (body), `NotoSansTamil` 500/700, `NotoSansDevanagari` 500/700. Good discipline: 3 families, script coverage included, legacy aliases (`sans`, `serif`) point at Manrope so nothing breaks.
- **Scale exists:** `TypeScale` — caption 12/16, bodySm 14/20, body 16/24, titleSm 18/24, title 22/28, display 30/36, heroAmount 34/40, mega 44/48.
- **Scale is bypassed:** 24 distinct raw `fontSize` values in use — 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 28, 29, 30, 34, 40, 44.
- **Distribution of the small end:** 56 labels at **11px**, 44 at **12px**, 31 at **13px**, 20 at **17px**, 15 at **15px**. `TypeScale` usage: caption 162, bodySm 124, body 49, titleSm 18, title 4, display 2.
- `[DEBT]` The project's own rule is a **16px body floor for outdoor readability**; the two most common sizes (11px, 12px) are below it. Chip labels, tab labels (`TabBar` uses 11px) and meta rows all sit under the floor.
- `[DEBT]` **`fontWeight` is used 65 times** (`'700'` ×28, `'800'` ×23, `'600'` ×13, `'900'` ×1) alongside `fontFamily: Fonts.bodySemi/bodyBold/bodyExtra` (325 occurrences). On Android, a bold weight on a bundled custom family can synthesise and render unevenly; the two mechanisms fight.

### 4.3 Icons

- **One library only:** `@expo/vector-icons` → **Ionicons, 131 uses**. No mixing, no custom image icons for UI. `expo-symbols` is installed and **unused**.
- `[DEBT]` **No icon size scale:** 12 distinct sizes in use — 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 30, 44. The two most common (18, 16) differ by 2px with no semantic meaning.
- Icon colour is almost always a token; 3 icon tiles use hardcoded white backgrounds (`worker/profile.tsx`).
- **Imagery:** `assets/jobs/` holds CC-licensed work photos with a `CREDITS.md`; **`warehouse.jpg` carries an Oxfam logo and `delivery.jpg` a Grab logo** — third-party branding inside SWON's UI. Crop or drop before marketing screens.

### 4.4 Spacing, sizing, radii, shadows

- **Spacing:** 4dp grid declared (`Spacing` = 2/4/8/12/16/24/32/64). In practice raw paddings dominate: `paddingHorizontal: 10` ×18, `paddingVertical: 4` ×17, `:3` ×17, `:6` ×12, `:14` ×11, `:9` ×10, `:12` ×6. Many are off-grid (3, 9, 10, 13, 14).
- **Radii:** scale declared (`sm 8, md 12, btn 14, lg 18, xl 24, xxl 30, pill 999`). In practice **14 distinct raw radii**: 2, 3, 4, 5, 8, 9, 11, 12, 18, 20, 24, 29, 30, 36, 999. `borderRadius: 5` ×7 and `36` ×4 are outside the scale entirely.
- **Elevation:** good — `Elevation.card` 66 uses, `lift` 15, `pop` 4, `barTop` 3, `btn` 2, `sheet` 3; only 5 files define a raw `shadowOpacity`. This is the best-disciplined of the four.
- **Touch targets:** `Touch.min = 48` declared, `hitSlop` used 13 times, `TabBar` items `minHeight: 48`. But many `Pressable` chips are ~32–36px with no hitSlop `[DEBT]`.

### 4.5 Navigation consistency

| Aspect | State |
|---|---|
| Mechanism | consistent — expo-router stacks, `headerShown: false` |
| Tab bar | consistent visually, **2 render paths** (via `Screen tab=`, or direct `<TabBar>`) |
| Back navigation | **inconsistent** — header chevron (`job/[publicId]`, `employer/queue`, `quickmatch`), bottom ghost `Button` (~16 screens), or nothing (`inbox`, `prefs`, `complaints`, `verify`) |
| Active tab | consistent — `TabKey` union, `router.navigate` |
| Headers | consistent — all `Screen`-owned, brand-filled, `title` from i18n |
| Deep links | `?linkType=`/`?linkPublicId=` used ad-hoc in complaints only |

### 4.6 Light / dark theme

`useColorScheme` is **never called** anywhere in the app. `Colors.dark` (a full second palette, 30 status pairs included) is defined in `theme.ts` and read only by:
- `design-kit.tsx` (a swatch gallery), and
- 3 accent reads in `attendance.tsx` (`Colors.dark.success` = `#4ADE80`) used as a *bright green on a dark hero block inside a light screen*.

`[DEBT]` So: **dark mode is designed but not implemented.** It is also the wrong shape for a switch — 3 screens use dark values as accents on intentionally-dark blocks. A real theme switch means every screen must stop reading `Colors.light` directly (currently 300+ call sites). **Recommendation: navy-and-mint is a light-only product; park dark mode explicitly rather than shipping a half-switch.**

### 4.7 Localisation (affects every screen's layout)

- 3 locales, near-equal size (875 / 855 / 866 lines) — real coverage, not a stub.
- `activeMessages` Proxy means `en.` at a call site is **not** hardcoded English — it is the live locale. Do not treat it as debt.
- **Real hardcoded English**, by literal-label count: `quickhire` **16**, `event-attendance` **10**, `employer/index` **9**, `employer/attendance` **6**, `job/[publicId]` **5**, `quickmatch` **5**, `dev` 3, `employer/profile` 2, `queue` 2 (plus `design-kit` 23, internal).
- `[DEBT]` Tamil runs ~30% longer than English; with 11px labels and fixed-height pills, the longest labels will clip. Any new component must be tested at `ta` length, not `en`.

---

## 5. Quality assessment

### 5.1 Inconsistent patterns (ranked by user impact)

| # | Issue | Evidence | Impact |
|---|---|---|---|
| 1 | Input border below 3:1 | 1.22 measured | fields look absent outdoors |
| 2 | Money formatting disagrees between screens | 2 rounding behaviours, 6 copies | same value shows as ₹451 / ₹450.5 |
| 3 | No loading state on most screens | `ActivityIndicator` in 5 of 33; skeleton invisible at 1.28 | "app is broken" on slow networks |
| 4 | No empty state anywhere | `EmptyState` 0 renders | blank screens with no explanation |
| 5 | Back button at page bottom | ~16 screens | user must scroll to leave |
| 6 | No pull-to-refresh | `RefreshControl` 0 | stale data with no recovery |
| 7 | 24 raw type sizes, mostly 11–12px | census | cramped, inconsistent rhythm, worse in Tamil |
| 8 | 14 raw radii, 6 off-scale | census | cards look subtly uneven next to each other |
| 9 | Duplicate primitives (4 headings, 5 pills, 3 pay rows) | §3.2 | every future change must be made 3–5 times — the main *engineering* risk |
| 10 | 5 different KYC/verification visuals | §3.2 | the badge loses meaning |
| 11 | Hardcoded English in quickhire / event-attendance / host home | 16 / 10 / 9 | a Tamil user sees English mid-flow |
| 12 | Third-party logos in bundled photos | Oxfam (warehouse), Grab (delivery) | legal/brand risk on any marketing surface |

### 5.2 Accessibility

- **Positives:** 107 `accessibilityLabel`s across screens, `accessibilityRole` on headers/tabs, `accessibilityState` on tabs, `useReducedMotion` respected in motion, `Touch.min = 48` defined, offline banner announced.
- **Gaps:** 7 user-facing screens have **zero** `accessibilityLabel` (`employer/candidates`, `employer/pay`, `inbox`, `payouts`, `index`, `candidates`); 131 icons are mostly decorative without `accessibilityElementsHidden`; disabled state fails contrast 1.59:1; chip touch targets under 48dp without `hitSlop`; `Images` carry no `alt`/`accessibilityLabel` on the marketing photo rails.

### 5.3 Should be reused (already good — do not rebuild)

`Button` (7 variants, loading, pressed, disabled, elevation), `Screen` (header + scroll + tab + fullBleed), `Card`, `StatusChip` + `statusColors()`, `Sheet`, `Skeleton`/`SkeletonLines`, `Enter`/`useReducedMotion`, `OfflineBanner`, `TabBar`, `KycGateSheet`/`useKycGate`, `MoneyDisplay`, `SeatDots`, `OpportunityCard`, `SearchBar`, `Dropdown`/`DateField`, `AttentionBanner`.

### 5.4 Should be refactored or retired

| Target | Action |
|---|---|
| `EmptyState` | adopt it (it exists, it is unused) |
| `SegmentedTabs` | adopt or delete — 0 renders |
| `ProgressBar`, `MetricTile`, `ActionRow`, `SectionHeading` | adopt beyond `worker/profile` |
| `EarningsChart` | adopt in `earnings` or delete |
| `useCountUp` | 0 calls — adopt in the wallet hero or delete |
| `expo-symbols`, `expo-glass-effect` | imported dependency, 0 uses — remove at the next dependency pass |
| `DASH` alias object | delete, use tokens directly |
| Legacy token aliases (`backgroundElement`, `textSecondary`, `sageSurface`) | collapse into one name each |
| Duplicate primitives (§3.2) | 13 consolidations |
| Bottom-of-page `Back` buttons | remove; header back |

---

## 6. Implementation plan

**Guiding constraint from the brief:** preserve API contracts, auth, business logic, navigation *behaviour*. Everything below is surface-only. No screen in stages 1–2 changes a single request, query key, route path or validation rule.

### Stage 1 — Design tokens (Navy + Mint)

**Depends on:** approval of the exact navy hex (nothing in stages 2–4 can be colour-reviewed before this lands).
**Files:** `src/constants/theme.ts` (single file), plus the 9 literals in `SplashScreen.tsx`, `verification-badge.tsx`, `worker/profile.tsx`; native `android/.../colors.xml`, `styles.xml`, `app.json`, `splash-zoom-preview.html`.
**Work:** remap `primary / primaryDark / primaryDeep / primaryLight / tint / status.OPEN|FILLED|ELIGIBLE|APPLIED` + `Gradients.teal|deep|money` + `MapStyle` to navy; keep mint as the accent; raise `border` to ≥3:1 against the canvas; raise `skeleton` to be perceivable; add a disabled-label colour that passes.
**Risk:** **low mechanically, high visually** — 50 of 63 files inherit the change instantly, so a wrong navy is visible everywhere in one build. The 9 literals and the native splash will *not* move on their own and will produce a colour seam on every cold start. The splash preview file must be updated in the same pass or the owner will approve numbers against a teal mock.

### Stage 2 — Shared component library

**Depends on:** Stage 1 (components consume tokens).
**Files:** new/edited `src/components/` only — `patterns.tsx` (adopt `EmptyState`, `SectionHeading`), `ui.tsx` (`StatusChip` absorbs the pill variants), `marketplace.tsx` (add `MoneyRow`, `StatBox`, `SectionHeading` consumers), new `src/lib/format.ts` (`rupees`, `dayLabel`), plus the 13 consolidation edits listed in §3.2.
**Work:** one `rupees()`; one status pill; one section heading; one money row; one form-field wrapper; one header-back affordance inside `Screen`; icon and radius scales added to `theme.ts`; delete `DASH`.
**Risk:** **medium** — the 3 `Pay` copies and 2 `StatusPill` copies are byte-identical, but `SectionHead` differs in a11y (`employer/index` sets `accessibilityRole="header"`, `worker/index` does not) and `rupees` differs in *behaviour*, so picking one changes a displayed number on 3 screens. That is a correctness change, so it needs the owner's yes. Screen files are edited in 13 places — conflicts are likely if another agent is working in this repo at the same time.

### Stage 3 — Worker screens

**Depends on:** Stage 2 complete (redesigning against duplicated primitives recreates the problem).
**Files:** `worker/index.tsx` (1168), `job/[publicId].tsx` (1124), `jobs.tsx` (1021), `worker/profile.tsx` (906), `attendance.tsx` (721), `offers.tsx` (619), `earnings.tsx` (529), `applications.tsx` (398), `event-attendance/[publicId].tsx` (351), `rate.tsx` (326), `payouts.tsx` (105).
**Work:** apply the layout language; restore the 16px body floor; adopt `EmptyState`; add loading/error to the 6 screens that have none; header back; check every text at Tamil length.
**Risk:** **highest of all stages** — `worker/index.tsx` alone is 1168 lines with 5 local sub-components, and `jobs.tsx` is a map + gesture sheet where layout and gesture handling are coupled. Splitting either is a refactor, not a reskin. Budget for extracting sub-components out of these two files *within* Stage 3 rather than fighting them in place.

### Stage 4 — Host screens

**Depends on:** Stage 3 patterns proven (host reuses the same primitives; doing host first means the primitives get validated on the harder screens).
**Files:** `employer/index.tsx` (1007), `queue/[publicId].tsx` (774), `attendance/[publicId].tsx` (726), `profile.tsx` (718), `payments.tsx` (630), `quickmatch/[publicId].tsx` (617), `earnings/[publicId].tsx` (546), `jobs.tsx` (524), `quickhire.tsx` (502), `post.tsx` (387), `workers.tsx` (321), `candidates/[publicId].tsx` (257), `pay/[publicId].tsx` (244).
**Work:** same treatment; plus fix the 16 literal English labels in `quickhire` and 9 in the host home across all three locales, and keep the money-state machine (states A/B/C + hold) visually distinct — these screens carry financial actions.
**Risk:** **high on the money screens** (`payments`, `earnings/`, `pay/`). Every button there records or approves real money. Restyling must not reorder, relabel or re-disable those controls; treat their props as frozen. `quickhire`'s radar animation is driven by a real query state — restyling must not decouple it.

### Stage 5 — Testing and QA

**Depends on:** each stage, incrementally.
**Gates (per stage, not per project):**
1. `npx tsc --noEmit` → 0 errors
2. `npx expo lint` → 0 problems
3. `npx jest` → green (locale parity fails if only one of `strings/hi/ta` gains a key)
4. Contrast re-measure: every new pair ≥4.5 body / ≥3.0 control edge — re-run the same script, do not eyeball
5. Static web export (`npx expo export --platform web`) for a real render at 390×844, per role
6. Device pass: cold start (splash→login seam), worker login, host login, the money screens, Tamil switch
**Risk:** the app cannot be fully verified without a device. Pixel/Navy on-device is the only proof the palette and the native splash agree; a static export will not show the OS-splash hand-off.

### Recommended sequence

```
Stage 1 (tokens)  →  Stage 2 (components)  →  Stage 3 (worker)  →  Stage 4 (host)  →  Stage 5 (gates at every step)
        ▲                    ▲                                                  
   owner approves       owner approves                                        
   the navy hex         the primitives                                       
```

Two owner approval points, both cheap to change: the navy hex (Stage 1) and the consolidated primitives (Stage 2). After Stage 2, changing direction costs screen-by-screen work.

---

## 7. Risks and dependencies

| # | Risk | Severity | Mitigation |
|---|---|---|---|
| 1 | **A palette change is global in one build.** 50 files inherit it; a navy that is too dark or too saturated is visible everywhere at once. | High (visual only) | approve the exact hex on a rendered screen, not a swatch |
| 2 | **Native splash + `app.json` + SVG literals will not follow the token change** → colour seam on every cold start. | High | update `colors.xml`, `styles.xml`, `app.json`, `SplashScreen.tsx` stops, `splash-zoom-preview.html` in the same commit |
| 3 | **Six `rupees()` copies disagree on rounding.** Consolidating silently changes displayed money on 3 screens. | High (correctness) | make the rounding decision explicit and get approval before Stage 2 |
| 4 | **`worker/index.tsx` (1168) and `job/[publicId].tsx` (1124) are too large for a safe reskin.** | High | extract local sub-components first; verify with `tsc` after each extraction |
| 5 | **Multiple agents work in this repo.** A file can change between read and edit. | Medium | re-read the exact region in the same turn as the patch; verify with `tsc` + lint |
| 6 | **Tamil strings are ~30% longer.** Fixed-height pills and 11px labels clip. | Medium | every new component reviewed at `ta` length |
| 7 | **Money screens** (`payments`, `earnings/`, `pay/`, `attendance/`) mutate real records. | High | freeze props, handlers, ordering and disabled logic; surface-only diffs |
| 8 | **Dark mode is half-built** — adopting navy makes the unused `Colors.dark` palette look like an oversight. | Low | decide explicitly: park it, or delete it; do not ship a switch |
| 9 | **Third-party logos** in `assets/jobs/warehouse.jpg` (Oxfam) and `delivery.jpg` (Grab). | Medium (legal) | crop or replace before those photos appear on marketing surfaces |
| 10 | `expo-symbols` / `expo-glass-effect` unused dependencies. | Low | remove in a dependency pass, not during a reskin |

**Dependencies to confirm before Stage 1 starts:**
- the exact navy hex (and whether "Navy" means a deep blue-black surface like `#0B1B33` or a mid navy like `#1E3A5F` — these produce opposite brands)
- whether the warm cream canvas `#F6F3EC` stays or becomes a cool neutral (navy + warm cream is a deliberate contrast; navy + white is a different product)
- whether mint remains an accent only or becomes a fill for primary buttons (mint fills need dark text, which changes `Button`'s `onPrimary`)
- whether the 16px body floor and 48dp touch minimum are still hard rules

---

## 8. What a Phase 1 should not do

- Do not rebuild `Button`, `Screen`, `Card`, `Sheet`, `Skeleton`, `TabBar` — they are the strongest code in the app and already token-driven.
- Do not touch `src/api/`, `src/store/session.ts`, `src/lib/useRoleGuard.ts`, route paths or query keys. The audit found no screen whose appearance is entangled with its data contract.
- Do not "fix" `en.` reads — `activeMessages` is a live-locale Proxy, not hardcoded English.
- Do not delete `Colors.dark` during the navy pass; it is referenced by `design-kit.tsx` and 3 accent reads and will fail `tsc`.
- Do not generate a new logo or wordmark. The approved artwork is `assets/brand/swon-wordmark-light.png` and the sliced `assets/letters/`.

---

**Status: audit complete. No files modified. Awaiting approval before any code change.**
