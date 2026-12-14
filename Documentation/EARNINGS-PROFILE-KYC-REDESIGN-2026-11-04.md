# Earnings · Profile · KYC redesign + collapsible header (2026-11-04)

Note on the brief's reference: no new image arrived with this task (the only file in
`Documentation/REF/` is `WORKER REFERENCE.jpeg`, which covers Home / Explore / My Work). These three
screens were therefore built to the written structure in the brief, using the same SWON design tokens
and the header language already approved for Explore/Profile.

## 1. Files modified

- `Mobile App/src/components/collapsibleScreen.tsx` — **new** shared scroll-responsive header shell.
- `Mobile App/src/components/brandHeader.tsx` — optional bell (`showBell`) and an optional header action
  slot (`right`) for screen-specific controls.
- `Mobile App/src/app/earnings.tsx` — shell swapped to the collapsible header.
- `Mobile App/src/app/worker/profile.tsx` — shell swapped; header now scrolls with the page.
- `Mobile App/src/app/verify.tsx` — shell swapped + visual step rail.
- `Mobile App/src/i18n/{strings,hi,ta}.ts` — `kyc.subtitle/stepsLabel/stepDetails/stepUpload/stepVerify`.

## 2. Components created / reused

Created: `CollapsibleScreen` (header + content inside one `Animated.ScrollView`, transform/opacity
driven by a reanimated shared value). Reused: `BrandHeader`, `Screen` (with `hideHeader` + `fullBleed`),
`Button`, `StatusChip`, `AttentionBanner`, `SectionHeading`, `TabBar`, theme tokens. No new dependency,
font or icon set.

## 3. Functionality preserved

No API, payload, backend, DB, auth, route, tab config, query/cache key, calculation, form handler,
validation, consent or submission logic was touched. Earnings still renders the same rows/figures and
opens the same dialogs; Profile keeps every sheet, row and destination; KYC keeps the same ID types,
inputs, consent, upload and submit path — only presentation changed.

## 4. Collapsible header

`CollapsibleScreen` puts the navy header as the first row INSIDE the scroll view, so it leaves with the
content (no fixed header, no reserved gap, no overlap). A shared-value fade/rise (opacity 1→0.55,
translateY 0→-12 over the first ~120–160 px) smooths the hand-off. No React re-render occurs while
scrolling. Verified on Earnings by scrolling 320 px: the header is gone and the payout card sits at the
top edge — screenshot `06-earnings-wallet-scroll-2.png`. The same shell now wraps Profile and KYC.

## 5. Validation

- `npx tsc --noEmit` → 0 errors.
- `npx expo lint` → 0 errors, 0 warnings (one unused import removed).
- `npx jest` → 9 suites / 91 tests passed.

## 6. Screenshots (390 × 844 @2x = 780 × 1688, web render of the current source)

`Documentation/worker-screen-audit/`:
- `06-earnings-wallet.png` (top)
- `06-earnings-wallet-scroll-2.png` (scrolled — header collapsed, no gap)
- `07-worker-profile.png`
- `11-kyc-documents.png`

## 7. Remaining defects / blockers

- The brief's ideal reference image for these three screens was not supplied; layout follows the written
  spec plus the established SWON header/card language.
- Captures are a Chromium render of the same components (no device attached), and the mock API supplies
  the data, so no Android status bar appears.
- KYC step rail highlights the current stage from existing state (details / uploaded / verified); it is
  decorative and drives no workflow.
