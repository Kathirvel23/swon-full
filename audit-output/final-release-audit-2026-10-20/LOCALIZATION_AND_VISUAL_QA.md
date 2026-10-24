# Localization and Visual QA

**Languages:** English (`en`), Tamil (`ta`), Hindi (`hi`).
**Runtime:** `Mobile App/src/i18n/index.tsx` — `LocaleProvider`, `useT()`, SecureStore key `wb.locale`, device detection via `Intl`, English merge fallback.
**Parity:** 589 keys per locale; Jest test enforces missing/extra/kind parity — **PASS**.

## 1. What is verified

| Capability | Status | Evidence |
|---|---|---|
| Language selector UI | Implemented — **worker profile only** | `worker/profile.tsx` (`LOCALES`, `setLocale`) |
| Persistence across restart | Implemented | SecureStore `wb.locale`; `locale.test` |
| Device-language suggestion | Implemented | `deviceLocale()` via `Intl` |
| Unsupported device language → English | Implemented | `normalizeLocale` |
| Missing key → English copy (no raw key) | Implemented | `mergeMessages` + parity test |
| Switching does not log out | By design (locale state separate from session) | code inspection |
| Works for both roles | **NO** — employer has no selector | grep: no `LOCALES`/`setLocale` in `employer/*` |
| Screen coverage | **PARTIAL** — 7 files use `useT`, 30 use `en` | grep counts |

## 2. Screens still English-only (localization gap)

`app/attendance.tsx`, `app/applications.tsx`, `app/complaints.tsx`, `app/earnings.tsx`, `app/design-kit.tsx`, `app/dev.tsx`, `app/offers.tsx`, `app/employer/earnings/[publicId].tsx`, `app/jobs.tsx`, `app/employer/attendance/[publicId].tsx`, `app/employer/candidates/[publicId].tsx`, `app/job/[publicId].tsx`, `app/employer/index.tsx`, `app/worker/index.tsx`, `app/employer/payments.tsx`, `app/index.tsx`, `app/prefs.tsx`, `app/verify.tsx`, `app/inbox.tsx`, `app/rate.tsx`, `app/employer/jobs.tsx`, `app/employer/post.tsx`, `app/employer/profile.tsx`, `app/employer/quickhire.tsx`, `app/employer/workers.tsx`, `app/employer/queue/[publicId].tsx`, `app/employer/quickmatch/[publicId].tsx`, `components/kycGate.tsx`, `components/LocationPicker.tsx`, `components/marketplace.tsx`.

**Impact:** selecting Tamil/Hindi changes auth screens and the worker profile only; every other screen renders English. This contradicts the stated three-language support.

## 3. Hardcoded UI strings (key screens, approximate occurrences)

| Screen | Occurrences |
|---|---|
| `earnings.tsx` | 19 |
| `attendance.tsx` | 10 |
| `employer/quickhire.tsx` | 9 |
| `applications.tsx` | 6 |
| `event-attendance/[publicId].tsx` | 5 |
| `employer/pay/[publicId].tsx` (new Phase 1) | 2 |
| `employer/earnings/[publicId].tsx`, `employer/queue/[publicId].tsx`, `employer/workers.tsx`, `employer/quickmatch/[publicId].tsx`, `employer/payments.tsx` | 1 each |

These are English literals that key-parity checks cannot detect. The new Phase 1 payment/payout screens are English-only.

## 4. Typography and glyph rendering

- Bundled fonts: **Bricolage Grotesque** and **Manrope** — both **Latin-only**. No Tamil/Hindi font asset exists in the repo.
- Expected behaviour: Android falls back to system fonts glyph-by-glyph; this usually renders Tamil/Devanagari, but it is **UNVERIFIED** without a device.
- Risk: mixed typography, fallback inconsistencies, or missing glyphs on OEM builds.
- Recommendation: bundle **Noto Sans Tamil** and **Noto Sans Devanagari**, or verify system fallback on target devices.

## 5. Layout/visual checks

**Not performed on a device** — `adb devices` returned no attached emulator/device. Therefore the following are **UNVERIFIED**:

- clipping/truncation with longer Tamil/Hindi strings
- button/card overflow on narrow screens
- tab/header wrapping
- dialogs and bottom sheets fitting small screens
- font-scale accessibility (larger system text)
- keyboard obscuring inputs

Code-level mitigations observed: `numberOfLines` used on several rows, ScrollView-based screens, flexible row layouts. No automated layout test exists.

## 6. Screenshots

**None captured.** No emulator/device was connected. Do not treat this report as visual sign-off; a device pass is required.

## 7. Human translation review still required

- Commercial/legal wording, error copy, and all Tamil/Hindi strings require native-speaker review.
- The new payment screens have no Tamil/Hindi keys yet.
- Job descriptions, names, and employer-provided text must remain untranslated (correctly preserved today).

## 8. Defects found and corrections

| Defect | Severity | Action |
|---|---|---|
| Employer cannot change language | P1 | Not fixed (needs selector design decision) |
| 30 screens not wired to `useT` | P1 | Not fixed (broad mechanical migration; out of safe single-change scope) |
| Hardcoded English in key screens | P2 | Reported; not changed (requires copy/translation approval) |
| No Tamil/Hindi font coverage | P2 | Reported; requires font assets |
| Unicode BOM in new payment screen | P3 | **Fixed** |
| Dev hub reachable in release | P2 | **Fixed** (gated on `__DEV__`) |
