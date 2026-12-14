# Worker core screens — redesign report (2026-11-04)

Scope: Dashboard (Home), Explore Jobs, My Work for the Worker app, against
`Documentation/REF/WORKER REFERENCE.jpeg`.

## 1. Dashboard (Home) — status: already matching the reference

`src/app/worker/index.tsx` (unchanged this round) already implements the reference structure and was
verified against it on the rebuilt app: navy header with the approved light wordmark and bell (real
unread dot), avatar + greeting + name + verification pill, white search pill with a separate filter
button, category shortcuts (mint icon tiles, real feed categories + All Work), profile-completion card
with the SVG progress ring and the live percentage, FlashMatch offer card, Wallet card (This week /
Paid so far / pending line + mint wallet tile), Active work and Recommended job rows with thumbnails,
plus the five-tab bar. No structural change was needed, so none was made.

## 2. Explore Jobs — status: already matching the reference

`src/app/jobs.tsx` (from the preceding redesign, unchanged this round) provides: navy brand header with
location + "Explore Jobs" + subtitle + bell, search pill + filter control with active count, applied
filter chips, the real Google map with navy job pins / mint cluster bubbles / recenter control, and a
draggable results sheet ("N jobs near <city>" + List toggle, category rail, job cards with thumbnail,
title, employer, verification tick, category badge, location + distance, dates and pay). Verified on
the rebuilt app.

## 3. My Work — status: redesigned

`src/app/attendance.tsx` previously opened on a large empty box with a single line of copy. It now has:

- navy brand header ("My Work" + "Track your applications, shifts and work history") + bell;
- status chips **All · Applied (n) · Upcoming (n) · Past** (mint selected state), filtering the lists
  client-side from the worker's real applications;
- **Upcoming Work** section (hired shifts) with a shift-count line and a compact dashed empty state;
- **Applications (n)** section: rows with title, employer, application date and the existing
  `StatusChip` status;
- **Past Work** row (opens the existing applications route) plus past decisions when present;
- the **live shift block** is untouched: when a shift exists today it still renders the dark hero,
  elapsed timer, shift ring, QR check-in code, status record and check-in/out buttons exactly as before.

The redundant empty-state box that produced the "excessive unused space" complaint was removed; its
message now lives in the Upcoming section.

## 4. Files modified

- `Mobile App/src/app/attendance.tsx` — My Work shell, chips, sections, rows, styles.
- `Mobile App/src/i18n/strings.ts`, `hi.ts`, `ta.ts` — 14 new `attendance.*` copy keys (all locales).
- `Documentation/tools/mock-api/swon_mock_api.py` — **test harness only**: two fixture applications so
  the new rows could be captured. No app data, backend or database touched.

Earlier phases (still in the working tree, not changed now): `src/app/jobs.tsx`,
`src/app/worker/profile.tsx`, `src/components/{brandHeader,screen,explore-filters,OpportunityMapView,OpportunityMapView.web}.tsx`.

## 5. Shared components reused / updated

Reused: `Screen` (with the `hideHeader` presentation switch added earlier), `BrandHeader`, `StatusChip`,
`Button`, `SectionHeading`, `TabBar`, `Skeleton`, `AttentionBanner`, theme tokens (`Colors`, `Radius`,
`Spacing`, `TypeScale`, `Fonts`, `Elevation`, `Gradients`). No new dependencies, fonts or icon sets.

## 6. Validation

- **TypeScript:** `npx tsc --noEmit` → clean (0 errors).
- **Expo lint:** `npx expo lint` → 0 errors, 0 warnings (one unused-import warning was found and removed).
- **Jest:** 9 suites / 91 tests passed.

## 7. Screenshots (genuine app render, 390 × 844 @2x = 780 × 1688 px)

- `Documentation/worker-screen-audit/01-home-dashboard.png`
- `Documentation/worker-screen-audit/02-explore-jobs.png`
- `Documentation/worker-screen-audit/04-my-work.png`

Method: static web export of the current source (`npx expo export --platform web`) driven in Chromium at
390 × 844 against the local mock API harness — the same components the native app renders. **No phone was
attached**, so these are not native-device captures.

## 8. Unresolved visual issues

1. **Map key has no billing enabled** — Google answers `REQUEST_DENIED … enable Billing`, so map tiles
   carry the "For development purposes only" watermark on every platform until that Cloud project has
   billing turned on. Not fixable in code.
2. My Work application rows read "Application sent ✓ · 2026-11-03" — correct but wordy; a shorter
   "Applied · 3 Nov" label would read better in the next polish pass.
3. With no hired shift the Upcoming section is legitimately empty in the test data — the empty state is
   shown rather than fabricated rows.
4. Web-render only: no Android status bar in the captures.

## 9. Functional-change confirmation

No API endpoint, request/response shape, backend, database, auth, navigation route, tab configuration,
existing query/cache key, business rule, money calculation or form handler was changed. My Work only
**reads** data: it reuses the existing `attendanceApi.today` query untouched and adds read-only
`applicationsApi.mine()` and `notificationsApi.unreadCount()` queries (both existing endpoints) to render
the new sections. Nothing is applied, submitted, paid or mutated by these screens.
