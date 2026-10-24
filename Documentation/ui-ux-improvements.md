# SWON — UI/UX Improvements

**Project:** SWON (WorkBridge)
**Status:** Living document — created 2026-10-11
**Last Updated:** 2026-10-11
**Baseline:** the 2026-09-28 12-factor UI audit scored the shipped UI **3/10** (motion 0, graphics 1, theme 2). `UI_IMPLEMENTATION_PLAN.md` (U1–U12) drove the 2026-09-28→10-07 track: design tokens (`theme.ts`), 24-component library (`ui.tsx`/`feedback.tsx`/`motion.tsx`), tab navigation, brand splash/WingMotif, offline banner, five-state coverage, accessibility sweeps, admin U11 (0 hardcoded hex mobile-wide). This document covers the **2026-10-11 audit pass**, which fixed concrete usability defects found while auditing every screen (full inventory: `screen-inventory.md`; defects: `audit.md`).

## 1. Design system (Stage C) — already in place, reused throughout

- Tokens only (`src/constants/theme.ts`): colors/spacing/radius/motion; zero hardcoded hex in app code (verified sweeps 2026-10-07 and re-verified by lint/tsc 2026-10-11).
- Shared primitives: `Screen`, `Card`, `Button`, `StatusPill`, `EmptyState`, `ErrorState`, `LoadingState`, `Toast`, `Dialog`, `TabBar`. All 2026-11 fixes below reuse these — no one-off styles introduced.

## 2. Functional UX defects fixed (2026-10-11)

| Screen | Deficiency | Fix |
|---|---|---|
| Login | **Android keyboard appeared/disappeared repeatedly** on the phone field (window-pan + focus-autoscroll fight; no autofill hints) | `softwareKeyboardLayoutMode: resize`; `autoComplete="tel"` + `textContentType` on phone input; OTP input got `sms-otp`/`oneTimeCode` hints |
| Login | Long marketing-heavy screen diluted the primary action | Hero tightened (photo stage 148→116, headline scaled down), phone field made the hero element (56 pt box matching the lg CTA, 18/24 bold digits), 3 decorative stat boxes → one compact trust line; KYC pill kept (security) + i18n'd; copy moved to i18n; scrim rgba literal → token-derived `withAlpha` |
| OTP | No feedback when a resend succeeded | Green ✓ "New code sent" row for 2.5 s (timer cleaned on unmount), then countdown resumes; digits use display face (26/30, +0.5 tracking); verify stays the only primary action |
| Role selection / Onboarding | Inconsistent card radii/spacing vs auth flow; hardcoded strings | Tokens across (TypeScale/Radius/Spacing), chips + validation + area-picker strings i18n'd, employer form gains the worker-form lead note, modal backdrop → `Colors.light.scrim`; schemas/payloads/navigation unchanged |
| Worker home | Hardcoded English section titles; "Retry" mislabelled on the profile card | Section titles, greeting, "See all", week captions, search placeholder, pay suffixes, FlashMatch banner → i18n (en/ta parity **472/472** after pass, +29 keys each); "Retry" → "Refresh" |
| All screens | Tab taps grew an unbounded duplicate-screen stack (Back looped to the same tab) | `router.navigate` dedupes to the existing instance |
| Jobs / Complaints / Inbox | "Back" buttons inside tab screens popped to nothing | Role-aware navigate to owning tab home |
| Job detail | Double-tap on Apply fired two POSTs (duplicate application + double alert) | Stable idempotency key per job + single-flight guard + disabled/loading button |
| Application queue (host) | Hire/Reject fire-and-forget → duplicate decisions possible | `useMutation` pending state; all decision buttons disabled while in flight |
| Attendance (worker) | Double check-in/out taps | Busy-guard + disabled buttons |
| Worker profile | Flash toast leaked setState-after-unmount | Timer tracked + cleared |
| Status vocabulary | "HIRING" pill silently shown as "BOND" | Corrected to product term "Bond" (BRANDING.md) |
| Session expiry | Expired tokens left the app stuck on error text | Global 401→clearSession→/login recovery; role guards on worker/employer areas |
| Admin KYC review | Previous submission's name/docs lingered while a new one loaded; blob URLs leaked; failed doc fetch = infinite "loading" pill | Pane reset on open; blob URLs revoked; per-document loading/loaded/error + Retry |
| Admin search (Users/Jobs/Audit) | One request per keystroke + stale-response races | 300 ms debounce + AbortController |
| Admin sign-out | Button said "Reload session" but wiped tokens; server session survived 30 days | Renamed "Sign out" + real POST /auth/logout |
| Admin config | Stale local edits persisted after save | Edits cleared against fresh server values |
| Admin complaints | Status dropdown bled across cases, invalid transitions possible | Legal-transition list (mirrors server), per-case reset |
| Admin prod sign-in | Impossible (devCode-only path) | Real OTP-entry flow (dev auto-verify preserved) |

## 3. Visual/structural changes intentionally NOT made

Per the approved SWON direction (brand teal headers, card language, terminology): no wholesale reskin. Changes that would alter business UX without a proven problem (map-first explore redesign, dark mode, icon-set swap) remain plan items awaiting owner sign-off (`UI_IMPLEMENTATION_PLAN.md` §4 PROPOSED defaults).

## 4. Remaining UX work (tracked in remaining-issues.md)

- Loading skeletons + query-error UI on Verify/KYC; upload progress states (#19).
- Crew selector on host home formation (#20); per-card pending state in Quick Match (#17).
- Native dialogs instead of Alert-on-web (#21); hardcoded-English sweep outside polished screens (#22).
- Tamil runtime wiring after owner wording approval (#10).
- Android device pass to confirm keyboard/focus behavior on hardware (#25).
