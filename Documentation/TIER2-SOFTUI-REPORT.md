# SWON — Tier 2 Soft UI: implementation report

Date: 2026-11-05
Design: Swiss × Soft UI (50/50) — see `TIER1-SOFTUI-DESIGN-CHANGES.md` §0 for the foundation, `TIER2-SOFTUI-DESIGN-CHANGES.md` for the spec this implements.

Scope delivered: Job details, Offers, Verify/KYC, Inbox, Applications, Rate — presentation only.

---

## 1. Files changed

| File | What changed |
|---|---|
| `src/constants/theme.ts` | `SoftCanvas` / `SoftRadius` / `SoftShadow` / `SoftLine` tokens (added earlier, unchanged values, still additive) |
| `src/components/patterns.tsx` | `SoftSurface` primitive (was already present, now the reference for surface work) |
| `src/components/screen.tsx` | new optional `canvas?: 'default' \| 'soft'` — deepens the page colour only when a screen opts in |
| `src/components/collapsibleScreen.tsx` | passes `canvas` through to `Screen` |
| `src/components/ui.tsx` | `Chip` restyled: 1px hairline, 34 high, mint-tint active with mint ink (was a heavy 2px border + navy active) |
| `src/app/job/[publicId].tsx` | soft page canvas, soft `summary` + `section`/`flatCard` surfaces, uppercase section labels with hairline rules, compact pills, flat data cells, white raised CTA dock |
| `src/app/offers.tsx` | card depth + 16 radius, amber left rule for urgent offers, tighter type scale, uppercase reason chips, 10px chip radius |
| `src/app/verify.tsx` | `canvas="soft"`, soft cards, pressed input field, mint-tint selection chips, hairline step rail, smaller document thumbs |
| `src/app/inbox.tsx` | rows changed from cards to flat hairline rows, unread gets a 2px mint rule, uppercase count chip |
| `src/app/applications.tsx` | `canvas="soft"`, soft `wCard`, 40px rounded-square avatar, flat data chips, quieter "New" button, uppercase section label |
| `src/app/rate.tsx` | `canvas="soft"`, soft card, mint star fill, 44pt star targets, mint-tint tag chips, pressed comment field |

No API module, query key, handler, payload, route or i18n key was touched. No new dependency.

---

## 2. Per-screen result

**Applications** — soft cards on the deeper canvas, mint active chip, status pill outlined, three flat data chips (pay / dates / seats) with tabular figures, quiet `New` button. `Withdraw` / `View details` handlers untouched.

**Offers** — kept the dark stage deliberately (see §5). White cards on navy, 16 radius, amber 3px rule on the urgent offer only, countdown ring with tabular time, uppercase reason chips. Accept / View / Decline handlers untouched.

**Verify / KYC** — same three-step rail, now hairline; cards soft, ID field pressed into the card, consent copy at 11.5 and unsoftened (readability beats decoration on a consent screen).

**Inbox** — flat hairline rows instead of stacked cards, 2px mint rule for unread, uppercase unread counter. Read/mark-all mutations untouched.

**Rate** — 32px stars with 44pt targets, mint fill when on, mint-tint tag chips, pressed comment field, mint summary card with a left rule.

**Job details** — summary card overlaps the hero with 20 radius; section labels are uppercase with a hairline; requirement tags are mint-tint chips; schedule cells are flat data blocks with tabular values; the sticky CTA is now a white raised dock (was a dark bar).

---

## 3. Verification (real command output)

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean (0 errors) |
| `npx expo lint` | 0 errors, 0 warnings |
| `npx jest` | 9 suites passed, 91 tests passed |
| Web export (`expo export --platform web`) | succeeded |
| Screens (390×844, dsf 2) | captured and inspected — see §4 |
| Release APK | `builds/SWON-tier2-softui-2026-11-05.apk` — 77,101,700 bytes, built 01:42, arm64-v8a + armeabi-v7a |

Screenshots: `Documentation/ui-softui-tier2/`
`01-applications.png`, `02-inbox.png`, `03-rate.png`, `04-offers.png`, `05-verify.png`, `06-job-details.png`

All six were captured from the final build (web export served with an SPA fallback so deep links resolve), at 390×844 with `deviceScaleFactor 2`.

State at capture (mock API, port 8799): applications with APPLIED + SHORTLISTED rows, offers with one urgent (`12 min left`) and one waiting, verify at step 1 with the CTA below the fold, job details for `job_1`, rate + inbox in their empty states (the mock has no ratings and returns an empty notification list).

---

## 4. Defects found and fixed during verification

1. **`respondBy` missing from the mock offers fixture** → the countdown rendered `NaN min left to respond`. Fixed in `Documentation/tools/mock-api/swon_mock_api.py` (mock-only field, the app was always correct). Now renders `11:37` / `12 min left`.
2. **`GET /jobs/<id>` fell through to the empty object in the mock** (slash-count condition), so Job details crashed with `Cannot read properties of undefined (reading 'name')` and rendered a blank page. Fixed in the same mock file; Job details now renders. This was a mock-server bug, not an app bug — the blank `03-job-details.png` in the earlier audit had the same cause.
3. **Section headings on Job details were not uppercase** after the first pass: the screen has two heading styles (`sectionTitle` used by the six content blocks, `blockTitle` used by the match list). Both are now styled; the first pass only caught one.

No app-side runtime error was found.

---

## 5. Deviations from the written spec (and why)

- **Offers keeps its dark navy stage.** The spec assumed a light canvas, but this screen is a full-bleed interstitial for expiring offers; inverting it to a light page would have cost the "urgent, modal" signal and risked contrast regressions on the one screen where a wrong tap costs money. The soft language is applied inside the stage instead: white soft cards, 16 radius, amber urgency rule, tabular countdown.
- **Page canvas is opt-in, not global.** `Screen` gained `canvas="soft"`; only the Tier 2 screens pass it. Employer screens and any screen not yet migrated keep the existing `#F3F6F9`, as required.
- **`Chip` changed globally.** It is a shared primitive; the new hairline pill now also appears on Explore and any other screen using it. Same design language, no layout change.
- **Long lists stay flat.** Inbox rows and the job-details schedule cells use hairlines/tint blocks, not floating cards — better looks in a dense list and cheaper on low-end Android (`elevation` per row costs frames).

---

## 6. Not verified / open

- **On-device feel.** The APK builds, but nothing here was inspected on a physical phone in this session; shadows are the one thing the browser cannot prove (Android has `elevation` only). Radius, contrast and layout are verified; the 3–4px lift needs one look on a device.
- **Verify step 2/3 and upload states** were not captured because the mock account is already at step 1 with no document upload endpoint; the styles are shared with step 1, but that is an inference, not a screenshot.
- **Rate with real data** — the mock has no completed shifts, so only the empty state is captured. The star row is verified at 0 stars; filled states are style-only and untested visually.
- **Job details sticky CTA** — captured on `job_1` (no prior application). The applied/disabled variant is styled (`#E7EDF3` face, muted label) but was not screenshotted.
