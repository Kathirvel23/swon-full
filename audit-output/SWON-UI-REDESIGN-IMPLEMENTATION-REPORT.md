# SWON — UI Redesign Implementation Report

**Date:** 2026-10-21
**Scope enacted:** forest-green & cream design system, shared-component polish, full-screen locale wiring (EN/TA/HI), Tamil + Devanagari font support, release-safety re-verification, regression suites, Android release build.
**Visual verification:** no emulator/device was attached during this pass (none available in the environment). All claims below are source-verified; device-side manual checks are listed in §13.

**Honesty note on scope:** this repository carries substantial uncommitted work from earlier audit phases (V3 "Vibrant & Dynamic" token reskin already in `theme.ts`, per-screen prototype reskins). This session did not re-default that work — it verified it, fixed its broken chrome (see §2), and completed the redesign where it was missing (shared header system, locale wiring onto every screen, Indic fonts, mock-payment honesty labels, employer language selector, map styling). The file list in §9 is this session's footprint only.

---

## 1. Summary

1. **Fixed the half-migrated header chrome.** `Screen`'s header carried the new forest-green background with the old dark-on-dark title token (`primaryDeep` text on `primary` surface — unreadable). Per the brief's color rule 5/6 ("do not put a big green slab on every screen"), the shared header is now the **cream canvas** with dark ink titles, hairline border, and two-line wrapped titles for translated copy. Documents/actions bars that assumed white-on-green (glass buttons, on-brand pills) were re-tokened to sage/card surfaces with primary foreground. Custom hero screens (worker home, employer home, OTP) keep their intentional deep-green brand surfaces.
2. **Made the palette system real.** Elevation tokens still glowed retired teal (`#0F766E`); button lift now uses forest-green `#174D38`, sheet/pop shadows use deep `#103B2B`. Added `MapStyle` token — a calm cream/sage Google (Android) map style so markers and SWON chrome own the green, not the basemap. Selected map markers now invert to primary with white foreground; unselected markers keep their status pastel.
3. **Localization made real.** Discovery found 589 keys ×3 locales but 35 screens reading English directly. All 30 screen/component files that imported `en` were switched to the live locale (`activeMessages`) and each component now subscribes via `useT()` — a language switch re-renders every screen (30 files + `marketplace`, `kycGate`, `LocationPicker`). The two fully hardcoded screens (`/payouts`, `/employer/pay/[publicId]`) gained a new `payments.*` key block in all three locales. The **employer profile now has the same language selector** as the worker profile (shared `LOCALES` list, no duplicate state).
4. **Indic typography fixed.** Manrope/Bricolage are Latin-only; Tamil/Hindi glyph runs would fall back per-text-run (often tofu/broken shaping). Added Noto Sans Tamil + Noto Sans Devanagari (500/700), loaded at the root with the other families, and a build-time Babel pass + runtime `Text`/`TextInput` wrappers re-point `fontFamily` to the script-capable face when the locale is `ta`/`hi`. First bundle attempt failed because the Babel rule also rewrote files inside `node_modules` (expo's internal `AppEntryNotFound` uses `Text`, and the `@/` alias cannot resolve there) — the plugin now skips any path containing `/node_modules/`, verified by a transform-level smoke test (§10). Glyph coverage (U+0B85–, U+0900–, digit ranges) was verified by parsing the bundled TTF cmaps (§10).
5. **Mock checkout labelled honestly.** `/employer/pay` now shows a persistent "Test checkout — no real money moves." notice, all copy is translated, and mojibake currency glyphs (broken `₹`, `−`, `…`) in the old file were replaced with correct characters built from locale strings.
6. **Release safety re-verified.** `/dev` and `/design-kit` remain `__DEV__`-gated (dev shows a redirect notice, release builds return the "not available" card). Hex sweep outside `theme.ts` is comments-only.
7. **Screen-local hardcoded copy extracted.** Every module-level English constant used as visible UI copy was moved into the string tables and re-scripted from `useT()`: `earnings.tsx` (§w-earnings summary, banner, "How it works" sheet, payment rail), `attendance.tsx` (hero rows, site/approval notices, check-in code), `applications.tsx` (activity header, stamps, KYC badge + a11y), `worker/profile.tsx` & `employer/profile.tsx` (rows, trust bars, sessions), `employer/quickmatch/[publicId].tsx` + `employer/quickhire.tsx` (availability sheet, hold ring, intro), and `offers.tsx` (held ring, context notes). Only three intentional constants remain at module scope: `CONSENT_VERSION` (logic, must match the backend), `DEV_TEST_TOKEN` (dev-only), and a `—` placeholder.

> **Correction (2026-10-23):** the forest-green values in §2 below describe an intermediate
> experiment. The live palette in `Mobile App/src/constants/theme.ts` on 2026-10-23 is
> **teal `#0F766E` on warm cream `#F6F3EC`** (the V3 "Vibrant & Dynamic" direction, confirmed by
> the 2026-10-22 theme audit). Forest `#174D38` survives only in the dormant dark palette and
> the web elevation shadow. Read the code, not this table, when they disagree.

## 2. Final theme decisions (exact)

| Token | Value | Note |
|---|---|---|
| `primary` | `#174D38` | forest green (kept from prior phase) |
| `primaryDark` / `primaryDeep` | `#103B2B` | deep forest |
| `background` | `#F7F4EA` | warm cream page |
| `backgroundSelected` / `tint` | `#EAF1E5` | pale sage |
| `text` | `#17251D` · `textSecondary/textMuted` `#637067` | · |
| `card` | `#FFFFFF` | · |
| `border` | `#DEDCCF` · `line` `#ECE8DB` | · |
| `sage` | `#B9D4B5` · `sageSurface` `#EAF1E5` | · |
| semantic | success `#237A4B`, warning `#A96516`, danger `#B43B36`, info `#315F9A` | · |
| accents | orange `#C2762B`, blue `#315F9A`, lavender `#7C6EA8` | restrained tones; no neon |
| `Elevation.btn` | shadow `#174D38` α .35 / r9 y6 (native), rgba equivalent web | was teal glow |
| `Elevation.pop` | deep `#103B2B`-tinted | · |
| `Gradients.teal` | `['#174D38', '#103B2B']` | name kept for API stability |
| `Gradients.sun` | `['#E7D7B0', '#C2762B']` | de-neoned |
| `MapStyle` (new) | cream geom `#F4F1E6`, white roads `#FFFFFF`, sage parks, muted water `#D3E2DC`, transit hidden | Google/Android only |
| Fonts (new) | `tamil` `NotoSansTamil_500Medium`, `tamilBold` 700, `devanagari` `NotoSansDevanagari_500Medium`, `devanagariBold` 700 | · |

Type scale, spacing (4 pt grid), radii, and touch targets from the prior phase were audited and kept (cards 18, buttons 14, sheets 24, pill chips; `Touch.min` 48).

## 3. Shared components modified

| Component | File | Change |
|---|---|---|
| `Screen` | `components/screen.tsx` | cream header, ink title (dark on light), hairline rule, title wraps to 2 lines; safe-area kept; `fullBleed`, `tab`, `logo` unchanged |
| `Button` variants | `components/screen.tsx` | unchanged structurally; shadow token fixed (§2) |
| `Card` | `components/screen.tsx` | tokens unchanged (radius 18, hairline); verified against new palette |
| `TabBar` | `components/TabBar.tsx` | labels wrap to 2 lines (Tamil/host labels), 11/14 type, centered; 48 dp item height kept; routes untouched |
| `IconButton` | `components/ui.tsx` | 48 dp circle (was 44) — touch-target guideline |
| `StatusChip` / `Chip` / `SearchBar` / `TextField` / `Avatar` / `CategoryShortcut` | `components/ui.tsx` | audited — already token-driven under new palette; no logic change |
| `Text`/`TextInput` | `components/LocaleText.tsx` (new) | injects Indic body face for non-EN locales via Babel import rewrite |
| `OpportunityCard` | `components/marketplace.tsx` | body hierarchy = title → pay (+seats) → location → date → tags → CTA (pay row moved above meta per brief §4); locale-wired |
| `KycGateSheet` | `components/kycGate.tsx` | locale-subscribed |
| `Sheet`, `Toast`, `Timeline`, `CountdownRing`, `EarningsChart` | `components/feedback.tsx` | audited; token colors already resolve to the new palette; no behavioural change |
| Map layer | `components/OpportunityMapView.tsx` | `customMapStyle` (Android), loading indicator to `primary` on cream `background`; selected pin = primary/white; iOS Apple Maps keeps provider style (property not supported there) |

Consumers inspected after each shared change (grep across `src`): all `Screen` header consumers pass translated text; six files had header bars token-fixed (below).

## 4. Screen routes touched (visual/localization) this session

**Shared chrome fixes (header bars were styled for the old green bar):** `/applications`, `/jobs` (filters pill, recenter FAB 48 dp), `/earnings`, `/employer/jobs`, `/employer/attendance/[publicId]` (live pill).

**Locale wiring (mechanical, `useT` + live messages):** `/` index router, `/applications`, `/attendance`, `/complaints`, `/dev`, `/design-kit`, `/earnings`, `/inbox`, `/jobs`, `/job/[publicId]`, `/offers`, `/prefs`, `/rate`, `/verify`, `/payouts` (rewritten), `/worker` home, `/worker/profile` (already `useT`), `/employer` home, `/employer/jobs`, `/employer/post`, `/employer/queue/[publicId]`, `/employer/candidates/[publicId]`, `/employer/quickmatch/[publicId]`, `/employer/quickhire`, `/employer/workers`, `/employer/attendance/[publicId]`, `/employer/earnings/[publicId]`, `/employer/payments`, `/employer/pay/[publicId]` (rewritten), `/employer/profile` (+ **language selector**), plus shared `marketplace.tsx`, `kycGate.tsx`, `LocationPicker.tsx`.

**Visible-copy extraction (fully keyed in EN/TA/HI):** `/earnings` (summary, banner, "How it works" sheet, payment rail incl. the shared rail component + a11y label), `/attendance` (hero rows, eligibility/site/approval notices, check-in-code ring, stat labels), `/applications` (activity sub, "New" button, sent/accepted stamps, KYC badge copy + screen-reader text), `/worker/profile` + `/employer/profile` (row labels, trust bars, sessions, role switch), `/employer/quickmatch/[publicId]` + `/employer/quickhire` (hold ring, availability sheet, empty/loading, influencer-free intro), `/offers` (held ring, sub note, context note).

**Dark/green hero screens intentionally preserved:** worker home status band + hero (deep green = brand hierarchy per brief §2 rule 6), employer home hero, OTP brand field, role cards.

## 5. Localization & fonts

- Runtime: unchanged `LocaleProvider` (`SecureStore wb.locale`, device detection, English merge fallback). Locale publish now also updates the call-site-facing `activeMessages` before notifying subscribers.
- New Noto fonts load in `_layout.tsx` alongside Bricolage/Manrope; bundle gate waits on all 10 faces.
- New keys: `payments.payouts*`, `payments.pay*`, `mock*`, stamp/ref helpers ×3 locales (parity test enforces shape — green).
- Existing screens' Hindi file (`hi.ts`) rides the same `Messages` constraint (satisfies) — type-checked.

## 6. Accessibility

- Tab labels: 2-line wrap, no clipping in Tamil; centered.
- Screen titles wrap to 2 lines (`numberOfLines={2}`).
- `IconButton` 48 dp; recenter FAB 48 dp; tab items ≥48 dp; header action slots 44 dp remained where visual balance demands, but interactive controls meet 48.
- Attack on hardcoded English: icon-only controls already carried `accessibilityLabel`; new language sheet rows added `accessibilityRole/State/Label`.
- Helpers (`stylers`) unchanged gesture/animation behaviour; `Enter`, skeletons, reduced-motion paths untouched.

## 7. Functional behaviour explicitly preserved

Auth/OTP/MSG91 flow, phone validation, consent copy; session storage; role routes and 5-tab roles; KYC gate (server-authoritative); application/offer state machines; QuickMatch timers & waves; QR attendance generation/validation/approval/complete; earnings computations and commission snapshots; commission model & payment transition server-side; notification delivery; DB schema; deep links (`workbridge:///…`); provider config (maps key, app.config.js). The mock-pay screen remains the only money UI and is *now more* honest (explicit test notice), with zero provider/flow change.

## 8. Known defects / not completed → recommendations

1. **`/design-kit` and `/dev` copy is debug-English** by design (dev-only, gate verified) — recommended to leave.
2. **`t.payments.reference` retains the long ledger-label copy while the pay screen uses `refOf`** — semantics kept; fine, but a later copy pass could unify.
3. **Total parity count** is now ~600 keys/lang (567 top-level entries of the en tree plus status/record sub-objects; Ta/Hi mirrors are enforced by the parity test). Owner review of the new Tamil/Hindi phrasing is still recommended (per prior draft-status note in `ta.ts`).
4. **Android logged-emulator absent** → no pixel verification; §13 lists device checks.
5. **`Gradients.teal`/`Gradients.warm` names** are legacy names pointing at forest/warm values; a rename is possible but would touch ~30 files for zero visual gain — left as-is intentionally.
6. **web maps** use their own JS-bridge classes; `MapStyle` applies to the native Android `MapView` only (web styling would need the JS API's `styles` option — possible follow-up).
7. **The first release attempt (after the font-plugin work) failed on the `node_modules` rewrite described in §1.4** — fixed and re-verified; kept in the record because it demonstrates the value of a real bundle step over typecheck-only validation.

## 9. Files changed by this session (excluding pre-existing work)

**Theme & tokens:** `src/constants/theme.ts` (elevation glow, MapStyle, font tokens)
**Shared chrome:** `components/screen.tsx`, `components/TabBar.tsx`, `components/ui.tsx`, `components/marketplace.tsx`, `components/kycGate.tsx`, `components/OpportunityMapView.tsx`
**New runtime pieces:** `components/LocaleText.tsx`, `i18n/active.ts`, `i18n/localeFont.ts`, `babel.config.js`, `babel-plugins/locale-text.js` (with the `node_modules` guard), `scripts/wire-locale.js`, `scripts/verify-glyphs.js`, `scripts/babel-smoke.cjs`, `scripts/hardcopy-scan.js`, `scripts/list-consts.js`
**Locale data:** `i18n/index.tsx` (publish hook), `i18n/strings.ts`, `i18n/ta.ts`, `i18n/hi.ts` (payments key block + profileUi/apps/attendance/quickmatch extraction block)
**Root:** `src/app/_layout.tsx` (font loads)
**Screens:** header-bar fixes ×5 files (§4), locale wiring ×33 files, `/payouts` + `/employer/pay` rewrites, `/employer/profile` language selector, `login.tsx` dead-var cleanup.

## 10. Tests executed (real commands, real results)

| Command | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** (initial pass had `MapStyle` readonly-const type conflict → fixed by un-consting the array) |
| `npm test` (jest-expo) | **5 suites / 41 tests passed** (session, msg91, msg91-unconfigured, mapRegion, locale parity) — re-ran green after each copy-extraction batch |
| `npm run lint` | **0 problems** after removing 2 dead vars (`windowHeight`, unused `TypeScale`); re-ran green after final extraction |
| `node scripts/verify-glyphs.js` | **Tamil U+0B85–U+0B8A + digits OK; Devanagari U+0900–U+0910 + digits OK** (cmap parsed, not type-check trust) |
| `node scripts/babel-smoke.cjs` | project files get the `LocaleText` rewrite; **`node_modules/expo` files are left untouched** (asserts no injection — the exact defect that failed the first bundle) |
| `node scripts/hardcopy-scan.js 1` | module-level UI-copy constants remaining in `src/app`: dev token, consent version, one `—` placeholder — no visible copy |
| hex sweep `#[0-9A-Fa-f]{6}` outside `theme.ts` | comments only — zero styling literals in screens/components |
| Backend suites | **not touched** by this session; mobile-only changes. No mobile→backend contracts changed. |
| Screenshots / device render | **not possible** (no emulator; `adb devices` empty) |

## 11&12. Android build

| Item | Value |
|---|---|
| Result | ✅ **BUILD SUCCESSFUL in 6m 37s** (77 executions, 605 up-to-date) after one failed attempt caused by the node_modules rewrite (fixed, §1.4/§8.7) |
| Command | `$env:JAVA_HOME='C:\Users\kathi\Tools\jdk-21.0.12.1+1'; $env:EXPO_PUBLIC_API_URL='https://api.swon.in/api/v1'; $env:EXPO_PUBLIC_APP_ENV='production'; .\gradlew.bat :app:assembleRelease` |
| Metro bundle | **2,330 modules** (was 2,303 — +27 locale/font modules), bundled clean with the `locale-text` Babel plugin active |
| API base | `https://api.swon.in/api/v1` inlined; **0 LAN (192.168.0) / 0 dev (10.0.2.2) occurrences** (bundle grep) |
| New keys in bundle | spot-checks in the packager sourcemap: `Test checkout`, `Ready to approve`, `No payouts yet`, `Check-in code refreshes in`, Tamil `கட்டணம்`, `உள்நுழைவுக் கோடு`, Hindi `भुगतान स्थिति`, `पे-आउट` — all present |
| Fonts in APK | **52 `.ttf` resources** (./n/a hashed aapt names) — Bricolage/Manrope + the 4 Noto faces ride along |
| Artifact | `Mobile App/android/app/build/outputs/apk/release/app-release.apk` — copied to `Mobile App/builds/SWON-v1.0.0-20261021.apk` |
| Size | **121,389,414 bytes** (~115.7 MB, +1.2 MB vs 2026-10-20 build — locales/fonts) |
| SHA-256 | `0AC8EFCB5DAA9801EEFE38A59B0CBB587272B88CACA8F06D2100DF40E7DE5FDC` |
| Signing/config | unchanged from the 2026-10-20 report: debug keystore, minSdk 24 / targetSdk 36, universal ABIs, version 1.0.0 (1), payment provider mock-only |

## 13. Remaining manual device verification

1. Tamil/Hindi login + OTP + tab bar (2-line labels) + worker home hero (long translated copy); on-device confirm Noto Tamil/Devanagari render and conjunct shaping.
2. Employer profile → language selector → both locales re-render immediately (no stale screen).
3. `/jobs` map: cream roads, sage parks, selected marker contrast, 3-state sheet, filters pill on cream header.
4. Attendance: QR ring/CTA contrast on cream vs. status pills.
5. Payouts & mock checkout: mock notice, ₹ rendering, translated chips.
6. 200% display-scale on a long Tamil title (no truncation) + keyboard-safe login.
7. Reinstallability of release APK (`adb install -r`) sign conserving debug keystore (unchanged from prior audit).

## 14. Explicitly deferred (not silently dropped)

- Native splash icon still shows old wing shape — asset accepted by brand rule (no redraw without owner approval).
- ` LoginForm "The Arrival" animation remains as previously designed — no re-choreograph this pass.
- Custom web map styling (JS API `styles`), and `Gradients` renames (§8.5–6).
