# SWON Mobile — Phase 1: Motion, Animation & Visual Depth

Scope: motion only. No screens redesigned, no colours/typography/spacing tokens changed,
no API, database or business logic touched, no navigation destinations changed.

## 1. What was already there (inspection result)

- Animation library: `react-native-reanimated` 4.5.1 (+ `react-native-worklets` 0.10.1) is
  already installed and used by the splash, tab bar, skeletons and the Explore sheet.
  **No new animation library was added.**
- Second motion system: RN `Animated` (JS driver) drives the Explore bottom sheet only.
  Left as is — it is gesture-linked and works.
- Navigation: expo-router `Stack`. Tab routes were **already configured as `animation: 'fade'`**
  at 200 ms (12 explicit `Stack.Screen` entries). There is **no flip / page-turn / perspective
  animation anywhere in `src`** — `grep -rniE "flip|rotateY|perspective|paper" src` returns only
  comments and an unrelated icon name. If the installed APK still shows a page-turn, that APK
  predates the fade config in the source.
- Bottom navigation: custom curved SVG bar + centre FAB in `components/TabBar.tsx`. Visual design
  untouched; the bar is rendered per screen (each tab is its own route), so it cross-fades with the
  screen rather than being a shared layer. Making it a true shared bar needs a Tabs navigator
  (route restructure) — out of scope for this phase and left alone.
- Press feedback: ~32 sites used opacity-only `pressed && styles.pressed`; shared `Button` and
  cards had a hard (non-animated) scale snap.
- Reduced motion: `useReducedMotion()` already existed in `components/motion.tsx`.

## 2. Global motion standards implemented

Added to `src/constants/theme.ts` (existing keys kept, nothing renamed):

- `Motion.fast = 140` — micro-interactions (press, chip toggle).
- `Motion.base = 220` — small component transitions (chips, tabs, toasts).
- `Motion.enter = 250` — content entrance.
- `Motion.screen = 270` — screen cross-fade + content entrance (was a bare 200).
- `Motion.sheet = 320` — large overlays / tab-bump settle.
- `MotionEasing.standard / out / inOut` — cubic-bezier arrays for reanimated.
- `MotionSpring.press / release / settle` — damped springs, no elastic overshoot.

All new motion is on the UI thread (reanimated) and is skipped when the OS reduced-motion
setting is on.

## 3. Changes by file

**`src/components/motion.tsx`** (existing module, extended — not a new file)
- `usePressScale()` — damped press-down (`withTiming`, 140 ms) + spring release.
- `AnimatedPressable` + `PressableScale` — one reusable press-feedback surface.
- `useScreenEnter(direction, enabled)` — tab content settles in from +/-14 px while the stack
  cross-fades; the tab bar is deliberately outside the wrapper so navigation chrome never moves.

**`src/components/screen.tsx`**
- `Button` now uses `PressableScale` (animated 0.97 scale + opacity). One change upgrades every
  call site.
- `Screen` resolves the tab direction once on mount (`TAB_ORDER`) and wraps the content area
  (ScrollView or full-bleed stage) in the entrance. A screen already in the stack never replays
  the entrance — that is what stops remount-style flicker.

**`src/components/TabBar.tsx`**
- Curved surface, bump geometry, colours, labels untouched.
- FAB rise now plays **once per app session** instead of once per tab screen (this was the visible
  "jump" on every tab switch).
- Selection pill paints in its final state on mount (it used to re-fade on every tab switch);
  it travels with the screen's cross-fade instead.
- Press springs use the shared `MotionSpring` presets; bump timings use `Motion.fast/sheet`.

**`src/components/ui.tsx`**
- `Chip`: selection now animates fill + border via `interpolateColor` (220 ms) instead of a hard
  swap, plus the shared press scale.

**`src/components/patterns.tsx`**
- `SegmentedTabs`: the active state is now ONE indicator that slides and resizes to the selected
  segment (220 ms, measured via `onLayout`) instead of a background repainted per segment.

**`src/components/marketplace.tsx`**
- `OpportunityCard` press uses `PressableScale` (0.985, spring release) instead of a static snap.

**`src/components/feedback.tsx`**
- `Toast` enters with `FadeInDown` at `Motion.base`.

**`src/app/_layout.tsx`, `src/app/worker/_layout.tsx`, `src/app/employer/_layout.tsx`**
- Tab-level fade duration moved from the literal `200` to `Motion.screen` (270 ms) so the native
  cross-fade and the content entrance use the same clock. Detail routes keep the platform push.

**`src/app/worker/index.tsx`** (Home)
- Home renders its own chrome (not `Screen`), so the ScrollView is wrapped in the same entrance —
  content settles, tab bar stays put.

**`src/app/(auth)/profile.tsx`**
- The "See all work types" expandable now animates its height/content change with a reanimated
  `LinearTransition` at `Motion.base`.

**Test infrastructure (not app behaviour)**
- `jest-config/reanimated-setup.js` + `setupFiles` in `package.json`: the library's own jest mock
  re-imports the native worklets initializer and fails on RN 0.86, so the setup supplies a minimal
  stand-in. Without it, any test importing a component that uses reanimated fails at import time
  (this is what the suite did after the first pass).

## 4. Screens and components covered

- Tab screens: Home (worker), Explore, My Work, Earnings, Profile (worker); Host Home, Jobs,
  Workers, Payments, Profile, Quick Hire — all get the 270 ms fade + directional content entrance.
- Shared surfaces: Button, Chip, OpportunityCard, Toast, SegmentedTabs, TabBar (pill, FAB, bump),
  expandable skills section.
- Status/loading/skeleton behaviour unchanged (Phase 2 owns skeleton/empty/error redesign).

## 5. Tests performed and results

1. `npx tsc --noEmit` — 0 errors.
2. `npx eslint` on every changed file — 0 errors, 0 warnings.
3. `npx jest` — 9 suites, **91 tests passed** (was 8 suites / 80 tests passing + 1 failing
   suite at import after the first pass; fixed by the reanimated test setup).
4. Static web export (`expo export --platform web`) — built and boots; routes to `/login`;
   `#root` has children; the login copy renders.
5. Login CTA geometry after the refactor: `height 56px`, `background rgb(15,30,61)`, `radius 14px`
   — the button is not unstyled. (First implementation DID break this: wrapping `Pressable` in
   `createAnimatedComponent` drops its function-style on web. The primitive was reworked to take a
   plain style + `pressedStyle` and the fix was re-verified on the rebuilt export.)
6. Press motion measured in the running export: transform `1` -> `0.97` while held -> spring back
   to ~`1` on release.
7. Release APK built (see artifact section) and its bundled JS checked for a marker from this pass.

## 6. What was NOT verified

- **Native tab transitions on a device.** The web export cannot log in (production OTP is
  SMS-only), so the authenticated tab screens were not rendered or filmed. The transition code is
  the same native-stack option that was already shipping (fade), with a new duration and a content
  offset; it still needs one pass on the phone.
- **Lower-end Android performance.** Animations are UI-thread and short, but no low-end device was
  available in this session.
- **Haptics.** `expo-haptics` is not installed; adding a native module is a dependency decision, so
  haptic feedback was deliberately not added in this pass.
- Sheet/modal types were left as they were (the shared `Sheet` already uses `slide`; pickers use
  `fade`). No modal was rebuilt.

## 7. Remaining issues / notes

- The tab bar is per-screen by architecture. It fades with the screen; a truly fixed bar (never
  fading, indicator sliding between tabs) requires moving to a Tabs navigator and re-homing the
  routes. That is a navigation change, not a styling one, and was intentionally not done.
- Two motion systems coexist (reanimated + one RN `Animated` sheet). The sheet is gesture-linked
  and correct; migrating it is optional and not worth the risk in this pass.
- The onboarding skills list is the only genuine expandable in the app; other "expand" affordances
  are modals/sheets.

## 8. Artifact

- Release APK: `Mobile App/builds/SWON-motion-phase1-2026-11-09.apk`
  (77,330,484 bytes, built 2026-11-09 23:47, arm64-v8a + armeabi-v7a).
- Staleness check: `find src app.json assets -newer <apk>` returns nothing — the APK is newer
  than every source file it claims to contain.
- Bundle proof: `assets/index.android.bundle` inside the APK contains `segmentIndicator`,
  `scrollWrap`, `PressableScale` and `useScreenEnter` (one hit each), so this pass's code is in
  the artifact.
- The APK carries a modern signing block (`APK Sig Block 42` present).
- Not installed: no device was attached (`adb devices` returned an empty list), so on-device
  verification is still the open item.
