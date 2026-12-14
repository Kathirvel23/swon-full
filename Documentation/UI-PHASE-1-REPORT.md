# SWON UI — Phase 1: Design Foundation (Navy + Mint)

**Date:** 2026-11-02
**Scope:** design tokens, typography, and the shared component library only. No screen was redesigned, no API/auth/navigation/business logic was touched.
**Files changed:** 13 (all listed in §7). **New source files:** 0.

---

## 1. Inspection report (done before any edit)

Confirmed by reading the repository, not from filenames:

| What | Reality |
|---|---|
| Token file | `src/constants/theme.ts` (355 lines) — the single source. Exports `Colors{light,dark}`, `Fonts`, `Spacing`, `Radius`, `TypeScale`, `Motion`, `Elevation`, `Gradients`, `MapStyle`, `Touch`. |
| Existing brand | **Teal**, not navy: `primary #0F766E`, `primaryDeep #0B4540`, `primaryLight #CCFBF1`, warm cream canvas `#F6F3EC`. |
| Shared components | 24 files, **65 runtime exports + 22 type exports**. `Button`/`Card`/`Screen` live in `screen.tsx` (not `ui.tsx`) — confirmed by import paths, not by name. |
| Duplicates found | 4 section-heading implementations, 5 status pills, 3 byte-identical `Pay` rows, 6 copies of `rupees()` (2 different roundings), 2 `WeekChart`, 2 `GradientAvatar`, 2 `StatBox`, 2 `CountRow`, 2 `SeatRow`, 2 `DayChips`, 3 wordmark-size constants. |
| Hardcoded colours | 19 hex hits outside `theme.ts`; **9 real values** in 3 files (`SplashScreen` SVG stops, `verification-badge`, `worker/profile`). The rest were comments. |
| Existing spacing/radius/elevation | 4dp grid + 7-step radius scale + 6 elevation tokens already existed and were mostly respected; **elevation was the best-disciplined** (66 `Elevation.card` uses, only 5 raw `shadowOpacity`). |
| Shared by Worker + Host | Only 4 of 33 screens (`complaints`, `inbox`, `prefs`, `verify`) plus all of `src/components/`. |
| Must not be touched | `Screen`'s pathname→role derivation, `TabBar`'s `router.navigate` targets, `Button`'s `accessibilityLabel`/`accessibilityState`/`disabled`/`loading` contract, `TextField`'s `onFocus`/`onBlur` pass-through, and the `statusColors()` fallback. All preserved verbatim. |

**Two constraints discovered that shaped the work:**
1. `const light` must **not** be `as const` — `const dark: typeof light` relies on widened `string` types. Adding `as const` breaks ~90 lines with `TS2322`.
2. `fieldBoxFocus` must **recolour only**. Changing `borderWidth` on focus moves the native `TextInput` on New Architecture and drops focus (already documented in the file). Every new focus state follows that rule.

---

## 2. Token architecture

Same architecture, same file, same export names — values replaced and missing semantic roles added. **Zero imports broke** (`tsc` clean on first full pass).

### Colour roles

| Role | Before | After | Note |
|---|---|---|---|
| `primary` | `#0F766E` | **`#0F1E3D`** | approved navy |
| `secondary` | — | **`#1E3A8A`** | approved secondary blue (new key) |
| `primaryDark` | `#115E59` | `#1E3A8A` | aliased to secondary blue, keeps 43 call sites working |
| `primaryDeep` | `#0B4540` | `#0A162D` | splash / OTP / boot field, derived from navy |
| `primaryLight` | `#CCFBF1` | `#A7F3D0` | soft mint |
| `accent` | — | `#14B8A6` | mint (new) |
| `accentSoft` | — | `#A7F3D0` | mint that carries navy text (new) |
| `accentTint` | — | `#E8FBF5` | pale mint surface (new) |
| `accentInk` | — | `#0F766E` | mint-family **ink** for text/icons (new) |
| `background` | `#F6F3EC` | `#F3F6F9` | cool canvas |
| `card` / `surface` | `#FFFFFF` | `#FFFFFF` | + `surface` added as the preferred name |
| `text` | `#10201E` | `#101828` | |
| `textMuted` | `#4F5F5C` | `#667085` | |
| `border` | `#E4DDD0` | `#E4E7EC` | decorative only |
| `borderStrong` | — | `#7E8A9C` | **control edge**, 3.23:1 (new) |
| `success` / `warning` / `danger` / `info` | `#15803D`/`#B45309`/`#B91C1C`/`#1D4ED8` | same /same/same/`#2563EB` | info re-pointed to the approved blue |
| `successSoft` `warningSoft` `dangerSoft` `infoSoft` `neutralSoft` | partial | all added | semantic surfaces |
| `skeleton` | `#E7E3D7` | `#CDD6E1` | 1.47:1 on white so it is perceivable |
| `disabledBg` / `disabledText` | `#C9CFC7` / — | `#EEF1F5` / `#5F6B7D` | 4.77:1 label |
| `orange` | `#C2762B` | `#A9631F` | white text on it was 3.55 |
| `status.*` | teal-derived | re-derived by meaning | 30 pairs, all ≥4.5 |

### New token groups (the brief's "organise into" list)

- **Borders** — `Border = { hairline, thin, control, focus }`
- **Controls** — `Control = { sm 36, md 48, lg 56, touch 48 }`
- **Component states** — `State = { pressedOpacity, dimmedOpacity, focusRingWidth, hitSlop }`
- **Icon sizes** — `IconSize = { xs 12, sm 16, md 18, lg 20, xl 22, hero 26, display 32 }` (replaces 12 ad-hoc sizes)
- **Weights** — `FontWeight = { regular…heavy }`
- **Text roles** — `Type = { display, screenTitle, section, cardTitle, titleSm, body, bodyStrong, secondary, caption, label, button, money }` (family + size + line-height in one token)

### Gradients / map

`Gradients.teal` → navy pair `['#1E3A8A','#0F1E3D']`; `deep` → `['#0F1E3D','#0A162D']`; `money` → green pair (no teal stop); `mint` added; `MapStyle` moved from warm cream/green to cool neutral grey-blue.

---

## 3. Deviations from the approved values (each measured, not guessed)

Every approved value was tested before being used. Six needed a change; all are documented here so they can be vetoed.

| # | Approved | Shipped | Ratio that forced it |
|---|---|---|---|
| 1 | Neutral border `#E4E7EC` as the input edge | **`border #E4E7EC` kept for hairlines; `borderStrong #7E8A9C` (3.23:1) used for every control edge** | `#E4E7EC` on `#F3F6F9` = **1.14:1**; WCAG 1.4.11 needs 3:1. This was the audit's #1 defect — inputs read as "no field here" outdoors. |
| 2 | Mint Accent `#14B8A6` for accents | Mint kept exactly, but **never** carries white text and is **never** used as an icon/text colour on light | white on `#14B8A6` = **2.49:1**; mint on white = **2.49:1**. Added `accentInk #0F766E` (5.47:1) for mint-family text/icons. |
| 3 | Success `#15803D` | value kept; its **soft surface** is `#ECFDF3`, not the old `#E6F4EA` | `#15803D` on `#E6F4EA` = **4.42:1** (the old HIRED/ACTIVE chips failed) |
| 4 | (inherited) `orange #C2762B` | **`#A9631F`** | white on it = **3.55:1**; also failed 4.5 as ink on white. Now 4.68 both ways. |
| 5 | Nothing on disabled | `disabledBg #EEF1F5` + `disabledText #5F6B7D` | old white-on-`#C9CFC7` = **1.59:1** (invisible disabled state). Now 4.77:1 while reading clearly muted. |
| 6 | Nothing on skeletons | `skeleton #CDD6E1` | old value was **1.28:1** on white — the loading placeholders the team built were not perceivable |

`primaryDeep #0A162D` is the one derived value: the splash/OTP field needs to sit a step below `#0F1E3D` so the header gradient has range. It is a darkening of the approved navy, not a new hue.

---

## 4. Typography

**Family: unchanged.** Manrope (body), Bricolage Grotesque (display/numerals), Noto Sans Tamil + Devanagari (Indic). All bundled, so Tamil/Hindi rendering is byte-identical to before — verified by the locale-parity test still passing.

**Scale extended, values preserved** so the ~400 existing call sites keep their layout:

| Step | Size/LH | Use |
|---|---|---|
| `caption` | 12/16 | metadata only |
| **`label`** (new) | 13/18 | form labels, chip labels, dense row values |
| `bodySm` | 14/20 | smallest size for copy the user must act on |
| `body` | 16/24 | reading default |
| **`cardTitle`** (new) | 16/22 | card / list-row titles |
| **`section`** (new) | 17/24 | section headings |
| `titleSm` | 18/24 | sheet titles |
| `title` / **`screenTitle`** | 22/28 | screen header |
| `display` | 30/36 | |
| `heroAmount` / `mega` | 34/40, 44/48 | money / timer |

**Weight discipline:** components now select a family token (`Fonts.bodySemi`) instead of pairing a bundled family with raw `fontWeight`, which is what produced uneven synthetic weights on Android. The two heaviest offenders were fixed: card titles (`800` uppercase → `600` sentence case) and button labels (`800` → `600`).

Two sub-12px overrides were removed (`chartValue` 10px, `chartLabel` 11px → 12px).

---

## 5. Shared components changed

| Component | Change |
|---|---|
| **`Button`** | `primary` = navy + white; `secondary` = soft mint + navy (12.86:1); **`outline` added** = white + visible border; `danger` = danger-soft + danger ink; `ghost`, `warm`, `money`, `onDark` kept. **Default variant is now `outline`**, so the 90 unlabelled buttons keep their neutral look instead of turning mint. Disabled now sets the disabled ink instead of leaving white-on-grey. Pressed = opacity only (removed translate+scale). Labels `800` → `600`. Shadows softened. |
| **`Card`** | White surface, `#E4E7EC` hairline, radius 18, padding 16, whisper shadow. Title changed from 12px **uppercase grey** → 16px sentence-case primary text. |
| **`Screen`** | Header/canvas now on the cool canvas; unchanged behaviour (pathname→role, tab bar, fullBleed). |
| **`StatusChip`** | Now reads the re-derived status map; the pastel border is still derived from the ink (no per-status hardcoding). |
| **`SearchBar`** | Border = control edge (`borderStrong`), navy focus, border **width constant** so the field cannot shift. |
| **`Chip`** | Unselected = white + control border; selected = **soft mint fill + navy edge + navy label** (was a navy block). |
| **`CategoryShortcut`** | Tile background unified to `accentTint`; the glyph keeps its per-category tone. |
| **`IconButton`** | Control-edge border, 48dp. |
| **`TextField`** | `borderStrong` edge, navy focus (recolour only), new `hint` and `disabled` props, `Type.label` label, `Control.md` height. |
| **`Avatar`** | `accentTint` fill with navy initials (was `tint` + `primaryDark`). |
| **`SectionHeading`** | `Type.section`; action link is `Type.label` bold navy. |
| **`EmptyState`** | Restyled (mint icon tile, navy glyph, navy CTA at 48dp). Still exported, still **not yet adopted by any screen** — that is Phase 2. |
| **`SegmentedTabs`** | Neutral track, navy active segment. |
| **`ProgressBar`** | **Mint fill** on a neutral track for the primary tone (mint's intended job); semantic tones keep their own colour. |
| **`MetricTile`** | Mint-tinted surface, hairline border, navy value. |
| **`ActionRow`** | Mint icon tile with navy glyph. |
| **`TabBar`** | Navy active icon + navy active label, **restrained mint pill** behind the active glyph (the only mint on the bar), muted inactive, 12px labels (was 11px), 22px icons, removed the active-item translate. |
| **`Dropdown` / `DateField`** | Control-edge borders, navy "value set" edge, neutral scrim, mint selected row, icon sizes from `IconSize`. |
| **`Toast` / `Timeline` / `Sheet`** | Rails and dividers moved to `border`; sub-12px chart labels removed. |
| **`VerificationBadge`** | 6 hardcoded values → 3 tokens (`onBrandSurface`, `onBrandVerified/Pending/Muted`), 11px → 12px, pill radius token, pressed opacity token. |
| **`SplashScreen`** | SVG halo stops `#CCFBF1` → `accentSoft` token. Geometry/timing untouched — the approved reveal is unchanged, only its colour. |

---

## 6. Validation

Every command below was run in `Mobile App/` after the final edit.

```
npx tsc --noEmit          → 0 errors
npx expo lint             → 0 problems (0 errors, 0 warnings)
npx jest                  → Test Suites: 7 passed, 7 total
                            Tests: 62 passed, 62 total
```

**Contrast re-measured from the shipped `theme.ts`** (script recomputes WCAG from the file, not from this document):

```
19 core pairs checked       → 0 failing
30 status chip pairs        → 0 below 4.5
input border on canvas      → 3.23:1  (needs 3.0)
input border on card        → 3.50:1
white on navy (primary btn) → 16.49:1
navy on soft mint (2nd btn) → 12.86:1
muted text on canvas        → 4.59:1
disabled label              → 4.77:1
skeleton on white           → 1.47:1  (was 1.28 — invisible)
```

**Token discipline:** `grep` for real hex literals outside `theme.ts` → **0** (was 9).

**Component surface:** exports unchanged at **65 runtime + 22 types** — nothing was removed or renamed.

**Visual check (web export at 390×844, real render, not a reconstruction):**

| | File |
|---|---|
| Login before | `Documentation/ui-phase1-screenshots/before-01-login.png` |
| Login after | `Documentation/ui-phase1-screenshots/01-login.png` |
| Role select before | `before-02-role-select.png` |
| Role select after | `02-role-select.png` |

The *before* pair was captured from the pre-existing `dist-local` build (dated before this change), so it is a genuine old build — not a mock-up. Confirmed in the images: before = dark **teal** button on **warm cream**; after = **navy** button on **cool pale blue-grey**, white cards, mint selection accents.

**Verified in the rendered screens:** navy primary button, cool canvas, white surfaces, mint accent on the selected/worker card, and a clearly-readable disabled CTA (was nearly invisible).

---

## 7. Changed files

Modified (13 — no new source files):

```
Mobile App/src/constants/theme.ts                        tokens + typography + borders/icons/states
Mobile App/src/components/screen.tsx                     Screen / Card / Button
Mobile App/src/components/ui.tsx                         SearchBar, Chip, CategoryShortcut, IconButton, TextField, Avatar
Mobile App/src/components/patterns.tsx                   SectionHeading, EmptyState, SegmentedTabs, ProgressBar, MetricTile, ActionRow
Mobile App/src/components/TabBar.tsx                     bottom navigation
Mobile App/src/components/inputs.tsx                     Dropdown, DateField
Mobile App/src/components/feedback.tsx                   Toast, Timeline, chart labels
Mobile App/src/components/verification-badge.tsx         hardcoded values -> tokens
Mobile App/src/components/SplashScreen.tsx               SVG halo -> token
Mobile App/src/app/worker/profile.tsx                    3 hex literals -> tokens (no layout change)
Mobile App/app.json                                      expo-splash-screen backgroundColor
Mobile App/android/app/src/main/res/values/colors.xml    splashscreen_background / colorPrimary / iconBackground
Mobile App/splash-zoom-preview.html                      owner's motion preview, re-coloured to match
```

Created (documentation only): `Documentation/UI-PHASE-1-REPORT.md`, `Documentation/ui-phase1-screenshots/` (6 PNGs).

**Not touched:** any API module, `src/store/session.ts`, `src/lib/useRoleGuard.ts`, any route path, any query key, any form handler, validation rule, or the hiring/attendance/payment/KYC flows.

---

## 8. Unresolved issues

| # | Issue | Status |
|---|---|---|
| 1 | **No device test.** Pixels verified only in a static web export at 390×844, on 3 screens. The native splash hand-off, font rendering on Android, and any screen behind login were **not** seen. | Open — needs one APK pass |
| 2 | **The native splash colour is a build-time resource.** `expo start` will not show it; only a rebuilt APK/AAB will. Until then a device running the old APK shows teal, then navy. | Open — rebuild needed |
| 3 | **35 explicit `variant="secondary"` buttons are now mint.** That is the approved mapping, but it is a visible change on screens I did not open. Worth an owner look before Phase 3. | Review |
| 4 | **Card titles changed weight/case** (12px uppercase grey → 16px sentence-case). Affects all 35 `Card` uses. | Review |
| 5 | `design-kit` renders only its header on a web export (`innerText` 112) — **pre-existing**: the identical measurement comes from the pre-change `dist-local` build, so it is not a regression from this phase. | Pre-existing, noted |
| 6 | Dark mode still not switched on. `Colors.dark` is now a coherent navy counterpart, but no `useColorScheme` exists. | Deliberately parked |
| 7 | Duplicated primitives (4 headings, 5 pills, 3 money rows, 6 `rupees()`) are **untouched** — out of scope for Phase 1 per the brief ("do not refactor unrelated code"). | Phase 2 |
| 8 | Per-screen raw type sizes (24 distinct values, some 9–11px) still exist in screen files. Only the components were normalised. | Phase 2 |
| 9 | Third-party logos remain in `assets/jobs/warehouse.jpg` (Oxfam) and `delivery.jpg` (Grab). | Open, legal |

---

## 9. Phase 2 recommendation

**Do the consolidation before touching screens.** The foundation is now consistent, but the screens still re-implement it — so restyling them first would bake the duplicates in.

1. **One money formatter** (`src/lib/format.ts`): the 6 `rupees()` copies disagree (3 round, 3 don't → ₹451 vs ₹450.5). Pick one rounding, then delete 5 copies. *Needs a one-line owner decision.*
2. **One section heading / one status pill / one money row**: 2 are byte-identical, so this is a delete-and-import pass, roughly 600–900 lines removed with no visual change.
3. **Adopt `EmptyState` + loading states** on the 6 screens that have neither (Payments, Offers, Applications, Payouts, Prefs, Inbox). This is the biggest perceived-quality win left and needs no design work.
4. **Then** worker screens, then host screens, as the Phase 0 plan set out.

Doing 1–3 first means the screen redesign in Phase 3 is a restyle, not a rebuild.
