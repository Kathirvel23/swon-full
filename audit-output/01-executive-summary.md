# Report 1 — Executive Summary

## What SWON is

SWON (repository: `WorkBridge/`) is a **temporary-workforce marketplace and workforce-management platform** for India, mobile-first (India phone numbers `+91[6-9]…`). It connects **Workers** (gig/daily/contract labour) with **Employers** (event crews, hospitality, logistics, retail, construction, etc.) and adds a full operational layer on top of matching: hiring, crew management, attendance, earnings, ratings, complaints, KYC and an admin console.

- **Mobile:** React Native + Expo SDK 57 (expo-router, TypeScript), single app with role-gated stacks for Worker and Employer (`Mobile App/`).
- **Backend:** NestJS + TypeScript REST API under `/api/v1`, MySQL 8 via Prisma (`Backend/`).
- **Admin:** separate Vite + React web console (`Admin/`).
- **Shared contracts:** Zod schemas + error catalog + notification event catalog (`packages/contracts/`).
- **Database design docs:** `Database/` (ERD, state machines, seed data).

## Who it serves

| Role | Description | Entry |
|---|---|---|
| Worker | Looks for daily/contract work; applies, gets hired, checks in, earns, rates | `(auth)` → `worker/*` |
| Employer | Posts jobs, finds/hires workers, tracks attendance, approves and records payouts | `(auth)` → `employer/*` |
| Admin | Reviews KYC, moderates jobs, handles complaints, oversees payments, edits config | `Admin/` web console |

## Main value proposition (as implemented)

1. **Verified identity on both sides** — KYC (ID + documents + consent) is required to *apply* (worker) and to *publish jobs* (employer); admin reviews every submission with audited document access.
2. **Structured hiring pipeline** — job lifecycle state machine, application queue with shortlist/waitlist/reject/hire/release, race-safe seat handling, crew roster.
3. **Fast matching** — server-scored candidate ranking with explainable reason codes, plus "Quick Match" (flash offers pushed to nearby available workers with a 30-minute accept window).
4. **Field operations** — rotating signed QR attendance, check-in/out windows, no-show and auto-checkout sweeps, employer day approval and audited corrections, on-site event-staff (attendance manager) role.
5. **Money tracking** — earnings computed from approved attendance, employer approval, record-only payouts with exact reconciliation and idempotency (no payment gateway; V1 is deliberately "compute, record, reconcile").
6. **Trust & safety** — double-blind ratings, complaints with payment holds, sanctions (warn/suspend/ban), reinstatement, append-only audit log.

## Current development and operational readiness

This is a **functionally broad, technically disciplined pre-launch product**, not a prototype.

| Dimension | Assessment |
|---|---|
| Backend feature coverage | Very high — 19 controllers, ~90 routes, 42 Prisma models, all core workflows implemented and unit/e2e tested |
| Mobile feature coverage | High — 37 route files covering both roles end-to-end; design-system + i18n (en/ta) present |
| Automated tests (run in this audit) | Backend **257 unit** (19 files) + **124 e2e** (12 files) all pass; Mobile **30** (4 suites) pass |
| Type/build/lint (run in this audit) | Backend `nest build` ✅, `oxlint` 0 warnings/0 errors; Mobile `tsc --noEmit` ✅; Admin `tsc + vite build` ✅; signed-JS release APK produced ✅ |
| Production readiness | **Not yet.** Blockers are external/operational, not functional: real SMS/OTP vendor + DLT, production deploy/first-run migrations, push provider, KYC object storage, secret rotation |
| Data model | Mature: state-machine semantics, CHECK-documented statuses, money in paise (BigInt), append-only audit |

**Honest framing:** the code is "complete breadth, verification depth varies." Domain rules are strongly unit-tested; end-to-end flows are covered on a real database; but several integrations (SMS, push, payments, storage) are deliberately **simulated or record-only**, and the audit found a handful of real gaps (see Report 8).

## Top ten strengths

1. **Discipline of state machines.** Job (`jobs.domain.ts`), application (`applications.domain.ts`), attendance (`attendance.domain.ts`), earning (`payments.domain.ts`), complaint (`complaints.domain.ts`), KYC (`kyc.domain.ts`) are pure, unit-tested transition tables that throw catalog errors — not ad-hoc `if` ladders.
2. **Deep KYC implementation.** AES-256-GCM encrypted ID numbers, HMAC dedupe hash for duplicate detection, consent text snapshot with version + IP hash, byte-sniffed image validation, signed time-boxed upload tickets, per-view document access log.
3. **Race-safe hiring.** Row-level `SELECT … FOR UPDATE` on the job plus unique constraints and in-transaction seat counting; explicit `HIRE_RACE_LOST`, `JOB_ALREADY_FILLED` codes.
4. **Explainable matching.** Weighted 7-signal score with a version number persisted on every `match_log` row; privacy-preserving aggregates only (no worker coordinates leave the server).
5. **Security-aware session design.** Short access JWT + rotating opaque refresh tokens stored hashed, family-based theft detection (`REFRESH_TOKEN_REUSED`), session listing and per-device revocation, status re-check on every request.
6. **Idempotency as a first-class primitive.** `Idempotency-Key` support with request-hash reuse detection on all money/hire/apply/quick-match commands.
7. **Strong test suite breadth.** 257 unit + 124 e2e covering happy paths *and* failure paths (races, replay, caps, windows, sanctions).
8. **Operational realism.** Rotating signed QR attendance, auto-close/no-show sweeps, complaint timeout sweep, job expiry sweep, earnings finalization on completion.
9. **Bilingual product.** Full string tables in English and Tamil (`Mobile App/src/i18n/strings.ts`, `ta.ts`), server sends i18n keys never pre-rendered text.
10. **Referential and audit integrity.** PUBLIC ids everywhere, FK `RESTRICT`, append-only `audit_log` with before/after JSON and request-id correlation.

## Top ten limitations and risks

1. **SMS/OTP is simulated in code; MSG91 widget is the only real OTP path.** `DevSmsAdapter` (`Backend/src/auth/sms.service.ts`) never calls a vendor; `OTP_SIM` surfaces the code. Production depends entirely on the MSG91 widget flow being deployed and allow-listed.
2. **Push notifications are simulated.** Dispatcher emits `push-dev-sim` rows (`Backend/src/notifications/dispatcher.service.ts`); the mobile app never registers a push token (no `expo-notifications` dependency, no call to `POST /devices/push-token`). Users will not be notified when the app is closed.
3. **SMS notification channel also simulated** (`sms-dev-sim`) and **email channel absent** entirely (schema allows `EMAIL`; no code path emits it).
4. **Payments are record-only.** No gateway, no wallet, no automated settlement, no platform fee/commission, no invoices/receipts/refunds/tax (`Backend/src/payments/payments.domain.ts` header states this explicitly).
5. **All rate limits are in-process memory.** OTP, refresh, KYC and login windows live in maps (`auth.service.ts` `rateBuckets`, `kyc/rate-limit.ts`). A multi-instance deploy silently loses the guarantee.
6. **KYC documents are stored unencrypted on local disk** (`UPLOAD_DIR`) while only the ID *number* is encrypted; no object storage, no per-file encryption, no retention/erasure job.
7. **No worker search/discovery for employers, and no radius filter in job discovery.** Employers only see scored candidates for a job they own; the worker feed supports city/area/category/date/pay/skill filters but no distance radius (distance is shown as a per-item badge only).
8. **Job editing is not exposed in the app.** `PATCH /jobs/:publicId` exists and is role-guarded, but `Mobile App/src/api/jobs.ts` never calls it and no screen offers edit — employers can only create/publish/cancel/delete drafts.
9. **No messaging/SOS and no account lifecycle endpoints.** No user-to-user chat (only complaint threads + notifications), no emergency/SOS, no account deletion/closure endpoint, and `PHONE_CHANGE` purpose exists in schema but is unimplemented.
10. **Appendix A items (not blocking, but real):** no HTTP security headers (`helmet` absent), no CSRF/origin hardening beyond CORS allowlist, `quietHours` preference is stored but never enforced by the dispatcher, `RATING_WINDOW_DAYS`/`GRACE_DAYS_CLOSE` seeds are not all wired, employer `verificationStatus` is never set beyond default, and `complaints.sweepTimeouts()` has no scheduler caller.

See **Report 8** for severity and launch-blocking classification of each.
