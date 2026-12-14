# SWON — Tier 2 Design Changes (Swiss × Soft UI, 50/50)

Scope: the six Worker flow screens a worker meets in their first week.
Depends on Tier 1 foundation (`Documentation/TIER1-SOFTUI-DESIGN-CHANGES.md` §0). Nothing new is invented here — Tier 2 only consumes `SoftSurface`, `SoftShadow`, `SoftRadius`, `SoftLine`, the type scale and the pressed recipe.

Screens covered:

| # | Screen | File | Lines |
|---|--------|------|-------|
| 1 | Job details | `src/app/job/[publicId].tsx` | 1,077 |
| 2 | Offers (FlashMatch) | `src/app/offers.tsx` | 573 |
| 3 | Verify / KYC | `src/app/verify.tsx` | 530 |
| 4 | Inbox | `src/app/inbox.tsx` | 153 |
| 5 | Applications | `src/app/applications.tsx` | 398 |
| 6 | Rate | `src/app/rate.tsx` | 303 |

Global rule for this tier: **these are decision screens.** Depth stays quieter than on the tabs — a worker deciding "do I apply / do I accept a 20-minute offer / is my ID safe" must never be slowed down by decoration.

---

## 0. Shared deltas for all six

| Item | Rule |
|---|---|
| Page background | `SoftCanvas.canvas` `#EDF1F6` (same as Tier 1) |
| Cards | `SoftSurface` raised, radius 16, 1px `SoftLine.edge` rim |
| Sections | Label 11.5 uppercase + 1px `SoftLine.rule`; no boxed headers |
| Numbers | tabular everywhere (₹, seats left, countdown, rating) |
| Pills | uppercase 9 / padding 8, radius 6, tone from existing `statusColors` |
| Pressed | face `#EFF3F8`, shadow removed, 1px inner top edge — same as Tier 1 §0.3 |
| Motion | existing `motion.tsx` only; no new animation library |
| Icons | existing Ionicons, 1.7–2 stroke weights, no new icon set |

---

## 1. Job details — `src/app/job/[publicId].tsx`

This is the screen that converts. The sticky CTA is the most important element on it.

| Element | Change | Spec |
|---|---|---|
| Hero | Photo or category placeholder stays; add a scrim, no soft face | Existing image component and `photoSourceForCategory` untouched; scrim `rgba(15,30,61,0.35)` bottom 40% so the title reads |
| Title block | Display type | Title 22 / 28 `display`, −0.5, `text`; employer line 11.5 `textMuted` + verified tick 12 |
| `matchPill` | Keep both states, restyle only | Uppercase 9.5 / +0.8, radius 6, padding 4/8; OK = `accentSoft` + `accentInk`; not-OK = `#FDF4E7` + `#8A4B06` |
| Key facts row | New layout, same data | 3 columns (pay · duration · seats) separated by 1px `SoftLine.rule`; value 15 tabular `primary`; label 9 uppercase `textMuted` |
| `sectionTitle` blocks | Label + rule | 11.5 uppercase +0.9 + 1px rule, 10 below; body 12.5 / 19 `text`; section gap 22 |
| About / What you get / Requirements / Where / Employer | Restyle only, text untouched | Where block keeps the existing map; map config unchanged |
| Employer block | Row spec | 40 avatar tile radius 10 navy, name 13 `bodySemi`, meta 11 `textMuted`, chevron |
| "Your match" | Quiet mint card | `#F1FBF8` face, 3px `accent` left edge, 1px mint 28% border, radius 16 |
| Sticky CTA bar | Raised dock | Face white → `#F3F6FA`, 1px white top edge, soft up-shadow, radius 0, `insets.bottom` + 12 padding; primary button 52 high, radius 13, `primary` fill, label 13 `bodyBold` white; secondary (Saved) outlined 1px `SoftLine.rule` |
| Disabled / applied states | Must stay obvious | Disabled = `#E7EDF3` face, `textMuted` label, no shadow; applied = mint tint with tick, never a dead grey button |

Preserve: `canApply`, KYC gate, `applyKeyFor` idempotency, double-tap guard (`applyingRef`), error alerts, match calculation, map props, bookmark.

Edge to watch: the docked bar must clear the tab bar and the safe area; verify with the KYC sheet open (it overlays the same handler).

---

## 2. Offers / FlashMatch — `src/app/offers.tsx`

Time-pressured screen: the countdown is information, not decoration.

| Element | Change | Spec |
|---|---|---|
| Header | Same as tabs | Title 25 / 31, subtitle 12 / 17, mint 2px rule |
| `kicker` + `kickerTile` | Uppercase band | Label 9.5 +1.1 uppercase `textMuted`; tile 30 radius 9 `accentTint` with bolt icon |
| `flashCard` | White card + mint left rule | Radius 16, padding 14, 3px `accent` left edge, 1px mint 22% border, `SoftSurface` raised |
| `flashCardUrgent` | Same card, amber left rule | Left edge `#F59E0B`, face stays white; urgency carried by the rule + countdown, never by a loud fill |
| `fcThumb` | 44×44 radius 10 | `accentTint` face for placeholders; real photos keep the existing source |
| `fcTitle` / `fcMeta` / `fcPay` | Row hierarchy | Title 13.5 `bodySemi` 1-line; meta 10.5 tabular `textMuted`; pay 14 `bodyBold` navy right |
| `ringBlock` (countdown) | Calm dial | Ring 44, 4px arc, track `rgba(15,30,61,0.07)`; `ringTime` 12 tabular `primary`; `ringCap` / `ringSub` 8.5 uppercase `textMuted`; urgent arc `#F59E0B`, never red-mint mix |
| `actions` / `btnRow` / `btnGrow` | Accept primary, decline quiet | Accept 48 high radius 12 `primary` fill white 13 `bodyBold`; Decline 48 radius 12 white face + 1px `SoftLine.rule` + `textMuted` 13 |
| `btnFixed` | Full-width fallback | Same spec, 52 high |
| `closeBtn` | Ghost icon button | 40×40 radius 10, `rgba(15,30,61,0.04)` face, icon 20 `textMuted` |
| `contextNote` | Small print | 10.5 / 15 `textMuted`, no card |
| Empty state | Existing `EmptyState`, restyled | Icon well 48 `accentTint`, title 13 `bodySemi`, copy 11.5 `textMuted` |

Preserve: offer accept/decline handlers, countdown maths and refresh, expiry behaviour, one-offer-at-a-time logic, error surface.

---

## 3. Verify / KYC — `src/app/verify.tsx`

Trust screen. Here depth must read as "solid document", not "toy".

| Element | Change | Spec |
|---|---|---|
| Shell | Already on `CollapsibleScreen` + `BrandHeader` | Keep; apply new type tokens and the mint rule |
| Step rail (`steps` / `step` / `stepDot`) | Hairline rail | Connector 1px `SoftLine.rule`; dot 10 (done = `accent` fill + white tick, current = navy ring 2px, todo = `#D6DEE8`); label 9.5 uppercase |
| Upload tiles | Pressed slots, not floating cards | Face `#F1F4F9`, 1px `SoftLine.rule`, radius 14, padding 14; icon well 36 `accentTint`; title 12.5 `bodySemi`; state text 10.5 `textMuted`; uploaded state = mint tint + tick + filename 10.5 tabular |
| Status banner | Mint or amber card, left rule | Same treatment as FlashMatch / urgent card |
| Submit button | Primary, single | 52 high radius 13 `primary`; disabled `#E7EDF3` + `textMuted`, never a faded mint |
| Consent checkbox | Keep exact hit area | Visual only: 20 box radius 6, 1px `SoftLine.rule`, checked = `accent` fill + white tick |

Preserve: document pick/upload flow, consent handling, KYC submission, status derivation, gate behaviour that Job details depends on.

Do not soften anything a user must read before consenting (ID type, what is uploaded, retention copy) — those stay 12.5 / 19 `text` on white with no decorative depth.

---

## 4. Inbox — `src/app/inbox.tsx`

| Element | Change | Spec |
|---|---|---|
| Header | Same shell | Title 25 / 31 + mint rule; unread count in the subtitle, no badge on the title |
| Row | Flat hairline row (not a card) | padding 14, 1px `line` divider, no shadow; unread = 2px `accent` left bar + title `bodySemi` |
| Icon well | 36 radius 10 | `accentTint` for system, `#EEF2FB` for job, tint pair from existing mapping |
| Title / body | 13 / 10.5 | Title 1-line ellipsis; body 2-line clamp, 10.5 / 15 `textMuted` |
| Timestamp | Tabular | 9.5 `textMuted` right, relative time stays from existing formatter |
| Empty state | Existing `EmptyState` | Icon well 48, no shadow |

Preserve: read/unread mutation, deep links, pagination, existing empty copy.

---

## 5. Applications — `src/app/applications.tsx`

| Element | Change | Spec |
|---|---|---|
| `summary` | One hairline data grid | total / shortlisted / hired in 3 columns with 1px rules; value 15 tabular `primary`; label 9 uppercase |
| `chipRow` | Same chip spec as Explore | Idle white + 1px rule; active `accentSoft` + mint 45% edge + pressed |
| `wCard` (application card) | Row card + footer action | Radius 16, padding 13; avatar 40 radius 10; `wcName` 13 `bodySemi`; `wcId` 10.5 tabular `textMuted`; `wcStamp` = status pill (right, vertically centred) |
| `wcGrid` / `wcStat` | Divider grid inside the card | 2–3 columns, 1px `line` between; `wcStatValue` 13 tabular `primary`; label 9 uppercase `textMuted` |
| `tinyBtn` / `wcAction` | Quiet secondary | 34 high radius 9, white face, 1px `SoftLine.rule`, 11 `bodySemi`; pressed face `#EFF3F8` |
| `kyc` banner | Amber left-rule card | Same as urgent offer card; text 11.5 |
| `skelCard` | Match new radius and face | Skeleton blocks 8 radius, `#E8EDF3`; shimmer unchanged |

Preserve: status mapping, withdraw/cancel handlers, seat logic, KYC banner condition, navigation to job details.

---

## 6. Rate — `src/app/rate.tsx`

| Element | Change | Spec |
|---|---|---|
| `hero` | Compact, no big card | Employer + job line 12.5 `textMuted`; no shadow behind text |
| `heroStar` / `heroValue` / `heroCaption` | Big score | Value 30 / 34 `display` tabular `primary`; caption 9.5 uppercase `textMuted` |
| `starsRow` / `star` / `starOn` | 44pt tap targets, mint on | Star 32, gap 10; on = `accent` fill + 1px `accentInk` 25% edge; off = `#E7EDF3` fill; pressed = scale 0.94 via existing `pressed` style |
| `label` | Section label | 11.5 uppercase +0.9 + 1px rule |
| `tag` / `tagOn` | Selectable chips | 7/12 radius 99; on = `accentSoft` + `accentInk` + pressed |
| Note field | Pressed field | Face `#F1F4F9`, 1px `SoftLine.rule`, radius 13, min height 90, placeholder 12.5 |
| Submit | Primary | 52 radius 13 `primary`; disabled per existing rule |
| `error` | Unchanged colour, new spacing | `#B42318` 11.5, 8 above the button |

Preserve: rating validation, one-submission rule, tag options from the API, note limits, submit handler.

---

## 7. Do not change (all six)

APIs, payloads, query keys, idempotency keys, KYC gate, apply/accept/decline logic, countdown and expiry maths, upload and consent, attendance, rating rules, bookmark rules, rupee formatting, routes, i18n keys, map config, permissions, Host screens.

If a visual idea needs a new field or rule, stop and report it.

---

## 8. Verification per screen

| Screen | Extra proof required |
|---|---|
| Job details | Screenshot with CTA enabled, disabled/applied, KYC sheet open; confirm the dock clears the tab bar and safe area |
| Offers | One active offer, one urgent (countdown < 5 min), empty state; confirm the countdown keeps ticking after the restyle |
| Verify | Each of the 3 step states, upload in progress, uploaded, error banner |
| Inbox | Unread and read rows, empty state |
| Applications | All chip filters, shortlisted row, KYC banner visible |
| Rate | 0 stars (disabled submit), 4 stars, submitted state |

Then the standard gate for every screen: `tsc --noEmit` 0, `expo lint` 0/0, `jest` 9 suites / 91 tests, web export at 390×844 (+360×800, 412×915), screenshots into `Documentation/ui-softui-tier2/`, APK for on-device shadows.

---

## 9. Effort and order

| Step | Screen | Est. |
|---|---|---|
| 1 | Job details (includes the sticky CTA, the highest-value change in the tier) | 4 h |
| 2 | Offers | 3 h |
| 3 | Applications | 2 h |
| 4 | Verify / KYC | 2.5 h |
| 5 | Inbox | 1 h |
| 6 | Rate | 1.5 h |
| 7 | Proof, screenshots, report, APK | 2 h |

Total ≈ 2 working days after Tier 1 lands. Order matters: Job details first, because it is where the design pays for itself.

## 10. Honest limitations

- The countdown ring's soft shadow can make "3 seconds left" feel less urgent than a flat design would — that is why the urgent card switches its left rule to amber and keeps the numbers tabular and dark.
- Upload tiles that look "pressed into" the page can read as disabled. Mitigation: pressed face is only 2% darker than the canvas and the icon well plus border carry the affordance.
- Android renders `elevation` without colour control, so the amber/mint left rules do the semantic work, not the shadow.
- These six screens are the most state-heavy in the app; the restyle touches styles only, so every screenshot must be taken in a real state (not seeded bypass) — a passing build proves nothing here.

---

## 11. Implementation notes (as built, 2026-11-05)

Three decisions were taken during implementation and differ from the tables above. Recorded here so the doc matches the code.

1. **Offers keeps its dark navy stage.** The tables assumed a light page, but this screen is a full-bleed interstitial for expiring offers; inverting it would cost the "urgent" signal and risk contrast regressions on the one screen where a mis-tap costs money. The soft language is applied inside the stage instead: white cards, 16 radius, amber 3px rule on urgent offers, tabular countdown, uppercase reason chips.
2. **The soft canvas is opt-in.** `Screen` (and `CollapsibleScreen`) gained `canvas?: 'default' | 'soft'`. Only the Tier 2 screens pass `canvas="soft"`; Employer screens and unmigrated screens keep `#F3F6F9`, so nothing outside this tier moved.
3. **Long lists stay flat.** Inbox rows are hairline rows with a 2px mint unread rule, and the job-details schedule uses flat tint cells. Floating a card per row in a long list looks busier and costs `elevation` frames on low-end Android.

Also fixed while implementing (test-harness, not app): the mock API's offers fixture was missing `respondBy` (countdown rendered `NaN min`), and `GET /jobs/<id>` fell through to an empty object so Job details crashed with `reading 'name'`. Both were mock-server bugs; see `TIER2-SOFTUI-REPORT.md` §4.
