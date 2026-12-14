# SWON — Master UI Redesign Report

**Date:** 3 November 2026
**Scope:** UI/UX only. No changes to API, authentication, navigation, state, business logic or build configuration.
**Status:** Phase 3 (Worker Home) complete. Phases 4–7 not started.

---

## 0. How to read the verification vocabulary

The brief asks for a clear line between implemented, tested and visually verified. On this
project that line matters, because Android login is not reachable (see §9). Three distinct
levels are used throughout this report:

| Term | Means |
|---|---|
| **Implemented** | The code change is written and compiles. |
| **Tested** | TypeScript, lint and the Jest suite pass. |
| **Visually verified** | The screen was **rendered, screenshotted and inspected at 390 × 844**. |
| **Device-verified** | The same, on a real Android device or emulator. |

Visual verification in this phase was done in a **browser render of the real app bundle**
(see §7), not on Android. Nothing in this report claims Android verification.

---

## 1. Initial project status audit

The three prior reports exist and were read, then checked against the source rather than
trusted. Every "complete" claim below was re-verified by inspection.

| Phase / Workstream | Status | Evidence | Remaining work |
|---|---|---|---|
| Design foundation | **Complete and verified** | `src/constants/theme.ts` carries the approved Navy + Mint tokens (`primary #0F1E3D`, `primaryDeep #0A162D`, `accent #14B8A6`, `canvas #F3F6F9`, `borderStrong #7E8A9C`). 0 hex literals outside `theme.ts`. Worker Home renders these tokens (screenshot). | None. |
| Component consolidation | **Complete and verified** | `grep` for the old duplicates returns 0: `const rupees`, `function Pay(`, `function StatusPill`, `function ToneTag`, `function SectionHead`, `function BlockTitle`. One `rupees()`, one `StatusChip`, one `PayLabel`, one `SectionHeading`. | None. |
| Typography and colours | **Partially complete** | Token scale exists and is consumed; Worker Home typography was corrected this phase. | Android font-metric rendering (line-height/fit) never checked on device. |
| Shared UI components | **Complete and verified** | `Button`, `Card`, `Screen`, `SearchBar`, `TextField`, `StatusChip`, `EmptyState`, `SectionHeading`, `MoneyDisplay` all live in `components/` and render in `design-kit.tsx`. | None. |
| **Worker Home** | **Complete and visually verified** | Redesigned this phase; rendered and inspected at 390 × 844 (§6). | Android device render outstanding. |
| Worker screens (all others) | **Not started** | No Phase 4 work in the codebase. | Explore/Jobs, Job detail, My Work, Earnings, Profile, Offers, Applications, Verify, Complaints, Preferences. |
| Hirer/Host screens | **Not started** | Host screens only carry Phase 1 token changes (e.g. `employer/index.tsx` restyled when tokens landed). No layout redesign. | Entire Host experience. |
| Loading, empty and error states | **Partially complete** | `EmptyState` on 5 screens, skeletons on 13 screens (`grep -rl`). Six screens were covered in Phase 2. | The remaining ~15 screens have ad-hoc states; not audited screen by screen. |
| Visual consistency | **Partially complete** | Worker Home consistent; Phase 1 tokens binding everywhere. | Cross-screen spacing/height/radius pass (Phase 6). |
| Device-level visual QA | **Blocked** | Android login unreachable: `POST /auth/otp/request` returns `503 SMS login is not configured … MSG91_OTP_TEMPLATE_ID`; the MSG91 widget path needs a real handset; emulator `package` service fails with `Broken pipe (32)`. | Needs either a review account or the server OTP path enabled — both are functional changes and out of scope. |

---

## 2. Previously completed work (verified, not repeated)

**Phase 1 — design foundation.** Navy + Mint tokens replaced the teal palette without renaming
exports; `Button` gained explicit variants and an `outline` default; `TextField` gained
`hint`/`disabled`; native splash colour moved to navy in `colors.xml`, `app.json` and the
splash preview. Validation was 0 TS errors, 0 lint problems, 62 tests, 49 contrast pairs
passing.

**Phase 2 — consolidation.** Eight `rupees()` implementations collapsed to one paise-preserving
formatter (`src/lib/format.ts`); 18 inline `₹${Math.round(paise/100)}` sites to zero; four
section headings, five status pills and three money rows collapsed to one each; `EmptyState`
adopted on six screens; skeleton loading extended to 13 screens.

**Phase 2.1 — hardening.** "Bond" retired from user-facing copy (0 hits in `src`); `MoneyDisplay`
constrained to `amountPaise` so the old rounding pattern became a type error; 11 consumers
migrated; 11 render tests added.

All of the above was re-confirmed by inspection this phase and left untouched.

---

## 3. Remaining UI work

1. **Phase 4 — Worker screens**: Explore/Jobs list + filters, Job detail, My Work (attendance), Earnings, Worker profile, Offers, Applications, Verify, Preferences, Complaints.
2. **Phase 5 — Host screens**: Host home, Jobs, Workers, Payments, Queue, Quick-hire, Pay, Profile.
3. **Phase 6 — cross-screen consistency pass**: button heights, card radii, section spacing, icon sizes, states.
4. **Phase 7 — device QA**: needs the login blocker in §9 resolved.

---

## 4. Files changed

**Modified (1 file):**

| File | Change |
|---|---|
| `Mobile App/src/app/worker/index.tsx` | Visual only — see the change list below. |

**Added (documentation and tooling, outside the app):**

| File | Purpose |
|---|---|
| `Documentation/UI-REDESIGN-MASTER-REPORT.md` | This report. |
| `Documentation/tools/mock-api/swon_mock_api.py` | Screenshot harness: a mock API that mirrors the DTOs in `src/api/*`. Not part of the app, not imported by it, never shipped. |
| `Documentation/ui-redesign-screenshots/*.png` | Before/after captures. |

No other file was touched. No API client, auth, navigation, store, i18n, build or native file
was modified.

### Change list inside Worker Home (all presentation)

1. **Hero flattened.** The two stacked `LinearGradient`s (navy gradient + terracotta corner glow)
   became one solid navy `View` (`Colors.light.primary`). The terracotta glow is not in the
   approved palette and the brief rules out unnecessary gradients. The now-unused `withAlpha()`
   helper and the `Gradients` import were removed.
2. **Name no longer truncated.** `numberOfLines={1}` → `{2}`, `fontSize` 25 → 21, `lineHeight`
   29 → 26. "Hi, Karthik Subramani!" previously rendered as "Hi, Karthik Subra…".
3. **Category labels readable.** Tile width 62 → 92, label 10.5px → 12px, one line → two allowed.
   "Construction" previously rendered as "Construct…". Width was chosen by measuring the live
   DOM: the label needs ≥ 88 px to sit on one line.
4. **Wallet stopped dominating the page.** `MoneyDisplay size="hero"` → `size="lg"`, so the
   earnings figure no longer outranks the time-sensitive offers card directly above it.
5. **Week chart de-gradiented.** Seven bars rendered as two `LinearGradient`s (navy gradient, plus
   a green "peak" gradient) are now flat fills: navy `#0F1E3D` for days, `accentInk #0F766E` for
   the peak. Fewer visual treatments, and the peak bar now passes 3:1 as a meaningful graphic (5.47:1).
6. **Wallet labels contrast fix.** "THIS WEEK" was 10.5px at `opacity 0.55` → **2.17:1**; the
   "Waiting for approval" / "Paid so far" labels were 10px at `opacity 0.62` → **2.44:1**. Both
   failed WCAG AA. Opacity removed, solid `textMuted` set explicitly, sizes raised to 11px and
   11.5px → **4.97:1**.
7. **Chart day letters** 10px → 11px (same 4.97:1).
8. **Bottom navigation reviewed, unchanged.** Labels already use `TypeScale.caption` with
   `textMuted` at 4.59:1 and a navy active state at 16.49:1. No change was justified.

---

## 5. Screens redesigned

**Worker Home** (`src/app/worker/index.tsx`) — the reference screen for Phases 4–5.

Every action and interaction is intact: search submit, category navigation, profile card,
offers card, bell → inbox, wallet → earnings, recommended rail, pull-to-refresh, skeletons,
error banner with retry, and the five-tab bar. Only styles and the hero's container element
changed.

---

## 6. Before/after screenshots

`Documentation/ui-redesign-screenshots/` — all captured at **390 × 844, scale 2**.

| File | Content |
|---|---|
| `before-03-worker-home.png` | Top of Worker Home, before. |
| `before-03b-worker-home-scrolled.png` | Worker Home scrolled to the wallet. |
| `after-03-worker-home.png` | Top of Worker Home, after. |
| `after-03b-worker-home-scrolled.png` | Worker Home scrolled to the wallet, after. |

What the after-render confirms: flat navy header; full name visible; "Construction", "Events",
"Delivery" each on one line; wallet card visible above the fold with `₹1,200.50` / `₹599.50`
summing to `₹1,800`; second recommended card peeking at the right edge as a scroll affordance;
bottom nav unchanged.

---

## 7. Validation results

| Check | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** |
| `npx expo lint` | **0 problems**, exit 0 |
| `npx jest --silent` | **9 suites / 91 tests passed** |
| Render check | Worker Home rendered, screenshotted and inspected at 390 × 844 |

Contrast, measured rather than eyeballed:

| Pair | Before | After |
|---|---|---|
| "THIS WEEK" kicker on white | 2.17:1 ✗ | 4.97:1 ✓ |
| Wallet chip labels on white | 2.44:1 ✗ | 4.97:1 ✓ |
| Chart day letters on white | 4.97:1 ✓ | 4.97:1 ✓ |
| Category label on canvas | 4.59:1 ✓ | 4.59:1 ✓ |
| Hero text on navy | 16.49:1 ✓ | 16.49:1 ✓ |
| Peak chart bar on white | — | 5.47:1 ✓ |

### How the render was produced (no app code touched)

Android login is blocked, so the app bundle was exported for web and pointed at a **local mock
API** (`Documentation/tools/mock-api/swon_mock_api.py`) that returns the same DTO shapes as
`src/api/*`. The app code, auth flow and bundle logic are untouched — only build-time
environment variables differ:

```
EXPO_PUBLIC_APP_ENV=development           # allows an http localhost URL
EXPO_PUBLIC_API_URL=http://127.0.0.1:8799/api/v1
EXPO_PUBLIC_MSG91_WIDGET_ID=""            # forces the API OTP path, which shows a dev code
```

Two things this harness taught, worth recording:

- **`expo export` caches env resolution.** Without `--clear`, a previous `APP_ENV=production`
  stayed baked in and the app threw `EXPO_PUBLIC_API_URL must be https in production` at startup
  with an empty `#root`. `--clear` fixed it.
- **The session does not survive a reload on web**, so each capture re-runs the login flow.

This proves layout, typography, colour and spacing. It does **not** prove Android font metrics
or native scroll behaviour.

---

## 8. Visual issues remaining

Known, not fixed this phase (out of Phase 3 scope or needs a decision):

1. **"Recommended for you" heading sits at the fold** — the heading and "See all" are visible but cards start below it. Pulling a card fully above the fold needs either a shorter hero or a shorter wallet; both are content-hierarchy decisions, not styling.
2. **Header density.** Avatar, bell, greeting, verified pill, location pill and the overlapping search bar sit in one block. It holds at 390px; narrower devices should be checked in Phase 7.
3. **Wallet card packs four ideas** — weekly total, trend chart, waiting, paid. Readable now, but still the densest card on the screen.
4. **Zero-value chart days render as short navy bars** that can read as "a little money". A distinct empty treatment would be clearer. Kept as-is to avoid changing what the data says.
5. **FlashMatch headline wraps to two lines** and sits close to the chevron. Fine at 390px; check at 320px.
6. **Host screens untouched** — still Phase-1 tokens on the old layouts.

---

## 9. Blockers

**Android device verification is blocked by the login path, not by the UI.**

- `POST /auth/otp/request` → `503 SERVICE_UNAVAILABLE ("SMS login is not configured … MSG91_OTP_TEMPLATE_ID")`.
- The MSG91 widget path works but needs a real handset to receive the SMS/WhatsApp message.
- No review account exists; `DEV_TEST_TOKEN` in `dev.tsx` is fake and `__DEV__`-gated.
- The emulator's package service fails: `cmd: Failure calling package: Broken pipe (32)`, then `cmd: Can't find service: package`, and `workbridge` package count stays 0.

Resolving this needs either a functional change (enable the server OTP path) or a real device
with a working number. Both are outside a UI-only brief, so it is reported rather than worked
around. **Consequence:** Phases 4–6 can be implemented and web-verified, but cannot be
device-verified until this is resolved.

---

## 10. Exact next recommended phase

**Phase 4 — remaining Worker screens**, in this order:

1. **Explore / Jobs list** (`src/app/jobs.tsx`) — highest traffic after Home; the filters sheet (`components/explore-filters.tsx`) needs the same spacing and chip treatment as Home's categories.
2. **Job detail** (`src/app/job/[publicId].tsx`) — largest screen (563 lines changed in earlier work, unredesigned); determines trust at the decision point.
3. **My Work / Attendance** (`src/app/attendance.tsx`) — status-colour heavy, good test of the `StatusChip` scale.
4. **Earnings** (`src/app/earnings.tsx`) + **Offers** (`src/app/offers.tsx`) — money typography already standardised; layout only.
5. **Worker profile** and **Verify** — forms first, to settle input styling before Host forms reuse it.

Phase 5 (Host) should not start until the Worker screens settle the form and list patterns,
because Host screens reuse both.

**Dependencies and risks for Phase 4:** every screen must be web-verified through the same mock
harness (new endpoints must be added to `swon_mock_api.py` as each screen is opened); no screen
may be called complete on code inspection alone; the Android blocker in §9 caps verification at
"visually verified (web)".
