# SWON — UI Redesign Discovery Audit

**Date:** 2026-10-20
**Mode:** READ-ONLY. No source, theme, asset, dependency, config, test, database or env file was modified. This report is the only artefact.
**Visual inspection:** **not possible** — no emulator/device is attached (`adb devices` empty). Everything below is from source inspection unless marked otherwise. Screenshots were **not** captured.

Legend: **VERIFIED** = read in source/config · **INFERRED** = follows from code but not rendered · **RECOMMENDATION** = proposal only.

---

## A. Repository and UI architecture

| Item | Value | Evidence |
|---|---|---|
| Framework | Expo **~57.0.27**, React **19.2.3**, React Native **0.86.3** | `Mobile App/package.json` |
| Routing | expo-router **~57.0.25**, file-based routes under `src/app/` | `app.json` → `"plugins": ["expo-router"]`; route tree |
| Navigation | Role groups `(auth)`, `worker`, `employer`; Stack layouts (`_layout.tsx`) with **custom 5-tab bar** rendered by `Screen` when `tab` is passed | `src/app/_layout.tsx`, `src/app/worker/_layout.tsx`, `src/app/employer/_layout.tsx`, `src/components/TabBar.tsx` |
| Header | `Screen` renders a **teal gradient topbar** (`Gradients.teal`) with a wing motif, 24dp bottom radius | `src/components/screen.tsx:41-124` |
| Theme | `src/constants/theme.ts` — `Colors.light` / `Colors.dark`, `Fonts`, `Spacing`, `Radius`, `TypeScale`, `Elevation`, `Gradients`, `Touch`, `BottomTabInset`, `MaxContentWidth` | `theme.ts:21-328` |
| Fonts | Bricolage Grotesque (display 600/800) + Manrope (body 400/600/700/800), bundled via `@expo-google-fonts/*` | `package.json`; `src/app/_layout.tsx` `useFonts` |
| Icons | **Ionicons** via `@expo/vector-icons` (outline + filled pairs in the tab bar) | `TabBar.tsx`, screens |
| State | Zustand (session) + TanStack Query (server state) | `src/store/session.ts`, `app/_layout.tsx` |
| Animation | react-native-reanimated **4.5.1**, `Enter`, `useCountUp`, skeletons | `src/components/motion.tsx` |
| Gestures | react-native-gesture-handler **~2.32.0** | `package.json` |
| Maps | react-native-maps **1.27.2** + web fallback | `src/components/OpportunityMapView.tsx`, `LocationMap.tsx` |
| Charts | In-house SVG/Views (`EarningsChart`, `Charts.tsx` in Admin) | `components/feedback.tsx` |
| Localization | `LocaleProvider` + `useT()`; `en`/`ta`/`hi`; SecureStore key `wb.locale`; device detection + English merge fallback | `src/i18n/index.tsx` |
| Docs | `Documentation/UI_UX_DESIGN.md`, `UI_PLANNING.md`, `UI_IMPLEMENTATION_PLAN.md`, `screen-inventory.md`, `BRANDING.md`, prototypes (`UI_PROTOTYPE.html`, `Current-App-UI-Prototype.html`) | `Documentation/` |

**Role routing:** `Screen` derives the tab role from the pathname (`/employer…` → host, else worker) — `screen.tsx:71`.

---

## B. Complete route / screen inventory (35 routes)

| # | Route | File | Role | Parent | Main sections (source order) | Primary APIs | Translation | Notes / known issues |
|---|---|---|---|---|---|---|---|---|
| 1 | `/` | `app/index.tsx` | Shared | Root stack | Hydration gate → route by role | `/me` | `en` direct | Admin role routes to `/dev` (now gated in release) |
| 2 | `/login` | `(auth)/login.tsx` | Shared | Auth stack | Artwork → wordmark → hero → card (field, CTA, legal) | `/auth/otp/request`, MSG91 widget | `useT` | Keyboard fix + redesign applied; no device verification |
| 3 | `/otp` | `(auth)/otp.tsx` | Shared | Auth stack | OTP boxes, resend timer, verify | `/auth/otp/verify`, `/auth/msg91/verify` | `useT` | — |
| 4 | `/role` | `(auth)/role.tsx` | Shared | Auth stack | Two role cards | — | `useT` | — |
| 5 | `/profile` (onboarding) | `(auth)/profile.tsx` | Shared | Auth stack | Role-specific minimal profile + location picker | `/me/onboarding`, `/catalog` | `useT` | — |
| 6 | `/worker` | `worker/index.tsx` | Worker | Worker stack | Full-bleed hero (avatar, greeting, bell, location), search pill, category tiles, FlashMatch strip, section heads, recommended rail, nearby cards, week earnings chart, profile card, shortcuts | `/jobs`, `/quick-match`, `/earnings`, notifications | `en` direct | Custom hero (does not use `Screen`) — one-off styles |
| 7 | `/jobs` | `jobs.tsx` | Worker | Root stack | Map stage + draggable 3-state sheet (prompt → filters/list → expanded list), filters/sort | `/jobs` | `en` direct | Map + sheet are custom; web falls back to list |
| 8 | `/job/[publicId]` | `job/[publicId].tsx` | Worker | Root stack | Hero/status, pay, dates/shift, location, skills, welfare, description, employer, apply CTA | `/jobs/:id`, `/applications` | `en` direct | KYC gate sheet |
| 9 | `/applications` | `applications.tsx` | Worker | Root stack | Tabs/filters, application cards, status | `/applications` | `en` direct | — |
| 10 | `/offers` | `offers.tsx` | Worker | Root stack | Offer cards, countdown, accept/decline | `/quick-match`, `/quick-match/:id/respond` | `en` direct | — |
| 11 | `/attendance` | `attendance.tsx` | Worker | Root stack | Today card, rotating code + countdown, check-in/out, manager events | `/attendance/today`, `/attendance/check`, `/me/event-staff` | `en` direct | QR display only (no camera scanner) |
| 12 | `/event-attendance/[publicId]` | `event-attendance/[publicId].tsx` | Worker (manager) | Root stack | Date list, crew marking, statuses | `/jobs/:id/event-attendance*` | `en` direct | 5 hardcoded strings |
| 13 | `/earnings` | `earnings.tsx` | Worker | Root stack | Month summary, chart, payment history, how-it-works sheet | `/earnings`, `/payments/payouts` | `en` direct | 19 hardcoded strings |
| 14 | `/payouts` | `payouts.tsx` | Worker | Root stack | Payout cards + status/reference | `/payments/payouts` | Hardcoded English | New Phase 1 screen |
| 15 | `/rate` | `rate.tsx` | Worker/Employer | Root stack | Pending ratings, stars, tags, comment | `/ratings/pending`, `/ratings` | `en` direct | — |
| 16 | `/complaints` | `complaints.tsx` | Both | Root stack | Create form, case list, timeline/reply | `/complaints*` | `en` direct | — |
| 17 | `/inbox` | `inbox.tsx` | Both | Root stack | Notification list, unread dot, mark all | `/notifications*` | `en` direct | — |
| 18 | `/prefs` | `prefs.tsx` | Both | Root stack | Push/SMS switches, quiet hours | `/me/notification-prefs` | `en` direct | — |
| 19 | `/verify` | `verify.tsx` | Both | Root stack | ID type/number, consent, document upload, submit | `/kyc*` | `en` direct | — |
| 20 | `/worker/profile` | `worker/profile.tsx` | Worker | Worker stack | Performance, edit details, skills/availability sheets, photo, language selector, account, sessions, logout | `/me*` | `useT` (partial) | Only screen with the language selector |
| 21 | `/employer` | `employer/index.tsx` | Employer | Employer stack | Workforce-today hero, attention banners, opportunity cards, today's formation, quick actions, profile card | `/jobs/mine`, `/attendance/roster`, `/earnings` | `en` direct | 10 hardcoded strings |
| 22 | `/employer/jobs` | `employer/jobs.tsx` | Employer | Employer stack | Job cards with status/seats, publish/delete/cancel | `/jobs/mine`, publish/cancel/delete | `en` direct | No edit action |
| 23 | `/employer/post` | `employer/post.tsx` | Employer | Employer stack | Form cards: basics, pay, skills, welfare, dates | `/jobs`, publish, catalog | `en` direct | — |
| 24 | `/employer/queue/[publicId]` | `employer/queue/[publicId].tsx` | Employer | Employer stack | Applicant list, filters, decision sheet, release | queue/decision/roster | `en` direct | — |
| 25 | `/employer/candidates/[publicId]` | `employer/candidates/[publicId].tsx` | Employer | Employer stack | Scored candidates + reason chips | `/matching/jobs/:id/candidates` | `en` direct | — |
| 26 | `/employer/quickmatch/[publicId]` | `employer/quickmatch/[publicId].tsx` | Employer | Employer stack | Wave config, launch, offer status | `/quick-match` | `en` direct | — |
| 27 | `/employer/quickhire` | `employer/quickhire.tsx` | Employer | Employer stack | Job picker, availability radar, counts | `/quick-match/availability` | `en` direct | 9 hardcoded strings |
| 28 | `/employer/workers` | `employer/workers.tsx` | Employer | Employer stack | Hired workers aggregated across jobs | `/jobs/:id/crew` | `en` direct | — |
| 29 | `/employer/attendance/[publicId]` | `employer/attendance/[publicId].tsx` | Employer | Employer stack | Date chips, presence card, QR sheet, roster, manual marks, approve, complete | attendance + staff APIs | `en` direct | 6 hardcoded strings |
| 30 | `/employer/earnings/[publicId]` | `employer/earnings/[publicId].tsx` | Employer | Employer stack | Money hero, approve, record payout, rows | `/jobs/:id/earnings`, approve, mark-paid | `en` direct | Legacy record-only + Phase 1 link |
| 31 | `/employer/payments` | `employer/payments.tsx` | Employer | Employer stack | Ready-to-approve hero, rows, timeline, recent | `/jobs/:id/earnings` | `en` direct | — |
| 32 | `/employer/pay/[publicId]` | `employer/pay/[publicId].tsx` | Employer | Employer stack | Breakdown, allocations, mock pay, status | `/payments/orders*` | Hardcoded English | New Phase 1 screen |
| 33 | `/employer/profile` | `employer/profile.tsx` | Employer | Employer stack | Org profile, edit, sessions, logout | `/me`, `/me/org` | `en` direct | **No language selector** |
| 34 | `/dev` | `dev.tsx` | Dev only | Root stack | API base, health, token helpers | `/health` | `en` | Now `__DEV__`-gated |
| 35 | `/design-kit` | `design-kit.tsx` | Dev only | Root stack | Component gallery | — | `en` | Not gated; debug surface in release |

**Unused / legacy:** `patterns.tsx` exports `EmptyState`, `SegmentedTabs` with no screen usage (0 files); `marketplace.OpportunityCard` is used (regex miss). No obsolete routes found beyond the two dev screens.

---

## C. Theme token table (exact values)

File: `src/constants/theme.ts`.

### Light palette (`Colors.light`, lines 21-109)

| Token | Value | Token | Value |
|---|---|---|---|
| `text` | `#10201E` | `background` | `#F6F3EC` |
| `backgroundElement` | `#FFFFFF` | `backgroundSelected` | `#EAE4D7` |
| `textSecondary` / `textMuted` | `#4F5F5C` | `card` | `#FFFFFF` |
| `border` | `#E4DDD0` | `line` | `#EFEAE0` |
| `primary` | `#0F766E` | `primaryDark` | `#115E59` |
| `primaryDeep` | `#0B4540` | `primaryLight` | `#CCFBF1` |
| `tint` | `#EFFCF9` | `onPrimary` | `#FFFFFF` |
| `success` | `#15803D` | `warning` | `#B45309` |
| `danger` | `#B91C1C` | `info` | `#1D4ED8` |
| `orange` | `#F97316` | `amber` | `#F59E09` |
| `yellow` | `#FDE047` | `coral` | `#EF5B47` |
| `green` | `#16A34A` | `blue` | `#2563EB` |
| `lavender` | `#8B7CF6` | `skeleton` | `#E2E8F0` |
| `overlay` | `rgba(15,23,42,.45)` | `scrim` | `rgba(16,32,30,.45)` |
| `barSurface` | `rgba(255,255,255,.96)` | `onBrandSurface` | `rgba(255,255,255,.16)` |
| `onBrandBorder` | `rgba(255,255,255,.35)` | `onPrimarySoft` | `rgba(255,255,255,.82)` |
| `disabledBg` | `#A7BDB9` | `dangerSoft` | `#FEE2E2` |
| `coralSoft` | `#FFF1ED` | `warningSoft` | `#FFF7ED` |

Status pairs (`status`): DRAFT `#475569/#F1F5F9`, OPEN `#15803D/#DCFCE7`, HIRING `#B45309/#FEF3C7`, FILLED `#115E59/#CCFBF1`, CANCELLED `#B91C1C/#FEE2E2`, COMPLETED `#1D4ED8/#DBEAFE`, plus PENDING/ACTIVE/ELIGIBLE/PAID/REJECTED/NO_SHOW/WARNED/SUSPENDED/BANNED/APPLIED/SHORTLISTED/WAITLISTED/HIRED/WITHDRAWN/EXPIRED/RELEASED/NOT_STARTED/NONE/CHECKED_IN/CHECKED_OUT/APPROVED/PROCESSING/FAILED/ON_HOLD (`theme.ts:57-90`).

### Dark palette (`Colors.dark`, lines 111-190)

`text #F1F5F9`, `background #0F172A`, `card #1E293B`, `border #334155`, `primary #2DD4BF`, `primaryDeep #042F2E`, `tint #0A2E2B`, `success #4ADE80`, `warning #FBBF24`, `danger #F87171`, `info #60A5FA`. **Dark mode is defined but not wired** (`useColorScheme` switch absent; screens read `Colors.light`) — `theme.ts:9-13`.

### Scale tokens

| Token set | Values |
|---|---|
| `Spacing` | `half 2 · one 4 · two 8 · mid 12 · three 16 · four 24 · five 32 · six 64` |
| `Radius` | `sm 8 · md 12 · btn 14 · lg 18 · xl 24 · xxl 30 · pill 999` |
| `TypeScale` | `caption 12/16 · bodySm 14/20 · body 16/24 · titleSm 18/24 · title 22/28 · display 30/36 · heroAmount 34/40 · mega 44/48` |
| `Fonts` | display `BricolageGrotesque_800ExtraBold`, displaySemi 600, body `Manrope_400Regular`, bodySemi 600, bodyBold 700, bodyExtra 800, mono `ui-monospace` |
| `Elevation` | `card` 0/1/3 + elevation 2; `lift` 0/12/13 + elevation 8; `btn` teal glow; `barTop`; `pop`; `sheet` |
| `Gradients` | `teal ['#0F766E','#0B4540']`, `warm ['#F97316','#F59E0B']`, `money ['#16A34A','#0F766E']`, `deep`, `arc`, `sun` |
| `Touch` | `min 48` |
| `MaxContentWidth` | `800` |

### Component-level measurements (VERIFIED)

| Element | Values | Source |
|---|---|---|
| Screen header | gradient teal, 16dp horizontal, 8 top / 16 bottom, 24dp bottom radii, title 21/26 display | `screen.tsx:252-267` |
| Screen scroll | padding 16, gap 16, bottom 64 (112 with tabs) | `screen.tsx:298-306` |
| Card | radius 18, 1px border, padding 16, gap 8, card title caption uppercase | `screen.tsx:318-333` |
| Button | radius 14, min-height 48 (lg 56), padding 13/16, label 16 bodyExtra (lg 18) | `screen.tsx:337-366` |
| Button variants | primary / secondary / ghost / danger / warm / money / onDark | `screen.tsx:203-241` |
| Tab bar | 5 items, icon 28, label small, paddingBottom max(inset,10), min touch 48 | `TabBar.tsx` |
| Sheet | max height 80% (h), handle 5dp, radius 12 | `feedback.tsx` |
| Inputs | `TextField` 44dp height, radius 22 (pill), `SearchBar` 64dp height | `ui.tsx` |

---

## D. Shared component inventory and usage

| Component | File | Used by (files) | Notes |
|---|---|---|---|
| `Screen`, `Card`, `Button` | `components/screen.tsx` | Screen 22, Card 10, Button 29 | Highest-risk shared layer |
| `TabBar` | `components/TabBar.tsx` | Rendered by `Screen` | 5 tabs per role |
| `BrandLogo`, `WingMotif` | `brandLogo.tsx`, `wingMotif.tsx` | Header / splash | Brand-sensitive |
| `StatusChip`, `SearchBar`, `Chip`, `CategoryShortcut`, `IconButton`, `TextField`, `Avatar` | `components/ui.tsx` | StatusChip 12, SearchBar 2, Chip 5, Avatar 5, TextField 2 | — |
| `MoneyDisplay`, `SeatDots`, `ProgressRing`, `MatchRing`, `TrustScore`, `WhiteWingBadge`, `FormationAvatars`, `AttentionBanner`, `OpportunityCard` | `components/marketplace.tsx` | OpportunityCard in home/feed/quickhire | Core job-card visual |
| `Skeleton`, `SkeletonLines`, `Enter`, `useCountUp` | `components/motion.tsx` | 7 files | Reduce-motion aware |
| `Sheet`, `Toast`, `Timeline`, `CountdownRing`, `EarningsChart` | `components/feedback.tsx` | 5 files | — |
| `Dropdown`, `DateField` | `components/inputs.tsx` | forms | — |
| `MultiSelectField` | `components/MultiSelectField.tsx` | post/profile | — |
| `LocationMap`, `LocationPicker`, `OpportunityMapView`, `SearchRadar` | map components | jobs/profile/quickhire | Map style is provider default |
| `KycGateSheet` | `components/kycGate.tsx` | job detail / offers | — |
| `OfflineBanner`, `SplashScreen` | root | — |
| `EmptyState`, `SegmentedTabs`, `ProgressBar`, `MetricTile`, `SectionHeading` | `components/patterns.tsx` | SectionHeading 1; others 0 | Unused legacy |

---

## E. Current layout descriptions (high-priority screens, source-based)

1. **Login** (`(auth)/login.tsx`): full-bleed artwork with a gradient scrim → wordmark → flexible gap → headline (2 lines) → subline → bottom card (title, subtitle, +91 field, primary CTA, legal). Keyboard lifts the card via `scrollToEnd`. No device render verified.
2. **Worker home** (`worker/index.tsx`): custom full-bleed teal hero with warm corner glow, avatar/greeting/bell/location, overlapping search pill, 52dp category tiles, FlashMatch strip, section heads, horizontal recommended rail, compact nearby cards, week earnings card with 7-column chart, profile card, shortcuts. Does **not** use `Screen` (one-off shell).
3. **Job discovery** (`jobs.tsx`): map-first stage with markers, location chip, recenter FAB, draggable 3-state bottom sheet (collapsed prompt → half filters/list → expanded list), filters sheet (sort/category), `OpportunityCard` rows. Web renders list only.
4. **Job detail** (`job/[publicId].tsx`): status/hero, title/pay, dates/shift, location (address hidden pre-hire), skills, welfare, description, employer, sticky apply CTA; KYC gate sheet when unverified.
5. **Worker profile** (`worker/profile.tsx`): performance heading → edit details → language selector → account → sessions → logout; skills/availability sheets; photo picker.
6. **Worker earnings** (`earnings.tsx`): month summary hero, chart, payment-history list, how-it-works sheet, payout-status link.
7. **Employer dashboard** (`employer/index.tsx`): workforce-today hero with seat bars, attention banners, opportunity cards, today's formation avatars, quick actions, profile card.
8. **Employer job create** (`employer/post.tsx`): form cards (basics, pay type/amount, skills, welfare, dates/shift), save-draft/publish/back.
9. **Queue** (`employer/queue/[publicId].tsx`): applicant cards with status, decision sheet, release dialog.
10. **Employer attendance** (`employer/attendance/[publicId].tsx`): 7-day chips → TODAY presence card with TTL ring → QR card → roster rows → manual in/out/no-show → approve day → complete job → staff manager assignment.
11. **Employer earnings/payments** (`employer/earnings/[publicId].tsx`, `employer/payments.tsx`): money hero, approve, record-payout form, rows, timeline; payments tab aggregates across jobs.
12. **QuickMatch** (`employer/quickmatch/[publicId].tsx`, `candidates/[publicId].tsx`): wave config/launch, offer status; scored candidate cards with reason chips.
13. **Auth** (`login`/`otp`/`role`/`profile`): as above; OTP uses boxed digits and a resend countdown.

**Rendering caveat:** no emulator; descriptions are from JSX/style order, not pixels.

---

## F. Reference design goals → existing SWON components

| Goal | Where to implement | Notes |
|---|---|---|
| Deep forest green (vs current teal `#0F766E`) | `Colors.light.primary/primaryDeep` + `Gradients.teal/deep` | Token change propagates to header, buttons, tab active, chips |
| Warm cream background | `background #F6F3EC` already close; reference may want lighter `#FAF7F0` | Token-level |
| White/cream cards, restrained borders | `screen.tsx` Card + `Elevation.card` | Global |
| Rounded corners | `Radius` (18 cards / 14 buttons / 24 header) — already rounded | Tune, don't scatter |
| Elegant outline icons | `@expo/vector-icons` Ionicons outline set | Keep library or introduce a single icon wrapper |
| Clear job hierarchy | `marketplace.OpportunityCard` + `job/[publicId]` | One-off styles in both |
| Primary/secondary buttons | `screen.tsx` Button variants | Global |
| Elegant bottom nav | `TabBar.tsx` | Shared |
| Polished forms/dialogs | `ui.TextField`, `inputs`, `feedback.Sheet`, `Dialog` (admin) | Shared |
| Map/list coherence | `OpportunityMapView` + `jobs.tsx` sheet | Map style is provider default |
| EN/TA/HI wrapping | All screens; see §G | Requires removing hardcoded text + font coverage |

**One-off style areas needing individual treatment:** worker home custom hero, employer home hero, jobs map sheet, earnings money hero, attendance QR/presence card, login artwork. Everything else consumes shared primitives.

---

## G. Localization and typography risks

| Fact | Value | Evidence |
|---|---|---|
| Keys per language | **589** each (en/ta/hi) | regex count |
| Parity test | Enforced (missing/extra/kind) | `src/i18n/__tests__/locale.test.ts` |
| Runtime | `LocaleProvider`, SecureStore `wb.locale`, device detection, English merge fallback | `src/i18n/index.tsx` |
| Screens using `useT()` | **7** files | grep |
| Screens importing English directly | **30** files | grep |
| Language selector | **Worker profile only**; employer has none | grep |
| Bundled fonts | Bricolage + Manrope — **Latin-only** | `package.json`, no Tamil/Hindi font assets |
| Hardcoded text (approx) | earnings 19, attendance 10, employer home 10, quickhire 9, applications 6, attendance-review 6, event-attendance 5 | regex |
| Dates/currency | `toLocaleDateString('en-IN')`, `₹` + `toLocaleString('en-IN')` | screens |
| Long-copy risk | Tamil headline is 4 rendered lines; card can overflow if the fixed gap remains | login preview (headless render) |

**Risks:** text clipping in tab labels/buttons, card growth, CTA below the fold, mixed fonts (system fallback for Tamil/Hindi), inconsistent date/number locale.

---

## H. Functional regression risks (must not break)

| Area | Risk if shared layer changes | Protection |
|---|---|---|
| Auth/OTP/session | Login/OTP redesign | `auth.e2e-spec`, `session.test`, `msg91.test` |
| Role separation | Tab/header changes | `useRoleGuard`, layouts |
| Job/application state machines | Button placement/labels only | backend tests `jobs/applications.e2e` |
| QuickMatch timers | Card/timer visual change | `journey.e2e`, `matching.domain` |
| QR attendance | Sheet/QR restyle | `attendance.e2e`, `journey.e2e` |
| Earnings/commission | Hero/rows restyle | `payments-phase1.e2e` |
| Mock payments | Checkout UI copy must stay honest | `payments-phase1.e2e`; mock guard |
| Complaints/inbox | List/card restyle | `complaints.e2e`, `notifications.e2e` |
| i18n | Any text change | `locale.test` |
| Deep links | Route/tab changes | `workbridge:///…` links |
| Accessibility | Icon/button restyle | `accessibilityRole/Label` + 48dp touch |

**Highest-risk shared components:** `screen.tsx` (Screen/Card/Button), `TabBar.tsx`, `theme.ts` tokens, `marketplace.tsx` cards, `feedback.tsx` Sheet.

---

## I. Visual inspection and testing tools

| Tool | Status |
|---|---|
| Emulator/device | **Not available** — `adb devices` empty; screenshots not possible |
| Android SDK / build | Present (`Mobile App/android`, gradlew); release APK previously built |
| Headless browser | Edge headless works (used for the standalone login preview) |
| Unit tests | `cd "Mobile App" && npm test` (5 suites: session, msg91, msg91-unconfigured, mapRegion, locale) |
| Type check | `cd "Mobile App" && npx tsc --noEmit` |
| Lint | `cd "Mobile App" && npm run lint` |
| Start dev server | `npx expo start` |
| APK | `cd "Mobile App/android" && gradlew :app:assembleRelease` |
| Backend tests | `cd Backend && npm test` / `npm run test:e2e` |

No automated screenshot or visual-regression tooling is configured.

---

## J. Recommended implementation order (proposal only)

1. **Design tokens** (`theme.ts`): forest/cream palette, radii, elevation, type — one change propagates.
2. **Primitives**: `screen.tsx` (header/card/button), `ui.tsx` (chips/inputs), `TabBar`, `feedback.Sheet`.
3. **Auth screens**: login/otp/role (visual only; keep flow).
4. **Worker surfaces**: home, discovery, job detail, applications/offers.
5. **Employer surfaces**: home, post, jobs, queue, attendance, earnings/payments.
6. **Localization pass**: replace `en` imports with `useT`, add employer selector, add Noto fonts, re-test long copy.
7. **Accessibility + device pass**: font scale, contrast, touch targets, screenshots.
8. **Regression**: all mobile/backend suites + APK build.

---

## K. Questions requiring product-owner decisions

1. **Exact reference palette** — the reference image is not in the repository. Provide the hex values (forest green, cream, accent) or the image file.
2. **Brand direction** — keep teal `#0F766E` as an accent, or move the whole brand to forest green? The wordmark is teal/green; a full shift affects logo contrast.
3. **Dark mode** — tokens exist but are unwired. Ship dark mode in this redesign or keep light-only?
4. **Icons** — keep Ionicons (fast, consistent) or introduce a custom outline set? A custom set is a large change across 30+ screens.
5. **Typography** — keep Bricolage + Manrope (and add Noto Tamil/Devanagari), or adopt a single family?
6. **Density** — the reference looks airier; should cards/padding grow (fewer items per screen) or stay compact?
7. **Map** — restyle the Google/Apple map (custom style JSON) or keep the default provider style?
8. **Payment screens** — the Phase 1 mock checkout must remain visibly "mock". Should the redesign label it explicitly (e.g., "Test payment")?
9. **Scope** — redesign all 35 routes, or prioritize worker discovery + employer dashboard first?

## What is still missing before a safe redesign

- The **client reference image** and its exact palette/spacing.
- **Current screen screenshots** (no emulator available) — needed for before/after.
- A decision on **brand color** and **icon set**.
- **Tamil/Hindi font assets** and native-speaker copy review.
- Confirmation of **dark mode** and **density** direction.

**No files were modified by this audit.**
