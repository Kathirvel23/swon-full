# SWON — App-Wide UI Polish (Pass 1)

Date: 2026-10-22
Scope: mobile app (`Mobile App/`), light theme only. No backend, schema, auth, payment or business-rule changes.

## 1. Summary

This pass refreshed the **central design foundation** and the highest-traffic surfaces rather than
rewriting screens one by one:

- Aligned the canonical light theme with the approved forest/teal + warm-cream palette, so every
  screen that consumes `Colors`, `Gradients` and status tokens inherits the new look.
- Unified status chips, gradients and surface/border tokens.
- Removed a duplicated dashboard-only palette and re-pointed it at the canonical tokens.
- Polished the Worker dashboard's header, search, category tiles and offers card (see §3).
- Improved shared touch targets and Explore-sheet geometry.
- Fixed a pre-existing i18n regression (Tamil missing keys) that was failing the locale test.
- Cleared 2 of 3 pre-existing lint warnings.

This is **not** a claim that every one of the 38 routes was individually re-designed. Screens inherit
the new foundation automatically; only the surfaces listed in §2 were hand-edited.

## 2. Screens and components actually polished

| Area | Work |
|---|---|
| Theme (`constants/theme.ts`) | Approved palette mapped into existing tokens; status map re-coloured; brand gradients refreshed |
| Worker dashboard (`app/worker/index.tsx`) | Dashboard aliases now use theme tokens; forest header, tighter hierarchy, compact category tiles, white offers card (green accent, mint icon), 14 px rhythm, 264 px carousel peek, 44 dp section-action targets |
| Explore / Jobs (`app/jobs.tsx`) | Bottom-sheet radius 18 → 24; Filters control 40 → 44 dp |
| Shared patterns (`components/patterns.tsx`) | Section action target 32 → 44 dp |
| Auth profile (`app/(auth)/profile.tsx`) | Fixed `Array<T>` style warning and a ternary-expression warning |
| Tamil locale (`i18n/ta.ts`) | Added missing `fieldHint`, `next`, `addressLine` keys (locale parity test) |
| All other screens | Inherit token changes (surfaces, text, borders, primary action, status chips). No screen-local edits made. |

## 3. Design tokens changed

| Token | Before | After |
|---|---|---|
| `primary` | `#174D38` | `#0F766E` |
| `primaryDark` | `#103B2B` | `#115E59` |
| `primaryDeep` | `#103B2B` | `#0B4540` |
| `primaryLight` | `#DCE9D7` | `#CCFBF1` |
| `tint` / `backgroundSelected` | `#EAF1E5` | `#E6F5F1` |
| `background` | `#F7F4EA` | `#F6F3EC` |
| `text` | `#17251D` | `#10201E` |
| `textMuted` / `textSecondary` | `#637067` | `#4F5F5C` |
| `border` | `#DEDCCF` | `#E4DDD0` |
| `success` | `#237A4B` | `#15803D` |
| `warning` / `amber` | `#A96516` | `#B45309` |
| `danger` / `coral` | `#B43B36` | `#B91C1C` |
| `info` / `blue` | `#315F9A` | `#1D4ED8` |
| `lavender` | `#7C6EA8` | `#6D5FA3` |
| `Gradients.teal` | `#174D38 → #103B2B` | `#0F766E → #0B4540` |
| `Gradients.money` | `#237A4B → #174D38` | `#15803D → #0F766E` |
| Status chips | legacy hexes | re-mapped to the tokens above with AA-safe pairs |

Dark-theme values were intentionally left untouched (out of scope for this pass).

## 4. Typography and iconography

- Audited font loading; Bricolage Grotesque (display) and Manrope (body/UI) remain unchanged — no
  runtime font changes.
- Icon set remains Ionicons; no icons replaced or added. Audit found no emoji used as UI icons.
- Hex-literal audit: no hardcoded colours exist outside `constants/theme.ts` (comments only).

## 5. Animations

- Audited `components/motion.tsx`: entrances use 240 ms fades, skeletons pulse, and **reduced motion
  is respected** (`AccessibilityInfo`). No new animations were added and no library was introduced.

## 6. Accessibility and responsive behaviour

- Section "See all" actions: 44 dp minimum height + hit slop.
- Explore Filters control: 44 dp minimum height.
- All existing labels, roles and disabled/busy states preserved.
- No fixed heights were added; the dashboard remains fully scrollable; carousels keep intentional peek.
- Runtime checks on small/large devices and EN/TA/HI text wrapping were **not** performed (see §9).

## 7. Files changed

```
Mobile App/src/constants/theme.ts                  palette + gradients + status colours
Mobile App/src/app/worker/index.tsx                dashboard tokens + offers card + targets
Mobile App/src/app/jobs.tsx                        sheet radius + filter target
Mobile App/src/components/patterns.tsx             section action target
Mobile App/src/app/(auth)/profile.tsx              lint fixes
Mobile App/src/i18n/ta.ts                          missing auth keys
```

## 8. Checks executed

| Check | Command | Result |
|---|---|---|
| Baseline typecheck | `npx tsc --noEmit` | **0 errors** (before and after) |
| Baseline lint | `npx expo lint` | before: 0 errors / 3 warnings · after: **0 errors / 1 warning** |
| Baseline tests | `npx jest --silent` | before: **1 failed / 40 passed** (`ta` missing keys) · after: **41/41 pass** |
| Metro/APK bundling | Gradle release build (earlier in session) | succeeded |
| Expo export check | `npx expo export --platform android` | **not completed** — exceeded a 5-minute limit in this environment; no result claimed |

The remaining lint warning is React Compiler's known incompatibility notice for React Hook Form's
`watch()` in `(auth)/profile.tsx`; it is not an error and the file is already opted out with
`'use no memo'`.

## 9. Remaining work / limitations

1. **No runtime visual verification in this pass** — the connected device was locked, so no
   screenshots were captured. The previous dashboard task was installed and launched on device.
2. **Tamil/Hindi wrapping** was not visually tested on a device; no fixed heights were introduced.
3. **Screen-by-screen manual audit was not exhaustive**: the 38 routes inherit the new tokens, but
   only the surfaces listed in §2 received bespoke edits. Employer-specific screens (post job,
   candidates, queue, payments) were inspected only at token level.
4. **Dark mode** intentionally untouched.
5. Screen-local radii and some custom pill/button styles remain; harmonising them is a follow-up.
6. Some screens show high-density information (attendance, candidate queue); a focused UX pass on
   those would add more value than global token changes.

## 10. Risks / recommendations

- The palette shift is app-wide by design; contrast was chosen to stay AA on white/cream, but a
  visual QA pass on device is recommended before release.
- Follow-up: audit employer high-density screens and normalize remaining screen-local radii,
  icon sizes and header spacing.
- Follow-up: add screenshot-based visual regression coverage for dashboard, explore, job detail,
  earnings and profile.
