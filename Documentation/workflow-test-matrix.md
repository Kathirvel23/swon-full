# SWON — Workflow Test Matrix

**Project:** SWON (WorkBridge)
**Status:** Living document — created 2026-10-11
**Last Updated:** 2026-10-11
**Legend:** PASS (automated) = covered by a passing automated test this session · PASS (static) = code-path traced + type/lint/build gates green, no runtime execution · NOT VERIFIED = explicitly not executed (reason given). No workflow below relies on mock data; all use the real API contract (`https://api.swon.in/api/v1` in production, local backend for dev).

## 1. Critical journeys

| # | Journey | Entry → exit | Evidence (2026-10-11) | Status |
|---|---|---|---|---|
| 1 | Launch & session hydrate | App open → role-based redirect | `session.test.ts` 5 cases (hydrate/restore/clear); guard waits for hydration (no cold-start bounce) | PASS (automated) |
| 2 | Phone → OTP → login | /login → POST /auth/otp/request → /otp → verify → tokens → /worker or /employer | otp.service.spec 7 + token.service.spec 7 (rotation/family replay); rate limits now on request+verify+refresh; e2e specs exist (not re-run this session) | PASS (automated) + NOT VERIFIED (device) |
| 3 | Role selection & onboarding | /role → /profile → /me/onboarding → home | completeness.spec 5; route guard redirects no-role accounts to /role | PASS (static) |
| 4 | KYC submit → admin review → decision | /verify upload+consent → admin KYC page → decision → status | kyc.domain.spec 23 (incl. encrypt/decrypt, attempts); admin blob fetch now has error/retry; documents admin-only (files IDOR fixed) | PASS (automated) |
| 5 | Discover → detail → apply | /worker → /jobs → /job/:id → Apply → queue shows applicant | jobs.domain.spec 25; stable idempotency key + single-flight Apply (double-tap = one POST) | PASS (automated) + NOT VERIFIED (device) |
| 6 | Host queue → hire/reject | /employer/queue/:id → decision → status + seat | applications.domain.spec 42; decision buttons disabled while pending | PASS (automated) |
| 7 | Crew formation & roster | /employer/workers → crew add/remove | staff.domain.spec 16 | PASS (automated) |
| 8 | Attendance → completion | check-in/out → sweep → COMPLETED | attendance.domain.spec 25; corrections now recompute durationMinutes (payout input) | PASS (automated) |
| 9 | Earnings → approve → mark paid | /employer/earnings/:id approve → /employer/payments mark paid | payments.domain.spec 26; @ZodBody min(1) on approve/mark-paid (empty batch → 400, not 500) | PASS (automated) |
| 10 | Ratings & reputation | rate screen → rating write | ratings.domain.spec 19 | PASS (automated) |
| 11 | Complaints raise → decide | /complaints → admin decision | complaints.domain.spec 13; admin UI now mirrors legal transitions | PASS (automated) |
| 12 | Quick Match / Quick Hire | create → accept/decline → hire | matching.domain.spec 20 + matching.service.spec 2 | PASS (automated) |
| 13 | 401 expiry recovery | expired access token → silent refresh → retry; refresh dead → clearSession → /login | client 401 path now clears session + emits expiry; guard redirects (static trace) | PASS (static) + NOT VERIFIED (device) |
| 14 | Admin console sign-in + moderation | OTP entry → stats → KYC/accounts/jobs/complaints/config/audit | tsc 0 + vite build 0; per-page fixes this session (debounce, abort, blob revoke) | PASS (static) + NOT VERIFIED (live click-through) |

## 2. Automated suites executed this session

| Suite | Command | Result |
|---|---|---|
| Mobile unit | `npx jest` (Mobile App) | 16/16 pass (2 suites) |
| Mobile types | `npx tsc --noEmit` | 0 errors |
| Mobile lint | `npx expo lint` | 0 findings |
| Backend unit/domain | `npm test` (vitest) | 235/235 pass (15 files) |
| Backend types | `npx tsc --noEmit` | 0 errors (was 15 — all test-file typing, fixed) |
| Backend lint | `npm run lint` (oxlint type-aware) | 0 warnings/errors |
| Admin types | `npx tsc --noEmit` | 0 errors |
| Admin build | `npm run build` | OK (268 kB / 83 kB gzip) |

## 3. Explicitly NOT verified this session (and why)

- **On-device Android behavior** (keyboard fix, guards, tab navigation, apply flows): no Android Studio/emulator (RAM constraint) and no physical device attached in this environment. All mobile changes are statically verified only — mark NOT VERIFIED until the owner's device pass.
- **Backend e2e suite** (`npm run test:e2e`, vitest + DB): not re-run this session; requires the local MySQL instance. Unit/domain suites cover the changed logic.
- **Live API click-throughs** against production `https://api.swon.in/api/v1`: not performed (no test accounts authorized in this pass; production was confirmed healthy/200 at the session start).
- **Notification delivery (M2) end-to-end**: outbox/channel specs exist (channels.spec 4); real SMS/push vendors are owner-gated.

Rules honored: no test was disabled, weakened, or mocked away to reach these numbers; where a test asserted a buggy behavior it was corrected against the spec, not the bug.
