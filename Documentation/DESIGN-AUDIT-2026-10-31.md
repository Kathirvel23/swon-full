# SWON — Design audit & handover brief for a UI/UX designer

Prepared 2026-10-31 from the shipped code (`Mobile App/`), not from a mock-up.
Every number, colour and screen name below was read out of the build. Where
something is a judgement, it is marked **Opinion**. Where something is broken or
missing, it is marked **Debt** and shows the evidence.

Read order: §1–§3 (what the product is), §4–§9 (the system that exists), §10
(every screen), §11 (accessibility), §12 (debt), §13 (what we want from you).

---

## 1. The product in one page

SWON is a marketplace for daily and contract work in Tamil Nadu (Coimbatore,
Tiruppur first, now 15 cities). Three kinds of people use it:

| Role | What they do in the app | Tab bar |
|---|---|---|
| **Worker** | find work near them, apply, get hired, check in with a rotating QR code, see money | Home · Explore · Work · Earnings · Profile |
| **Hirer** (employer) | post a job, see the queue, hire, run attendance, approve earnings, record payment | Home · Opportunities · Workers · Payments · Profile |
| **Admin** | separate web console, not part of this app | — |

Two facts that shape every screen:

1. **It is used outdoors, one-handed, on cheap Android phones, by people who may
   not read English.** Minimum body size is 16dp for that reason; the app ships
   English, Tamil and Hindi; the longest Tamil strings decide whether a layout
   survives.
2. **Money is the emotional centre.** Not the job list. A worker opens the app to
   know what they earned and when it lands; a hirer opens it to know what they owe
   and to whom. The design already leans this way (hero rupee figures, wallet
   card) and should keep doing so.

---

## 2. Brand

**Name** SWON. **Tagline in product:** "Work Today. A Better Tomorrow." ·
"Find work. Build trust. Get paid." (splash).

**Wordmark.** Lowercase-feeling geometric letters S W O N cut as real PNG slices
in `assets/brand/letters/` (S, W, O, N). The **O is the brand device**: it spins,
opens like a wing, and becomes the icon. Wordmark aspect ratio 323 : 1119.

**Lock-ups in use**

| Asset | File | Where |
|---|---|---|
| Icon on deep teal | `assets/brand/swon-icon-dark.png` | splash, login header, launcher |
| Wordmark, full colour | `assets/brand/swon-wordmark.png` | login, role picker, splash |
| Wordmark, light | `assets/brand/swon-wordmark-light.png` | dark surfaces |
| Android adaptive icon | `assets/images/android-icon-{background,foreground,monochrome}.png`, bg `#E5FAE9` | launcher |
| Legacy app icon | `assets/images/icon.png` | iOS/legacy |

**Splash (current).** Native splash is flat `#0B4540` (Android `colors.xml`), so
there is no white flash. The JS splash then: O pops from 0.28 scale to 3.2 and
settles into its slot (1.3s), S and N are uncovered from left and right (0.9s and
1.35s), tagline at 1.5s, 2% settle bounce at 2.08s, and a minimum on-screen time
of 2.85s before the app paints. A slow orbiting lap keeps it alive if boot is
slower. Reduced-motion users get the finished lockup instantly.

**Opinion.** This is the strongest part of the current design and should not be
redesigned, only polished. It is the only place where the brand has motion with a
reason.

**Debt.** The "wing motif" (`components/wingMotif.tsx`) appears at very low
opacity on OTP and login but is not a defined brand asset — no rules for when it
is used. A designer should either formalise it or drop it.

---

## 3. Language and tone in the interface

Sentence case, short, second person, no jargon. Examples that are already right:
"Nothing approved yet this week", "Waiting for approval", "Verified worker",
"You receive". The money vocabulary is fixed and should not be renamed by a
designer without the owner: **gross** (what the hirer pays), **commission**
(platform fee, deducted from the worker's wage), **net / you receive**.

Tamil is usually ~30% longer than English. Any fixed-width chip, tab or button in
a redesign must be tested in Tamil first.

---

## 4. Colour system

Single source of truth: `src/constants/theme.ts`. Screens import tokens and do not
hardcode hex — measured today: **19 hex literals outside the token file** across
39 screens (was 43; the target is 0).

### Core palette (light mode — the only mode wired today)

| Role | Hex | Notes |
|---|---|---|
| Canvas / app background | `#F6F3EC` | warm off-white, not grey |
| Card | `#FFFFFF` | every card is pure white on the warm canvas |
| Card hairline | `#ECE7DB` | 1px separators inside cards |
| Border (inputs, chips) | `#E4DDD0` | |
| Text | `#10201E` | near-black with green cast |
| Text muted | `#4F5F5C` | |
| **Primary** | `#0F766E` | teal; buttons, links, active states |
| Primary dark | `#115E59` | pressed |
| Primary deep | `#0B4540` | hero gradients, splash, dark bands |
| Primary light / tint | `#CCFBF1` / `#E6F5F1` | soft fills, selected chips |
| Success / money | `#15803D` | |
| Warning | `#B45309` | |
| Danger | `#B91C1C` | |
| Info | `#1D4ED8` | |
| Orange (warm energy) | `#C2762B` | FlashMatch / quick-hire |
| Sage | `#B9D4B5` | |
| Lavender | `#6D5FA3` | part-time accents |
| Yellow | `#FDE047` | highlights on dark only |

**Gradients** (pairs, `expo-linear-gradient`): teal `#0F766E→#0B4540`, warm
`#C2762B→#B45309`, money `#15803D→#0F766E`, deep `#0B4540→#10201E`, sun
`#E7D7B0→#C2762B`, plus a white "arc" overlay used on hero surfaces.

**Status colours.** 30 status pairs live in one map (`Colors.light.status`), each
`{ fg, bg }` — job status (DRAFT/OPEN/HIRING/FILLED/CANCELLED/COMPLETED),
applications (APPLIED/SHORTLISTED/HIRED/…), attendance (CHECKED_IN/OUT), money
(PAID/PROCESSING/ON_HOLD/FAILED), account (ACTIVE/WARNED/SUSPENDED/BANNED).
Rule already in the code: colour expresses meaning, never decoration. **Debt:** 30
pairs is a lot of surface for a designer to keep coherent — a simplification into
6 families (neutral / go / wait / stop / info / money) would be a good win.

### Contrast, measured (WCAG 2.1)

| Pair | Ratio | Grade |
|---|---|---|
| Text on canvas | 15.19 | AAA |
| Text on card | 16.84 | AAA |
| Muted text on canvas | 6.07 | AA |
| Primary text on canvas | 4.94 | AA |
| White on primary button | 5.47 | AA |
| White on primaryDeep (hero) | 10.83 | AAA |
| White on money green | 5.02 | AA |
| White on warning | 5.02 | AA |
| White on danger | 6.47 | AA |
| **White on orange `#C2762B`** | **3.55** | large text only — **Debt** |
| Status chips (all 5 sampled) | 4.51 – 5.79 | AA |
| **Border `#E4DDD0` vs canvas** | **1.22** | **Debt** — input boundaries are below the 3:1 non-text minimum |

### Dark mode

Tokens for dark exist (`#0F172A` canvas, `#1E293B` card, adjusted text) but **no
screen reads them** — the theme file says so explicitly. Treat dark mode as
"designed but not shipped", and decide with the owner whether to ship or remove it.

---

## 5. Typography

| Use | Family | Weight |
|---|---|---|
| Latin body, all UI | **Manrope** | 400 / 600 / 700 / 800 |
| Tamil | **Noto Sans Tamil** | 500 / 700 |
| Hindi | **Noto Sans Devanagari** | 500 / 700 |
| Numerals in money figures | Manrope 800 | — |

No serif, no mono in product UI (a `ui-monospace` token exists for dev screens
only).

**Type scale** (`TypeScale`): caption 12/16 · bodySm 14/20 · body 16/24 ·
titleSm 18/24 · title 22/28 · display 30/36 · **heroAmount 34/40** · mega 44/48.
Body never goes below 16 — that is a hard product rule, not a preference.

**Opinion.** Two weights carry 90% of the screen (700 for emphasis, 400 for
reading); 600 and 800 are under-used. A designer adding hierarchy should reach for
size and colour before adding another weight.

---

## 6. Space, radius, elevation

- **4dp grid.** Spacing tokens: 2 / 4 / 8 / 12 / 16 / 24 / 32 / 64.
- **Radius scale:** 8 (sm) · 12 (md) · **14 (buttons)** · 18 (cards) · 24
  (headers/sheets) · 30 (heroes) · 999 (pills).
- **Elevation:** `card` (1px hairline + 6% shadow), `lift` (hover/raised),
  `btn` (green-tinted lift, `#174D38`), `pop` (sheets), `barTop` (tab bar).
- **Touch target minimum 48×48dp** — defined as `Touch.min` and a stated principle.
- **Max content width 800dp** on large screens; bottom inset 50 (iOS) / 80 (Android).

**Opinion.** The radius scale is the best-kept part of the system: it is small,
consistent, and every component obeys it. Keep it.

---

## 7. Motion

Engine: `react-native-reanimated`. Every animation checks `useReducedMotion()`.

| Token | Value | Used for |
|---|---|---|
| fast | 140ms | presses, chip toggles |
| base | 220ms | state changes, sheet headers |
| enter | 250ms | card/list entrance |
| count | 750ms | money count-up |
| easing | ease-out | everything except the splash spin |

Patterns in the app: card entrance stagger (60–150ms per item), money count-up,
FlashMatch radar pulse, OTP invalid shake, OTP auto-submit, keypad-free OTP entry,
check-in QR countdown, sheet drag (jobs map), pulse on live status.

**Opinion.** Motion is tasteful and restrained. The one place it is excessive is
the splash at 2.85s — long enough that a returning user waits. Consider 2.2–2.4s
for repeat launches (the code already supports a shorter path).

---

## 8. Iconography and imagery

- **Icons:** Ionicons (outline for idle, filled for active). No custom icon set —
  **Debt** if the designer wants a distinctive language.
- **Photography:** real job photos in cards (`photoSourceForCategory`), avatars
  with initials fallback. **Debt:** some category photos are flat mint placeholders
  rather than real photos.
- **Maps:** Google Maps with a custom "calm paper" style (roads white, water
  `#D3E2DC`, POI green) so SWON pins carry the brand colour, not the map.
- **Illustration:** only the wing motif and the O device. No illustration system.

---

## 9. Component library (already built — 24 files, 30 exported components)

`screen.tsx`: **Screen, Card, Button, StatusChip, SearchBar, Chip, CategoryShortcut,
IconButton, TextField, Avatar, SectionHeading, ActionRow, EmptyState, SegmentedTabs,
ProgressBar, MetricTile, Dropdown, DateField, MoneyDisplay, SeatDots, ProgressRing,
MatchRing, TrustScore, WhiteWingBadge, FormationAvatars, AttentionBanner,
OpportunityCard, BrandLogo`

Also: `motion.tsx` (Enter, useReducedMotion), `patterns.tsx` (Skeleton, Sheet,
AttentionBanner variants), `inputs.tsx` (MultiSelectField, LocationPicker), `ui.tsx`,
`marketplace.tsx` (job cards), `TabBar.tsx`, `OfflineBanner.tsx`, `QR.tsx`,
`searchRadar.tsx`, `wingMotif.tsx`, `verification-badge.tsx`, `LocaleText.tsx`.

There is also a **living style guide screen at `/design-kit`** (459 lines) that
renders the tokens and components. **Send the designer to that screen first** — it
is the fastest way for them to see the real system on a device.

**Debt.** Several components are one-offs built per screen (hero bands, section
headers, delta pills) rather than shared primitives. A designer's first job is to
say which of these become system components.

---

## 10. Every screen

35 routes (33 user-facing + 2 internal). Line counts show where the design
complexity actually lives.

### Entry & authentication

| Route | Role | Purpose & anatomy | Notes |
|---|---|---|---|
| `/index` | all | boot router: restores session, sends to login / role / home | 173 lines, no UI of its own |
| `/login` | all | supplied artwork top half, pale mint lower half; phone field with +91 prefix, Continue, terms line | 423 lines. Artwork is a fixed image — the designer must respect its mint zone |
| `/otp` | all | deep-teal field, warm corner glow, low-opacity wing motif, brand lockup, **six OTP boxes with one invisible input over them**, dev banner in dev, resend countdown, verify button, change number | 631 lines. The OTP row is a hand-built pattern worth keeping |
| `/role` | new user | brand + two animated role cards (worker / hirer) with icon tile, benefit chips, selection tick, CTA | 515 lines. Edit: the role you already hold is now greyed with a "You are" pill |
| `/(auth)/profile` | new user | **worker:** one page — name, DOB, email, bio, short trade list, area + "use my location". **hirer:** still 3 steps (info → org → area) | 748 lines. This is the busiest form in the app |

### Worker

| Route | Role | Purpose & anatomy | Notes |
|---|---|---|---|
| `/worker` (home) | worker | status strip → deep-teal hero (greeting, name, verification badge, bell) → search overlapping the hero → category shortcuts → offers card → **Wallet** (this week, waiting vs paid, 7-day strip) → Recommended rail → money/feed | 1,169 lines — the most complex screen. Order was deliberately changed: money now above the rail |
| `/jobs` (explore) | worker | map behind, floating search + filters, applied-filter row, draggable sheet (tap = search, drag = resize) | 1,022 lines. Map-first pattern, unusual in this category — a strength |
| `/job/[publicId]` | worker | hero photo, summary card overlapping it, sentence-case sections, sticky bottom CTA, KYC gate sheet | 1,125 lines. The longest screen; every section is a design decision |
| `/applications` | worker | list of applications with status chips | 399 lines |
| `/attendance` (Work) | worker | dark live-work hero, rotating check-in QR + countdown, status record, event attendance manager when designated | 722 lines. QR screen must work in sunlight — contrast is critical here |
| `/earnings` | worker | month summary with the money figure dominant, per-day/per-job rows with gross/commission/net | 530 lines |
| `/offers` | worker | match offers with "why you matched" reason chips, accept, KYC gate | 620 lines |
| `/payouts` | worker | payout history, read-only (no wallet withdrawal exists) | 106 lines — thinnest screen in the app |
| `/worker/profile` | worker | mini profile (teal avatar, name, KYC inline), profile strength bar, performance numbers, edit rows, account rows, sessions, sign-out | 907 lines. Editors open in sheets |
| `/verify` (KYC) | worker | 2 steps: ID details → photos; the gate that blocks applying | 462 lines |
| `/rate` | both | rate a person: display-face readout of the chosen score | 327 lines |
| `/complaints` | both | raise a complaint, list own complaints | 358 lines |
| `/inbox` | both | notifications list | 164 lines |
| `/prefs` | both | language, notification preferences | 188 lines |
| `/event-attendance/[publicId]` | worker/lead | date switch, server-computed summary, read-only incentive | 352 lines |

### Hirer

| Route | Role | Purpose & anatomy | Notes |
|---|---|---|---|
| `/employer` (home) | hirer | greeting + verification badge, org completeness, live jobs, who is working today, money owed | 1,008 lines |
| `/employer/jobs` | hirer | own job list with status chips | 525 lines |
| `/employer/post` | hirer | post a job form (category, pay, dates, seats, area) | 388 lines |
| `/employer/queue/[publicId]` | hirer | applicants for one job: shortlist / hire / reject | 775 lines |
| `/employer/workers` | hirer | worker directory / crew | 322 lines |
| `/employer/candidates/[publicId]` | hirer | candidate detail from quick match | 258 lines |
| `/employer/quickhire` | hirer | radar animation driven by real state, explicit empty/error states | 503 lines. FlashMatch — the most "product" moment in the app |
| `/employer/quickmatch/[publicId]` | hirer | matched workers for a job | 618 lines |
| `/employer/attendance/[publicId]` | hirer | day selector, today's presence card + token countdown, QR area, sticky approve-day bar, big QR sheet | 727 lines |
| `/employer/payments` | hirer | money hub: state A ready to approve, B payment to record, C all settled, hold, recent/paid, per-job payout ledger, timeline | 631 lines. Three states of the same screen — a designer must design all of them |
| `/employer/earnings/[publicId]` | hirer | per-job earnings: money hero with gross vs net, approve list, external payment form, hold state, settled state | 547 lines |
| `/employer/pay/[publicId]` | hirer | pay checkout: breakdown (gross, commission, net), mock notice in dev, pay button | 245 lines |
| `/employer/profile` | hirer | mini profile, TrustScore ring + bars, account rows, sessions, sign-out | 719 lines |

### Internal (not for the designer)

| Route | Purpose |
|---|---|
| `/design-kit` | living style guide — tokens + components on device |
| `/dev` | developer diagnostics (API health, seeds) |

---

## 11. Accessibility — what is real today

**Good, already built in:** 16dp minimum body size; 48dp touch targets; every
animation honours reduced motion; icons carry accessibility labels; role and state
are announced (`accessibilityRole`, `accessibilityState`) on the important
controls; text scales with the system font size in most screens; three languages
with a live switch.

**Measured problems (see §4 table for the numbers):**
1. White text on orange `#C2762B` = 3.55 — fails AA for anything under 24px.
2. `#E4DDD0` borders against the canvas = 1.22 — input and card edges are visually
   present but technically below the 3:1 non-text minimum. Real-world impact: on a
   cheap screen in sunlight, form fields look like they have no boundary (matches
   user complaints about "where do I type").
3. Dark mode is designed but not wired — half a feature that will confuse a
   designer unless it is decided.
4. **Zero screens have pull-to-refresh** (`RefreshControl` appears in 0 of 39
   files). Lists refresh only on focus. This is a usability gap, not a visual one,
   and a designer should design the refresh affordance.

---

## 12. Design debt, ranked by user impact

| # | Debt | Evidence | Suggested fix |
|---|---|---|---|
| 1 | Form fields have no visible boundary in practice | border contrast 1.22 | darker input border (3:1), or filled fields on white cards |
| 2 | Orange surfaces fail text contrast | 3.55 white-on-orange | use orange as an accent only, not as a button fill with white text |
| 3 | No pull-to-refresh anywhere | 0/39 files | standardise one refresh pattern across all lists |
| 4 | 30 status colour pairs, no legend | `theme.ts` status map | collapse into 6 families with one icon per family |
| 5 | Splash 2.85s even on warm start | `MIN_VISIBLE_MS` | 2.2s for repeat launches |
| 6 | 19 hex literals outside tokens | grep count today | move to tokens, then forbid hex in screens |
| 7 | One-off components per screen (hero bands, delta pills, section heads) | screen anatomy above | promote 5–6 to system components |
| 8 | Dark mode designed, not shipped | theme comment | ship it or delete the tokens |
| 9 | Icon set is stock Ionicons | imports | consider a 12-icon custom set for the core actions |
| 10 | Category placeholders instead of photos | `photoSourceForCategory` | art-direct 12 category photos |
| 11 | Invisible input trick on OTP | `otp.tsx` | document it — a designer redrawing OTP boxes will break autofill if they don't know |
| 12 | Money vocabulary needs a legend for users | gross/commission/net | one "how you get paid" explainer screen |

---

## 13. What we want from the designer (proposed brief)

**In scope**
1. A **component system** for the 10 primitives that repeat (card, section head,
   status chip, list row, money figure, form field, hero band, empty state, sticky
   CTA, tab bar) with all states: default, pressed, disabled, loading, error,
   empty, long-Tamil.
2. **Three flows re-designed end to end**, chosen because they carry the product:
   worker home → job → apply; hirer post → queue → hire; attendance → earnings →
   payment.
3. **Money language**: one visual rule for gross / commission / net used
   identically on both sides.
4. **A 12-icon set** for the core actions and the 12 job categories.

**Out of scope / do not touch**
- The splash and logo animation (approved, only polish).
- The palette's primary teal, canvas cream and card white (approved brand).
- Body text below 16dp, touch targets below 48dp.
- Renaming the money vocabulary.

**Constraints the design must respect**
- Manrope + Noto Sans Tamil/Devanagari; Tamil strings are ~30% longer.
- 4dp grid, radius scale 8/12/14/18/24/30/999.
- Every screen has loading (skeleton), empty and error states — design all three.
- Offline is a real state: the app shows a persistent banner and queues actions.

**Deliverables we can absorb**
Figma with named components matching the token names; per-screen redlines at 360dp
width; states for each component; and a one-page "what changed and why" so the
build can be verified screen by screen.

---

## 14. Practical handover notes

- **Run the app:** `cd "Mobile App" && npx expo start`. Android emulator present.
- **See the system live:** open `/design-kit` in the app.
- **Tokens:** `src/constants/theme.ts` — colour, gradient, type, space, radius,
  elevation, motion, map style, touch minimum.
- **Copy:** `src/i18n/strings.ts` (English source of truth), `hi.ts`, `ta.ts`; a
  jest test fails if the three drift apart.
- **Verification bar for any change:** `npx tsc --noEmit` 0, `npx expo lint` 0,
  `npx jest` green, plus a rendered frame at phone size.
- **Builds:** release APK at `Mobile App/builds/`; signing key already configured.

*Prepared from the running codebase. If any screen here differs from what you see
on a device, the device is right — tell us and we will re-audit that screen.*
