# SWON — Tier 1 Design Changes (Swiss × Soft UI, 50/50)

Scope: the five Worker tab screens only.
Source of truth for the look: `glass-preview.html` (approved direction, 50/50 balance).
This document is the implementation spec — no API, query, route, business-rule or i18n change is part of it.

Screens covered:

| # | Screen | File |
|---|--------|------|
| 1 | Home | `src/app/worker/index.tsx` |
| 2 | Explore Jobs | `src/app/jobs.tsx` |
| 3 | My Work | `src/app/attendance.tsx` |
| 4 | Earnings | `src/app/earnings.tsx` |
| 5 | Profile | `src/app/worker/profile.tsx` |

---

## 0. Shared foundation

Everything below is defined once and reused by all five screens. Screens never hard-code a shadow, radius or colour.

### 0.1 Tokens to add in `src/constants/theme.ts`

Additive only — no existing token changes value, so Host screens and any screen not migrated stay exactly as they are.

```
SoftCanvas   canvas   #EDF1F6      // page background for the 5 tabs
             face     #FFFFFF
             faceAlt  #F6F9FC      // gradient end of a card face
SoftRadius   card 16 · tile 14 · control 13 · pill 999
SoftShadow   shade   rgba(15,30,61,0.09)   offset 3 / 4   blur 10
             light   rgba(255,255,255,0.95) offset -3 / -4 blur 10   // simulated edge
SoftLine     rule    rgba(15,30,61,0.08)   // section rules, list dividers
             edge    rgba(255,255,255,0.90) // card rim
```

Existing tokens that stay as-is and are used by this work:

| Token | Value | Used for |
|---|---|---|
| `Colors.light.primary` | `#0F1E3D` | headers, numbers, primary text on cards |
| `Colors.light.accent` | `#14B8A6` | fills, active states, the header rule |
| `Colors.light.accentSoft` | `#A7F3D0` | mint surface that can carry navy text |
| `Colors.light.accentTint` | `#E8FBF5` | icon wells, soft mint blocks |
| `Colors.light.accentInk` | `#0F766E` | mint-family text/icons on light |
| `Colors.light.text` | `#101828` | body text |
| `Colors.light.textMuted` | `#667085` | secondary text |
| `Colors.light.line` | `#EFF2F6` | in-card dividers |

### 0.2 `SoftSurface` (new export in `components/patterns.tsx`)

React Native has one shadow per view, and Android has `elevation` only. The preview's paired shadow is reproduced as:

1. `shadowColor: #0F1E3D`, `shadowOpacity 0.09`, `shadowRadius 10`, `shadowOffset {3,4}` (iOS) / `elevation 3` (Android)
2. a 1px top + left edge at `rgba(255,255,255,0.9)` — this is what reads as the "light"
3. face = `expo-linear-gradient` `158deg`, `#FFFFFF → #F6F9FC`

Props: `raised | flat | pressed`, `radius`, `padding`, `style`.
Fallback if it looks flat on a real device: swap the single component to a `react-native-svg` drop-shadow filter (already installed). One file changes, not five screens.

### 0.3 Pressed / active treatment

There is no `:active` in RN, so the pressed look is the same three changes everywhere:

- face drops to `#EFF3F8`
- outer shadow removed
- 1px inner top edge `rgba(15,30,61,0.10)`

Applied to: search field, active chip, active tab pill, icon buttons, map locator, filter button.

### 0.4 Type scale (all five screens)

| Role | Font | Size / line | Tracking | Colour |
|---|---|---|---|---|
| Page title | `Fonts.display` | 25 / 31 | −0.6 | white on navy |
| Page subtitle | `Fonts.body` | 12 / 17 | 0 | white @ 62% |
| Section label | `Fonts.bodyBold` | 11.5 / 14 | +0.9, uppercase | `primary` |
| Card title | `Fonts.bodySemi` | 13.5 / 18 | −0.1 | `text` |
| Body / meta | `Fonts.body` | 11.5 / 16 | 0 | `textMuted` |
| Micro label | `Fonts.bodySemi` | 9.5 / 12 | +1.1, uppercase | `textMuted` |
| Big number | `Fonts.display` | 19 / 22 | −0.5, tabular | `primary` |
| Stat value | `Fonts.display` | 15 / 18 | −0.3, tabular | `primary` |

Rule: every number that can change (`₹`, counts, dates, ratings) uses tabular figures so columns line up.

### 0.5 Layout rhythm

16 screen gutter · 14 between cards · 24 between sections · 16 card padding · 13 row padding.
Rule: a section header is a label + a 1px `SoftLine.rule`, never a box.

---

## 1. Home — `src/app/worker/index.tsx`

| Element | Change | Spec |
|---|---|---|
| Navy header | Keep layout; add the accent rule | 2px mint bar along the bottom edge (`Colors.accent`), full width, clipped by the 24 radius |
| Greeting kicker | Uppercase micro label | 10.5 / 12, +1.2, white @ 50% ("GOOD AFTERNOON") |
| Name | Tighter, heavier | 16 / 21, `bodyBold`, −0.2 |
| Avatar tile | Rounded square, not circle | 42×42, radius 12, white @ 10% fill, 1px white @ 18% edge |
| Verified pill | Uppercase, outlined | 9.5, +0.8, mint 14% fill, mint 35% edge, text `#B7F3E7`, radius 6 |
| Search field | Pressed field | 46 high, radius 13, face `#F1F4F9`, inner top edge, placeholder 12.5 `textMuted` |
| Filter button | Raised, square | 46×46, radius 12, white face, `SoftSurface` raised; active count = 17px outlined mint chip at top-right, white fill, `accentInk` text |
| Category tiles | White cards, mint icon well | 4 across, gap 10; tile padding 11/6, radius 14, label 10 / 12.5 `bodySemi` centred; icon well 30×30 radius 9 `accentTint` with 1px mint 22% edge |
| Profile completion | Ring card | Card padding 16; ring 54 with 5px arc (`accent` on `rgba(15,30,61,0.07)`), % 11.5 tabular; title 13.5 `bodyBold`; copy 11.5 `textMuted` |
| FlashMatch | White card + mint left rule | 3px `accent` left edge, face `#F1FBF8`, 1px mint 28% border; icon well 32 radius 9 white; title 13.5 `bodyBold` navy; copy 11.5 `accentInk` |
| Wallet | Data block, not a card row | 2 columns, vertical 1px rule between; kicker 9.5 uppercase `textMuted`; amount 19 tabular `primary`; caption 10.5 `textMuted`; icon well 38 radius 10 `accentTint` right |
| Recommended rows | Standard row spec | padding 13; thumb 50×50 radius 11 mint tint; title 13.5 `bodySemi`; employer 11 + 12px verified tick; meta 10.5 tabular; pay right, 14 `bodyBold` navy + "/day" 9.5 |

Preserve: greeting name, unread badge logic, all card tap targets and their routes, wallet amounts (existing formatter), category selection.

---

## 2. Explore Jobs — `src/app/jobs.tsx`

| Element | Change | Spec |
|---|---|---|
| Header | Location line + accent rule | Location 11.5 white @ 62% with 13px pin; 2px mint rule at bottom edge |
| Search + filter | Same as Home | Pressed field 46; raised filter 46 with count chip |
| Filter chips | Hairline pills | 7/12 padding, radius 99, 11.5 `bodySemi`; idle: white face, 1px `SoftLine.rule`, `textMuted`; active: `accentSoft` face + mint 45% edge + `accentInk` text + pressed treatment |
| Map | Provider, config, permissions, coordinates: untouched | Only styling: marker bubble navy 26 radius 8, cluster mint 30 radius 9 with tabular count, locator 12px mint dot with 8px halo, controls 38×38 radius 10 raised |
| Results sheet | Raised panel | Top radius 22, face `#F7FAFD → #ECF1F8`, 1px white top edge, soft up-shadow; grab handle 36×3 `#D6DEE8` |
| Sheet header | Count + toggle | Count 13 `bodyBold` tabular; List/Map toggle 8/11 padding radius 8, mint tint, uppercase 10.5 |
| Category rail | White cards | 82 wide, radius 12, icon well 30 radius 8 mint tint, label 9.5 / 12 centred; active: `#F1FBF8` + mint 50% edge + pressed |
| Job cards | Premium row | padding 13, radius 16; thumb 50 radius 11; title 13.5 `bodySemi` 1 line ellipsis; employer 11 + verified tick; meta 10.5 tabular (dates · ₹/day · km); bookmark icon button right if already present |
| Empty / loading | Restyle only | Keep existing components and copy |

Preserve: `useExploreFilters` state, chip removal, filter sheet contents, marker projection, map/list switch, bookmark and card navigation, `photoSourceForCategory`.

---

## 3. My Work — `src/app/attendance.tsx`

| Element | Change | Spec |
|---|---|---|
| Status chips | Same pill spec as Explore | Applied (n) / Upcoming (n) counts stay live |
| Section header | Label + rule + count | 11.5 uppercase + 1px rule; count inside the label ("APPLICATIONS (2)") |
| Upcoming shift card | Mint-left-rule card | Same treatment as FlashMatch; title 13.5, meta 10.5 tabular |
| Application rows | Standard row spec | thumb 50 mint tint; title 13.5; employer 11; applied date 10.5 tabular; status pill right, uppercase 9 / 8 padding / radius 6, tone from existing `statusColors` |
| Past work row | Quiet card | White face, 1px rule, chevron 15 `#8A94A6` |
| Empty states | Keep component, restyle | icon well 40 mint tint, title 13 `bodySemi`, copy 11.5 `textMuted` |

Preserve: all four filter states, counts, navigation to job details, status derivation.

---

## 4. Earnings — `src/app/earnings.tsx`

| Element | Change | Spec |
|---|---|---|
| Summary | One hairline data grid | Total / paid / pending as three columns separated by 1px rules; kicker 9.5 uppercase; value 19–22 display tabular `primary`; no boxes inside the card |
| Trend chart | Keep data and maths | Axis labels 9.5 `textMuted` tabular; bars 6 radius, mint fill, navy for the current week; no new calculation |
| Payout card | Mint-left-rule card | Same treatment as FlashMatch; amount tabular |
| History rows | Flat hairline rows | 14 padding, 1px `line` divider, no shadow per row; amount 14 `bodyBold` tabular right; job title 13; date 10.5 tabular `textMuted`; status pill as above |
| Header | Collapsible shell unchanged | Keep `CollapsibleScreen`, only type and colour tokens change |

Preserve: rupee formatter, integer-paise handling, payout status action, every figure's source.

---

## 5. Profile — `src/app/worker/profile.tsx`

| Element | Change | Spec |
|---|---|---|
| Header | Same as Explore | Location/subtitle 12 / 17, mint rule |
| Identity card | Floating card | Overlaps header by 30, radius 20, `SoftSurface` raised, padding 16 |
| Avatar | Rounded square + camera badge | 60×60 radius 14 navy; camera badge 22 radius 7 mint with 2px white ring |
| Name row | Name + verified tick | 17 `bodyBold` navy, −0.3; tick 15 green |
| Worker ID | Monospace-ish meta | 11 tabular `textMuted` ("Worker · ID: …") |
| Edit button | Uppercase outlined | 7/11 padding radius 8, mint tint, mint 35% edge, 10.5 +0.6 uppercase |
| Stats | 4 columns, rules between | value 15 tabular `primary`; label 9 / 12 uppercase `textMuted`; 1px rule between columns; section separated by a 1px rule above |
| Completion card | Mint-left-rule card | Title 13 uppercase navy; % 13 tabular; track 9 high `#E7EDF3` with inner top edge; fill `accent` |
| Quick tiles | 4 across | 32 icon well radius 9 mint tint; label 9.5 / 12; white face radius 14 |
| Management rows | Divider list | 14 padding, 1px `line` between, icon well 36 radius 10 mint tint, title 13 `bodySemi`, copy 10.5 `textMuted`, chevron 16 `#8A94A6` |

Preserve: earnings guard, `publicId` guard, completion percentage source, all destinations (documents, KYC, prefs, payments, history, ratings).

---

## 6. Tab bar (shared, all five screens)

- Bar: white → `#F3F6FA` face, 1px white top edge, soft up-shadow, 72 high.
- Idle tab: icon 20 `#8A94A6`, label 10 `bodySemi` `textMuted`.
- Active tab: 40×26 mint tint pill with 1px mint 35% edge + pressed treatment, icon navy, label 10 `bodyBold` navy.
- Tab keys, hrefs, order and labels: unchanged.

Host-side note: `TabBar` and the shared primitives are used by Employer screens too. Recommended: let them update app-wide (same system, no layout change). Alternative: add a `variant` prop and keep Host pixel-identical.

---

## 7. Do not change

APIs, query keys, payloads, Prisma/DB, auth, GPS and location permissions, map provider and camera config, search/filter logic, eligibility, application and attendance rules, bookmark rules, rupee formatting and paise handling, routes, tab identifiers, i18n keys, Host screens, employer flows.

If a visual requirement needs a new field or rule, stop and report it instead.

---

## 8. Verification per screen

1. `npx tsc --noEmit` → 0 errors
2. `npx expo lint` → 0 errors / 0 warnings
3. `npx jest` → 9 suites, 91 tests still green
4. Web export against the mock API, viewports 390×844 (primary), 360×800, 412×915
5. Screenshots → `Documentation/ui-softui-tier1/`: default, scrolled, active filter, expanded sheet (Explore), empty state
6. Visual compare against `glass-preview.html` and check: header rule, section rules, tabular alignment, mint only as tint, no white text on mint
7. Release APK for on-device feel (shadows are the one thing a browser cannot prove)

## 9. Known limitations to report honestly

- RN/Android cannot do a true paired box-shadow; the white "light" is a 1px edge, not a second shadow. It reads ~90% on device, ~100% in the web build.
- Soft shadows on long lists cost frames on low-end Android — long feeds therefore use flat hairline rows.
- Depth almost disappears in direct sunlight; layout and contrast must carry the design outdoors, which is why no information depends on a shadow.
