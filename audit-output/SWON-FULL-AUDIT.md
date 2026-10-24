# SWON - Complete Product Feature Audit & Capability Inventory

**Repository:** `WorkBridge/` | **Product:** SWON | **Audit date:** 2026-10-19 | **Method:** direct source inspection (read-only; no application code modified).

Single-file compilation of the full audit. Evidence paths are relative to the repository root. No secrets, keys, tokens, OTPs or personal data are included.

---

<!-- ===== README.md ===== -->

# SWON — Product Feature Audit & Capability Inventory

**Audit date:** 2026-10-19
**Scope:** Whole repository (`WorkBridge/`) — Worker + Employer mobile app, NestJS backend, Prisma schema, Admin web console, shared contracts, tests, configuration.
**Method:** Direct source inspection (read-only). No project files were modified; this folder (`audit-output/`) is the only addition.
**Product name:** SWON. Repo folder `WorkBridge/` and package prefix `workbridge-*` are legacy identifiers, not branding (`README.md`).

---

## Report index

| # | Report | Contents |
|---|--------|----------|
| 1 | [01-executive-summary.md](01-executive-summary.md) | What SWON is, readiness, top 10 strengths / limitations |
| 2 | [02-architecture.md](02-architecture.md) | Stack, modules, data model, deployment |
| 3a | [03-feature-matrix.md](03-feature-matrix.md) | Master feature table — Category A (Auth) |
| 3b | [03-feature-matrix-b.md](03-feature-matrix-b.md) | Categories B–C (KYC, Worker) |
| 3c | [03-feature-matrix-c.md](03-feature-matrix-c.md) | Category D (Employer) |
| 3d | [03-feature-matrix-d.md](03-feature-matrix-d.md) | Categories E–J (Search, Payments, Comms, Admin, Security, UX) |
| 4 | [04-screens-navigation.md](04-screens-navigation.md) | Mobile routes + admin pages inventory |
| 5 | [05-api-inventory.md](05-api-inventory.md) | Every endpoint, method, role, logic, tables |
| 6 | [06-business-rules.md](06-business-rules.md) | Gates, state machines, limits, permissions |
| 7 | [07-journeys.md](07-journeys.md) | Five end-to-end user journeys traced |
| 8 | [08-gaps-risks.md](08-gaps-risks.md) | Implementation gaps + severity |
| 9 | [09-testing-evidence.md](09-testing-evidence.md) | Tests actually run in this audit |
| 10 | [10-competitor-readiness.md](10-competitor-readiness.md) | Capability groups + evidence needed for comparison |
| 11 | [11-open-questions.md](11-open-questions.md) | Findings needing owner clarification + evidence file list |

---

## Status taxonomy used throughout

- **Implemented & Verified** — code exists and this audit found test/execution evidence.
- **Implemented, Not Runtime-Verified** — code complete; no execution evidence in this audit.
- **Partially Implemented** — core exists, important parts missing.
- **UI Only / Mocked** — screen exists; backend absent or simulated.
- **Planned / Placeholder** — references only (schema field, enum value, TODO).
- **Not Found** — no implementation found.
- **Blocked / Unknown** — insufficient evidence.

> A screen, button, table, or route alone was never treated as proof a feature works.

## Evidence conventions

- Paths are relative to the repository root.
- Line numbers are from the files as inspected on 2026-10-19.
- No secret values, keys, tokens, OTPs, or personal data are reproduced in this audit.

---

<!-- ===== 01-executive-summary.md ===== -->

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

---

<!-- ===== 02-architecture.md ===== -->

# Report 2 — Project Architecture

## Repository layout

```
WorkBridge/
├─ Mobile App/     Expo Router RN app (worker + employer, role-gated)
├─ Backend/        NestJS API, Prisma schema, tests
├─ Admin/          Vite + React admin console
├─ Database/       ERD, state machines, seed-data design docs
├─ Documentation/  architecture.md, openapi.yaml, UI docs, audits
├─ packages/contracts/  shared Zod schemas, error catalog, event catalog
├─ scripts/        check-msg91-env.mjs
└─ README.md
```

## Stack

| Layer | Technology | Evidence |
|---|---|---|
| Mobile | React Native 0.86.3, Expo ~57.0.27, expo-router, Zustand, TanStack Query, react-native-maps, expo-location, expo-secure-store, @msg91comm/sendotp-react-native ^3.1.0 | `Mobile App/package.json` |
| Backend | NestJS, TypeScript (ESM), Prisma (`prisma-client` generator → `src/generated/prisma`), jose (JWT), Zod validation, oxlint | `Backend/package.json`, `Backend/prisma/schema.prisma:10-17` |
| Database | MySQL 8 | `Backend/prisma/schema.prisma:15-17` |
| Admin | Vite 7, React 19, TypeScript | `Admin/package.json`, `Admin/src/*.tsx` |
| Contracts | Zod schemas for every domain + error-code catalog + notification event catalog | `packages/contracts/src/*.ts` |
| CI | `.github/workflows` directory absent in working tree | (no workflow files found) |

## Backend module map

`Backend/src/app.module.ts` imports: Prisma, Health, Auth, Profiles, Notifications, Kyc, Jobs, Applications, Attendance, Payments, Ratings, Matching, Complaints, Admin, Staff, Welfare. `ConfigController` and `CatalogController` are root-level.

| Module | Responsibility | Key files |
|---|---|---|
| auth | OTP (simulated), MSG91 widget verify, sessions/tokens | `auth.service.ts`, `otp.service.ts`, `msg91.service.ts`, `token.service.ts`, `sms.service.ts` |
| profiles | onboarding, worker/employer profile, skills, availability, photo, `files/:key` | `profiles.service.ts`, `files.controller.ts`, `completeness.ts` |
| kyc | submission, tickets, upload, submit, admin review/decision | `kyc.service.ts`, `kyc.domain.ts`, `admin-kyc.controller.ts`, `rate-limit.ts` |
| jobs | create/edit/publish/cancel/complete/delete, discovery feed, expiry sweep | `jobs.service.ts`, `jobs.domain.ts` |
| applications | apply/withdraw, employer queue, decisions, bulk, crew roster | `applications.service.ts`, `applications.domain.ts` |
| attendance | QR token issue, check in/out, roster, approve, correct, sweeps | `attendance.service.ts`, `attendance.domain.ts` |
| payments | earnings list/approve, mark-paid, finalize on completion | `payments.service.ts`, `payments.domain.ts` |
| ratings | create (double-blind), summary, pending, list | `ratings.service.ts`, `ratings.domain.ts` |
| matching | candidate scoring, Quick Match waves/offers/respond, availability aggregates | `matching.service.ts`, `matching.domain.ts` |
| complaints | submit, reply, admin decision, sanctions, reinstate, timeout sweep | `complaints.service.ts`, `complaints.domain.ts` |
| notifications | outbox dispatcher, in-app inbox, prefs, push-token registration | `dispatcher.service.ts`, `inbox.service.ts`, `channels.ts` |
| staff | per-event attendance-manager role and on-site marking | `staff.service.ts`, `staff.domain.ts` |
| admin | stats, audit view, accounts, sanctions, job moderation, payments oversight, config | `admin.service.ts` |
| welfare | welfare catalog | `welfare.service.ts` |
| meta | public `/config`, `/catalog` | `meta/config.controller.ts`, `meta/catalog.controller.ts` |
| common | error filter, guards, crypto, idempotency, zod pipe, request-id, network | `common/*.ts` |

## Data model (Prisma, 42 models)

Grouped by domain (all in `Backend/prisma/schema.prisma`):

- **Accounts & profiles:** `Account` (23), `WorkerProfile` (59), `EmployerProfile` (94)
- **KYC:** `KycSubmission` (126), `KycDocument` (152), `KycConsent` (169), `DocumentAccessLog` (181)
- **Auth/session:** `Session` (199), `OtpChallenge` (218), `PushToken` (235)
- **Reference/taxonomy:** `Area` (254), `JobCategory` (275), `Skill` (295), `WelfareItem` (312), `WorkerSkill` (326)
- **Jobs:** `Job` (343), `JobWorkDay` (399), `JobSkill` (414), `JobWelfare` (426)
- **Applications & matching:** `Application` (443), `QuickMatchOffer` (468), `MatchLog` (871)
- **Crew & ops:** `CrewMember` (497), `JobStaffAssignment` (523), `AttendanceRecord` (545), `AvailabilitySlot` (726)
- **Money:** `Earning` (576), `PaymentTransaction` (603), `PaymentEarning` (622)
- **Engagement:** `Rating` (638), `Notification` (659), `NotificationOutbox` (746), `NotificationDelivery` (763), `NotificationPref` (780), `SmsLog` (791)
- **Trust/safety/ops:** `Complaint` (677), `ComplaintEvent` (705), `Sanction` (826), `AuditLog` (805), `PlatformConfig` (846), `IdempotencyKey` (856)

Conventions (`schema.prisma:1-8`): BIGINT surrogate PK + cuid `public_id`; money in **paise (BigInt)**; UTC timestamps; status as `String` + documented CHECK; FKs `ON DELETE RESTRICT`; snake_case mapping.

## Migrations

`Backend/prisma/migrations/` contains 11 migrations from `20260925081309_init` through `20261018170000_worker_work_type`, including a reference-data seed (`20260925081400_seed_reference`: 25 areas across Coimbatore + Tiruppur, 12 job domains + 12 leaf categories, skills, 9 welfare items, 12 `platform_config` rows).

## Configuration & environment

- `Backend/src/config/configuration.ts` — **fail-fast** validation: `JWT_ACCESS_SECRET` ≥32 chars and `KYC_ID_SECRET` ≥32 chars are mandatory at boot; validates `PORT`, `NODE_ENV`. Exposes `otp`, `kyc` (rate limits), `admin.phones`, `msg91`.
- OTP simulation auto-disables in production: `otpSim = nodeEnv !== 'production' && OTP_SIM !== 'false'` (`configuration.ts`).
- MSG91 optional at boot: empty authkey ⇒ `POST /auth/msg91/verify` returns 503 rather than blocking startup.
- Env templates: `Backend/.env.example`, `Mobile App/.env.example` (real `.env` gitignored).
- Mobile runtime config from `EXPO_PUBLIC_*` via `Mobile App/src/config/env.ts`.

## Request lifecycle

`Backend/src/bootstrap.ts`: global prefix `api/v1`, CORS from `CORS_ORIGINS`, `RequestIdInterceptor`, `AllExceptionsFilter`. `main.ts` calls `preferIpv4()` before boot (MSG91 egress allow-listing), then `configureApp`.

Auth is enforced globally: `APP_GUARD` = `JwtAuthGuard` then `RolesGuard` (`Backend/src/auth/auth.module.ts:61-62`); routes opt out with `@Public()` and restrict with `@Roles(...)`.

## Client architecture (mobile)

- **Navigation:** expo-router file routes under `Mobile App/src/app/`; role groups `(auth)/`, `worker/`, `employer/`; custom 5-column `TabBar` (`components/TabBar.tsx`) navigates, layouts remain Stacks; role gating via `lib/useRoleGuard.ts`.
- **State:** Zustand session store backed by `expo-secure-store` on device (in-memory on web) — `store/session.ts`; server state via TanStack Query (retry 1, staleTime 30s) in `app/_layout.tsx`.
- **API client:** `api/client.ts` — typed envelope, `AppError` taxonomy, one silent refresh-on-401 retry.
- **Cross-cutting UI:** `OfflineBanner` (NetInfo), `SplashScreen`, design tokens (`constants/theme.ts`), i18n (`i18n/strings.ts`, `i18n/ta.ts`).

---

<!-- ===== 03-feature-matrix.md ===== -->

# Report 3 — Master Feature Matrix

Legend for **Status** (Report 1 taxonomy): **I&V** = Implemented & Verified (test/execution evidence found) · **I-NV** = Implemented, Not Runtime-Verified · **PART** = Partially Implemented · **UI/MOCK** = UI Only / Mocked · **PLAN** = Planned / Placeholder · **NF** = Not Found.

> A route, table, or screen alone was not accepted as proof. Evidence column cites the implementing file/function.

## A. Registration, Authentication & Account Management

| ID | Feature | Role | What it does | Status | Backend / API evidence | DB evidence | Limitations |
|----|---------|------|--------------|--------|------------------------|-------------|-------------|
| A1 | Phone registration (find-or-create on first verify) | Shared | On first successful OTP/MSG91 verify an `Account` is created with `phoneVerifiedAt`; welcome notification + audit | I&V | `auth.service.ts` `completeLogin` (79-149); `POST /auth/otp/verify`, `POST /auth/msg91/verify` | `Account` (schema:23), `AuditLog`, `Notification` | One account per phone; single role per account (V1) |
| A2 | OTP request / cooldown / TTL / max attempts | Shared | Emits 4-digit code hashed at rest; 60s cooldown, 120s TTL, 5 attempts | I&V | `otp.service.ts` `request` (52-83), `verify` (85-102); `services: otp` config | `OtpChallenge` (218) | Vendor delivery is **simulated** (`DevSmsAdapter`) unless MSG91 widget used |
| A3 | OTP resend | Shared | Re-request after cooldown creates a new challenge | PART | `assertActive` cooldown blocks until `cooldownUntil`; no dedicated resend endpoint/reuse UX | `OtpChallenge.cooldownUntil` | "Resend" is a fresh request; old challenge stays until consumed/expired |
| A4 | MSG91 WhatsApp/widget OTP (server token verification) | Shared | App verifies OTP via MSG91 widget → sends access token → server verifies with Authkey | I&V | `msg91.service.ts` `verifyAccessToken` (51-88); `auth.service.ts` `verifyMsg91` (60-71) | `Account`, `AuditLog` | Requires `MSG91_AUTHKEY` + egress IP allow-list; returns 503 if unconfigured |
| A5 | Login (OTP verify → tokens) | Shared | Mints access JWT + rotating refresh session; blocks SUSPENDED/CLOSED | I&V | `auth.service.ts` `completeLogin`; `assertLoginAllowed` (215-218) | `Session` (199) | — |
| A6 | Logout (this device / by refresh token / all devices) | Shared | Revokes session, session-by-refresh, or all sessions | I&V | `auth.service.ts` `logout` (178-190); `POST /auth/logout` | `Session.revokedAt` | — |
| A7 | Session/token management (list + revoke) | Shared | Lists active non-revoked sessions, marks current; revoke one | I&V | `auth.service.ts` `listSessions` (192-204), `revokeSession` (206-213); `GET /auth/sessions`, `DELETE /auth/sessions/:publicId` | `Session` | — |
| A8 | Token refresh + rotation + theft detection | Shared | Rotates refresh token, keeps family; replay of rotated token revokes family | I&V | `token.service.ts` `rotateRefresh` (114-147) | `Session.familyId`, `lastUsedAt` | — |
| A9 | Access token (JWT HS256, 15 min) | Shared | Signed JWT with sub/publicId/role/sid; verified by global guard | I&V | `token.service.ts` `signAccessToken`/`verifyAccessToken`; `common/guards.ts` `JwtAuthGuard` | — | — |
| A10 | Role-based access (worker/employer/admin) | Shared | Global `RolesGuard`; null role blocks role routes with `ROLE_REQUIRED` | I&V | `common/guards.ts` `RolesGuard` (68-79); `@Roles(...)` across controllers | `Account.role` | One role per account (V1) |
| A11 | Role selection + minimal profile (one-time onboarding) | Worker/Employer | Creates worker OR employer profile, sets role + status ACTIVE | I&V | `profiles.service.ts` `onboard` (118-191); `POST /me/onboarding` | `WorkerProfile`, `EmployerProfile`, `Account.status` | Irreversible (STATE_INVALID if already set) |
| A12 | Admin bootstrap by phone allow-list | Admin | Phones in `ADMIN_PHONES` get role admin at login | I&V | `auth.service.ts` (85-116); `config admin.phones` | `Account.role='admin'` | No separate admin password system (by design) |
| A13 | Account suspension / closed enforcement | Admin/Shared | SUSPENDED/CLOSED cannot obtain tokens; guard re-checks status | I&V | `auth.service.ts` `assertLoginAllowed`; `guards.ts` comment (28-31) | `Account.status`, `Sanction` | — |
| A14 | Account deletion / closure self-service | Shared | — | **NF** | No delete/close endpoint; `closedAt` column exists unused | `Account.closedAt`, `status CLOSED` | No user-initiated deletion/recovery |
| A15 | Phone number change | Shared | — | **PLAN** | `OtpChallenge.purpose` allows `PHONE_CHANGE`; service hardcodes `'LOGIN'` | `OtpChallenge.purpose` | Not implemented |
| A16 | Email / password auth | — | — | **NF** | Phone-only | — | — |

---

<!-- ===== 03-feature-matrix-b.md ===== -->

# Report 3 (continued) — Master Feature Matrix, Categories B–D

## B. KYC & Identity Verification

| ID | Feature | Role | What it does | Status | Backend / API evidence | DB evidence | Limitations |
|----|---------|------|--------------|--------|------------------------|-------------|-------------|
| B1 | KYC submission lifecycle (DRAFT→SUBMITTED→UNDER_REVIEW→VERIFIED/REJECTED) | Worker/Employer | Creates one active submission with ID + consent; submit gate | I&V | `kyc.domain.ts` `assertCanCreate` (60-72), `assertSubmittable` (75-95); `kyc.service.ts` `create` (110), `submit` (297) | `KycSubmission` (126) | Corrections after VERIFIED go through support only |
| B2 | ID document types | Shared | PAN / VOTER / DRIVING / PASSPORT | I&V | `kyc` create path; schema comment (131) | `KycSubmission.idType` | **Aadhaar deferred** (R2) |
| B3 | ID number encryption at rest + dedupe | Shared | AES-256-GCM encrypt; HMAC-SHA256 for duplicate detection | I&V | `kyc.domain.ts` `encryptIdNumber` (36-44), `idNumberHmac` (27-29) | `KycSubmission.idNumberEnc`, `idNumberHash`, `@@unique([accountId,idNumberHash])` | Duplicate across accounts rejected (`VALIDATION_FAILED`) — tested |
| B4 | Document upload (ticketed PUT) + byte-level validation | Shared | Signed 10-min ticket; server sniffs JPEG/PNG/WEBP bytes, size cap | I&V | `kyc.service.ts` `issueTicket` (211), `saveDocument` (239); `kyc.domain.ts` `docRules` (173), `sniffImageType` (144) | `KycDocument` (152) | Stored on **local disk** (`UPLOAD_DIR`), files not individually encrypted |
| B5 | Consent collection + snapshot | Shared | Records consent version, timestamp, IP hash, exact text | I&V | `kyc.service.ts` create; `config kyc.consentVersion` | `KycConsent` (169) | — |
| B6 | Document access logging | Admin | Every admin document view writes a VIEW row | I&V | `kyc.service.ts` `adminViewDocument` (463-489) | `DocumentAccessLog` (181) | Only VIEW is written (DOWNLOAD/DELETE permitted in enum but unused) |
| B7 | Admin review queue + pick | Admin | Lists SUBMITTED, moves to UNDER_REVIEW | I&V | `kyc.service.ts` `adminQueue` (378), `adminPick` (435); `GET /admin/kyc` | `KycSubmission.status` | — |
| B8 | Admin decision (verify/reject) + reason | Admin | VERIFIED needs view-attestation; REJECTED needs ≥5-char reason; notifies applicant | I&V | `kyc.domain.ts` `assertDecidable` (106-123); `kyc.service.ts` `adminDecide` (490) | `KycSubmission.rejectionReason`, `decidedBy`, `AuditLog` | — |
| B9 | Rejection resubmission + attempt cap | Shared | REJECTED may reopen until cap (default 3) | I&V | `kyc.domain.ts` `assertCanCreate` (65-70); `config kyc.maxAttempts` | `KycSubmission.attempts` | Hard cap → support only |
| B10 | Verification status tracking / badge | Shared | `/me` exposes latest KYC status + `kycBadge`; account summary `kycStatus` | I&V | `profiles.service.ts` `me`; `auth.service.ts` `summary` (238-252) | `KycSubmission.status` | — |
| B11 | KYC gates (apply / hire / publish) | Shared | VERIFIED required to apply, to be hired, to publish | I&V | `applications.service.ts` (169-175 apply, 652-655 hire); `jobs.domain.ts` PUBLISH guard (44) | `KycSubmission.status` | Gate is stricter than some design notes (apply itself gated) |
| B12 | KYC endpoint rate limits | Shared | Per-action fixed windows (create 10, ticket 20, upload 30, submit 10 / min) | I&V | `kyc/rate-limit.ts` `FixedWindowLimiter`; `config kyc.rate` | — | In-process only (per-instance) |
| B13 | DOCUMENT_PICKER/OCR / biometrics / liveness | — | — | **NF** | No OCR, no face match, no liveness, no document authenticity check anywhere | — | "SELFIE" is an accepted docType but is only human-reviewed |
| B14 | Document retention / erasure | — | — | **NF** | No retention policy or deletion job for KYC files | — | Compliance gap (DPDP) |
| B15 | S3/object storage for documents | — | — | **PLAN** | Local filesystem behind `UPLOAD_DIR`; keys `kyc-<uuid>.<ext>` | — | Private-route access enforced; no cloud storage |

## C. Worker Features

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| C1 | Worker onboarding + minimal profile | Worker | Full name, city/area, bio, work type, up to 3 skills | I&V | `profiles.service.ts` `onboard`; `(auth)/profile.tsx` | `WorkerProfile`, `WorkerSkill` | — |
| C2 | Skills management | Worker | Add/remove catalog skills | I&V | `profiles.service.ts` `putSkills` (240); `PUT /me/skills` | `WorkerSkill` (326) | — |
| C3 | Availability slots | Worker | Date + from/to + optional area, status AVAILABLE | I&V | `profiles.service.ts` `putAvailability` (262); `PUT /me/availability` | `AvailabilitySlot` (726) | — |
| C4 | Profile edit + photo + completeness % | Worker | Patch profile, upload photo, computed completeness | I&V | `profiles.service.ts` `patchWorker` (193), `setPhoto`/`savePhoto`, `completeness.ts` | `WorkerProfile.photoStorageKey`, `profileCompletePct` | — |
| C5 | `openToWork` toggle | Worker | Ranking/offer eligibility signal | I&V | `profiles.service.ts` patch; `matching.service.ts` pool filters `openToWork` | `WorkerProfile.openToWork` | — |
| C6 | Job discovery feed | Worker | Paginated OPEN/HIRING jobs, badges, distance | I&V | `jobs.service.ts` `feed` (662-723); `GET /jobs` | `Job` | No radius filter; `contains` (LIKE) search only |
| C7 | Search / filters / sorting | Worker | q, category, city, area, date range, min pay, skills, welfare; sort DATE_ASC/DESC, PAY_DESC | I&V | `jobs.service.ts` `feed` where/orderBy; `jobSearchSchema` contracts | `Job`, `JobSkill`, `JobWelfare` | `RELEVANCE` sort accepted but behaves as date-desc |
| C8 | Job detail (address hidden until hired) | Worker | Full detail; coordinates/address gated by viewer relationship | I&V | `jobs.service.ts` `detail` (725), `toDto`, `viewerContext` | `Job` | — |
| C9 | Apply to job | Worker | Creates application (requires KYC), idempotent, race-safe | I&V | `applications.service.ts` `apply` (154-283); `POST /applications` | `Application` (443) | Requires VERIFIED KYC |
| C10 | Withdraw application | Worker | Pre-hire or hired (pre-start) withdrawal | I&V | `applications.service.ts` `withdraw` (360); `applications.domain.ts` `assertWithdraw` | `Application`, `CrewMember` | No re-apply after withdraw (V1) |
| C11 | My applications tracking | Worker | List own applications with status | I&V | `applications.service.ts` `mine` (284); `GET /applications` | `Application` | — |
| C12 | Quick Match offers (receive/accept/decline) | Worker | Timed offers; accept creates application atomically | I&V | `matching.service.ts` `myOffers` (454), `respond` (680) | `QuickMatchOffer` (468) | — |
| C13 | Today's shift + QR check-in/out | Worker | Server-signed rotating token; one-tap check-in/out with windows | I&V | `attendance.service.ts` `today` (221), `check` (249); `attendance.domain.ts` | `AttendanceRecord` (545) | App **displays** QR; no camera scanner dependency found |
| C14 | Attendance history / work tracking | Worker | `attendance/today`, status + duration | I&V | `attendance.service.ts` `today` | `AttendanceRecord.durationMinutes` | — |
| C15 | Earnings ledger | Worker | Paginated earnings by status | I&V | `payments.service.ts` `myEarnings` (131); `GET /earnings` | `Earning` (576) | Record-only money |
| C16 | Ratings (give + view) | Worker | Rate counterparty on COMPLETED job, double-blind 48h | I&V | `ratings.service.ts` `create` (40), `summary`, `pending`; `ratings.domain.ts` | `Rating` (638) | — |
| C17 | Complaints (submit/reply/track) | Worker/Employer | File case, view timeline, reply | I&V | `complaints.service.ts` `submit` (170), `my` (254), `reply` (265) | `Complaint`, `ComplaintEvent` | 5/24h spam cap |
| C18 | In-app notifications inbox | Worker/Employer | List, unread count, mark read | I&V | `inbox.service.ts`; `GET /notifications` | `Notification` (659) | — |
| C19 | Notification preferences (push/SMS/quiet hours) | Shared | Stored prefs; OTP exempt | PART | `inbox.service.ts` prefs; `PUT /me/notification-prefs` | `NotificationPref` (780) | **quietHours not enforced** by dispatcher |
| C20 | Worker search of employers | Worker | — | **NF** | No employer directory endpoint | — | Only job-centric discovery |
| C21 | Event staff (attendance manager) | Worker | Per-job manager role: mark attendance, incentive | I&V | `staff.service.ts` `myEvents`, `mark`, `assign`, `revoke`, `applyIncentive` | `JobStaffAssignment` (523) | Not a global role (by design) |

---

<!-- ===== 03-feature-matrix-c.md ===== -->

# Report 3 (continued) — Master Feature Matrix, Category D (Employer)

## D. Employer Features

| ID | Feature | Role | What it does | Status | Backend / API evidence | DB evidence | Limitations |
|----|---------|------|--------------|--------|------------------------|-------------|-------------|
| D1 | Employer onboarding + org profile | Employer | org name/type/contact/city/area/address/PAN/GST | I&V | `profiles.service.ts` `onboard` (118-191); `PATCH /me/org` | `EmployerProfile` (94) | — |
| D2 | Employer identity verification | Employer | Uses same KYC submission flow as workers | I&V | `kyc.service.ts` (any role); `jobs.domain.ts` PUBLISH guard (44) | `KycSubmission`, `EmployerProfile.verificationStatus` | `verificationStatus` column stays default `UNVERIFIED`; gate uses KYC submission, not this field |
| D3 | Employer dashboard | Employer | Today's jobs, seat bars, applications, today's formation | I&V | `employer/index.tsx`; `jobsApi.mine`, `attendanceApi.roster`, `paymentsApi.jobEarnings` | `Job`, `CrewMember` | — |
| D4 | Post job (draft) | Employer | Title, dates, pay type/amount, headcount, skills, welfare, work days | I&V | `jobs.service.ts` `create` (365); `POST /jobs`; `jobs.domain.ts` `deriveWorkDays` (126) | `Job`, `JobWorkDay`, `JobSkill`, `JobWelfare` | Max 366-day window, ≤90 derived days |
| D5 | Edit job | Employer | PATCH patch (days/skills/welfare replaced) | I-NV | `jobs.service.ts` `update` (410); `PATCH /jobs/:publicId` | same | **No mobile UI** — `Mobile App/src/api/jobs.ts` never calls update; API-only |
| D6 | Publish job | Employer | DRAFT→OPEN; requires employer KYC VERIFIED | I&V | `jobs.service.ts` `publish` (520); `jobs.domain.ts` PUBLISH (42-45) | `Job.publishedAt` | KYC required |
| D7 | Cancel job | Employer | OPEN/HIRING/FILLED→CANCELLED with crew-handling confirmation | I&V | `jobs.service.ts` `cancel` (544); `jobs.domain.ts` CANCEL (62-66) | `Job.cancelledAt`, `cancelReason` | Not allowed from IN_PROGRESS |
| D8 | Complete job | Employer | IN_PROGRESS→COMPLETED when attendance resolved; finalizes earnings | I&V | `jobs.service.ts` `complete` (597); `jobs.domain.ts` COMPLETE (54-57) | `Job.status`, `Earning` | — |
| D9 | Delete draft | Employer | DRAFT→DELETED | I&V | `jobs.service.ts` `remove` (645); `jobs.domain.ts` DELETE (68) | `Job` | Drafts only |
| D10 | My jobs list (with status filter) | Employer | Drafts included, paginated | I&V | `jobs.service.ts` `mine` (483); `GET /jobs/mine` | `Job` | — |
| D11 | Application queue (candidates) | Employer | Per-job applicant list + sort | I&V | `applications.service.ts` `queue` (441); `GET /jobs/:publicId/queue` | `Application` | — |
| D12 | Candidate decisions (shortlist/waitlist/reject/hire) | Employer | State-machine transitions; hire requires worker KYC + race-safe | I&V | `applications.service.ts` `decide` (556); `applications.domain.ts` | `Application`, `CrewMember` | — |
| D13 | Bulk decisions | Employer | Batch decisions with per-row result reporting | I&V | `applications.service.ts` `bulk` (792); `POST /applications/bulk-decision` | `Application` | Partial failures return per-row results (422) |
| D14 | Release hired worker | Employer | HIRED→CANCELLED, crew→RELEASED, reason required | I&V | `applications.service.ts` (752); `applications.domain.ts` release | `CrewMember.releasedReason` | — |
| D15 | Crew roster | Employer | Seats, members, status | I&V | `applications.service.ts` `roster` (869); `GET /jobs/:publicId/crew` | `CrewMember` (497) | — |
| D16 | Matching candidates (scored) | Employer | Ranked workers with reason codes; logged | I&V | `matching.service.ts` `candidates` (214); `GET /matching/jobs/:publicId/candidates` | `MatchLog` (871) | Pool capped at 500 workers; no pagination of results |
| D17 | Quick Match launch (flash offers) | Employer | Waves of timed offers to nearby available workers | I&V | `matching.service.ts` `launch` (333), `launchInner`; `POST /quick-match` | `QuickMatchOffer` | Pool capped at 500; wave size/radius inputs |
| D18 | Availability radar (aggregates) | Employer | Nearby/available/skill/working counts + distance bands | I&V | `matching.service.ts` `availability` (591); `GET /quick-match/availability` | computed from `AvailabilitySlot`, `CrewMember` | Aggregates only (privacy) |
| D19 | Attendance monitoring (roster) | Employer | Per-day roster with statuses | I&V | `attendance.service.ts` `roster` (360); `GET /jobs/:publicId/roster` | `AttendanceRecord` | — |
| D20 | Attendance token issue (QR) | Employer | Rotating signed QR for a work day | I&V | `attendance.service.ts` `issueToken` (209); `POST /jobs/:publicId/attendance/token` | signed payload (secret-based) | — |
| D21 | Manual attendance mark | Employer | Employer marks a crew worker in/out | I&V | `attendance.service.ts` `check` (manual branch, 271-291) | `AttendanceRecord.checkSource='EMPLOYER'` | — |
| D22 | Approve attendance day | Employer | CHECKED_OUT→APPROVED | I&V | `attendance.service.ts` `approve` (397); `attendance.domain.ts` `approveEligible` | `AttendanceRecord.status` | — |
| D23 | Attendance correction / reversal | Employer/Admin | Audited time/status edits (reason ≥5 chars); reversal path | I&V | `attendance.service.ts` `correct` (435); `attendance.domain.ts` `assertCorrect`, `assertReverseCheckIn` | `correctionReason`, `correctedByAccountId` | Cannot reopen APPROVED |
| D24 | Earnings approval | Employer | ELIGIBLE→APPROVED (idempotent) | I&V | `payments.service.ts` `approve` (185) | `Earning.status`, `approvedAt` | — |
| D25 | Record payout (mark-paid) | Employer | APPROVED→PAID with exact amount reconciliation + idempotency | I&V | `payments.service.ts` `markPaid` (243); `payments.domain.ts` `reconciles` | `PaymentTransaction`, `PaymentEarning` | **Record-only** — no gateway moves money |
| D26 | Job earnings view | Employer | Per-job earning rows | I&V | `payments.service.ts` `jobEarnings` (154); `GET /jobs/:publicId/earnings` | `Earning` | — |
| D27 | Worker search / directory | Employer | — | **NF** | No endpoint to browse/search workers; only per-job scored candidates | — | Real competitive gap vs "find workers" products |
| D28 | Worker replacement flow | Employer | Release + re-hire via queue/matching | PART | `applications` release + `matching.candidates`; no one-tap "replace this worker" action | `CrewMember` | Manual multi-step |
| D29 | Employer↔worker messaging | Employer | — | **NF** | Complaints thread is the only two-way channel | `ComplaintEvent` | No chat |
| D30 | Event staff assignment (host side) | Employer | Assign a hired worker as attendance manager; set incentive %; view staff | I&V | `staff.service.ts` `assign` (325), `revoke`, `staff`; `POST /jobs/:publicId/event-staff` | `JobStaffAssignment` | — |
| D31 | Incentive apply | Employer | Apply per-event incentive to earnings | I&V | `staff.service.ts` `applyIncentive` (405) | `JobStaffAssignment.incentivePct`, `Earning` | — |

---

<!-- ===== 03-feature-matrix-d.md ===== -->

# Report 3 (continued) — Master Feature Matrix, Categories E–J

## E. Search, Matching & Location

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| E1 | Job feed filters/sort | Worker | category, city, area, date range, min pay, skills, welfare, q; sort date/pay | I&V | `jobs.service.ts` `feed` (662); `jobSearchSchema` | `Job` | `q` uses LIKE `contains`; `sort=RELEVANCE` falls back to date desc |
| E2 | Distance calculation (job↔worker) | Worker | Haversine from worker area to job/area coordinates, shown as badge | I&V | `jobs.service.ts` `distanceKm` (83-95); `matching.domain.ts` `haversineKm` | `Area.lat/lng`, `Job.lat/lng` | No server-side radius filter for the feed |
| E3 | Map-based discovery | Worker | Map stage with markers + three-state bottom sheet | I-V | `Mobile App/src/app/jobs.tsx`; `components/OpportunityMapView.tsx`, `constants/areaGeo.ts` | `Area` coords | Web build has no map (list fallback) |
| E4 | GPS + location permission | Worker | Device location for framing/recenter; stored on-device | I-NV | `lib/geolocation.ts` (`expo-location`); `jobs.tsx` recenter | — | Device location not sent to server for the feed |
| E5 | Nearby worker discovery (job availability) | Employer | Aggregate nearby/available/working counts within radius (1–25 km) | I&V | `matching.service.ts` `availability` (591) | `WorkerProfile`, `AvailabilitySlot`, `CrewMember` | Aggregates only, no individual list |
| E6 | Skill & availability matching | Employer | Weighted scoring of pool by skills, availability slot overlap, proximity | I&V | `matching.domain.ts` `skillMatchMilli`, `overlapMilli`, `WEIGHTS`; `matching.service.ts` `scoreWorker` | `WorkerSkill`, `AvailabilitySlot` | Pool cap 500 |
| E7 | Ranking / recommendation logic | Employer | 7-signal weighted score (proximity 25, skill 25, reliability 15, rating 15, recency 10, availability 5, overlap 5), versioned | I&V | `matching.domain.ts` `computeScore` (35-45), `reasonCodes` (123) | `MatchLog.weightsVersion` | — |
| E8 | Quick Match algorithm | Employer→Worker | Radius + score wave, ranked, offer with 30-min respond-by | I&V | `matching.service.ts` `launchInner` (352-453) | `QuickMatchOffer` | Wave size input; pool cap 500 |
| E9 | Pagination | Shared | Offset cursor `o:<n>`, limit cap 50 for feed | I&V | `jobs.service.ts` `decodeOffset` (96-99), `feed` | — | Offset paging (not keyset) |
| E10 | Empty/loading/error states | Shared | Skeletons, empty states, error banners | I-V | `components/motion.tsx`, `ui.tsx`, `feedback.tsx` | — | — |

## F. Payments & Financial Workflows

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| F1 | Payment gateway integration | — | — | **NF** | No Razorpay/Stripe/UPI; explicit "no gateway" (`payments.domain.ts:5`) | — | Record-only model |
| F2 | Employer payment initiation | Employer | Records a manual payout with reference (UTR) | PART | `payments.service.ts` `markPaid` (243) | `PaymentTransaction.reference` | Employer must pay outside the app |
| F3 | Payment status tracking | Employer/Worker | PROCESSING / PAID / FAILED on txn; earning statuses | I&V | `payments.service.ts`; `payments.domain.ts` | `PaymentTransaction.status`, `Earning.status` | — |
| F4 | Worker earnings calculation | System | From approved attendance × pay type (DAY/HOUR/TOTAL), NO_SHOW never pays | I&V | `payments.domain.ts` `computeEarningAmount` (39-55); `payments.service.ts` `finalizeJobEarnings` (374) | `Earning.amountPaise` | Locked at APPROVED |
| F5 | Commissions / platform fees / deductions | — | Adjustment (±) pre-PAID only | PART | `payments.domain.ts` `amountAfterAdjust`; `Earning.adjustmentPaise` | `Earning.adjustmentPaise` | **No platform commission/fee engine**; adjustments manual |
| F6 | Wallet / ledger | Worker | Earnings ledger list (no separate wallet balance) | PART | `payments.service.ts` `myEarnings` (131) | `Earning` | No wallet object/balance |
| F7 | Payouts / settlement | Employer | Manual record; no automated disbursement | PART | `markPaid` | `PaymentTransaction` | Owner pays offline |
| F8 | Refunds / cancellations | — | Earning cancel (PENDING→CANCELLED) only | PART | `payments.domain.ts` `cancel` rule; complaint release→APPROVED | `Earning.status` | No money refund flow |
| F9 | Transaction history / reconciliation | Both | Exact amount reconciliation on mark-paid | I&V | `payments.domain.ts` `reconciles` (73-83) | `PaymentEarning` | — |
| F10 | Invoices / receipts / tax (GST/TDS) | — | — | **NF** | None | — | — |
| F11 | Earnings hold (complaint-linked) | Admin | ON_HOLD on complaint, release on resolve | I&V | `complaints.service.ts` (219, 422); `payments.domain.ts` hold/release | `Earning.holdComplaintId`, `status` | — |

## G. Communication & Notifications

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| G1 | In-app notifications (inbox) | Both | Outbox→delivery→`Notification`, unread-first list, mark read | I&V | `dispatcher.service.ts` (46-160), `inbox.service.ts`; `GET /notifications` | `Notification`, `NotificationOutbox`, `NotificationDelivery` | — |
| G2 | Push notifications | Both | Delivery rows are **dev-simulated** (`push-dev-sim`) | UI/MOCK | `dispatcher.service.ts` (116-120) | `NotificationDelivery.channel='PUSH'`, `PushToken` | **No real push provider**; mobile never registers a push token |
| G3 | SMS notifications (non-OTP) | Both | `sms-dev-sim` provider ref | UI/MOCK | `dispatcher.service.ts` (122-125) | `NotificationDelivery.channel='SMS'` | No vendor |
| G4 | OTP delivery channel | Both | Simulated adapter by default; MSG91 widget path is real | PART | `sms.service.ts` `DevSmsAdapter`; `msg91.service.ts` | `SmsLog`, `OtpChallenge` | Production depends on MSG91 |
| G5 | WhatsApp integration | Both | Via MSG91 OTP widget (login OTP) | PART | `auth/msg91.service.ts`; `Mobile App/src/lib/msg91.ts` (`retryChannel: 12`) | `Account`, `AuditLog` | Only used for login; no general WhatsApp messaging |
| G6 | Email notifications | — | — | **NF** | Schema allows `EMAIL`; no code emits it | `NotificationDelivery.channel` | — |
| G7 | Delivery status & retry behaviour | System | Outbox retries ×3 then DEAD with backoff (`60s × attempt`) | I&V | `dispatcher.service.ts` (140-158) | `NotificationOutbox.status`, `attempts`, `nextAttemptAt` | Drain is in-process on enqueue; no separate worker |
| G8 | Notification event catalog | System | 30+ typed events with per-event channel plan | I&V | `packages/contracts/src/events.ts` | — | — |
| G9 | Notification preferences | Shared | push/SMS toggles + quiet hours | PART | `inbox.service.ts`; `PUT /me/notification-prefs` | `NotificationPref` | `quietHours` never read by dispatcher |
| G10 | Complaints as support channel | Both | Threaded case with parties + admin | I&V | `complaints.service.ts`; `complaints.domain.ts` | `Complaint`, `ComplaintEvent` | — |
| G11 | In-app chat / direct messaging | — | — | **NF** | — | — | — |
| G12 | Emergency / SOS | — | — | **NF** | No SOS anywhere (search returned none) | — | Safety gap for field work |

## H. Admin Panel

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| H1 | Admin authentication | Admin | Same phone OTP login; `ADMIN_PHONES` allow-list grants admin | I&V | `Admin/src/App.tsx` login; `auth.service.ts` (85-116) | `Account.role` | No separate admin password (by design) |
| H2 | Admin dashboard | Admin | Counters: accounts/workers/employers/suspended/open+hidden jobs/open complaints/pending KYC/unpaid+held earnings | I&V | `admin.service.ts` `stats` (35-72); `GET /admin/stats` | counts across models | — |
| H3 | KYC review queue + decisions | Admin | Queue, pick, view docs (audited), verify/reject | I&V | `kyc.service.ts` (378-530); `Admin/src/App.tsx` `KycQueuePage` | `KycSubmission`, `DocumentAccessLog` | — |
| H4 | Document viewing + access logs | Admin | Logged VIEW + server-sniffed content type | I&V | `kyc.service.ts` `adminViewDocument` (463) | `DocumentAccessLog` | No admin UI to browse the access log itself (only raw audit) |
| H5 | User/account management | Admin | Search, detail, sanctions (warn/suspend/ban) | I&V | `admin.service.ts` `searchAccounts` (110), `accountDetail` (142), `sanction` (191) | `Account`, `Sanction` | No unban except complaint reinstate path |
| H6 | Job moderation | Admin | Hide/restore with reason; hidden jobs leave discovery | I&V | `admin.service.ts` `jobsList` (256), `hideJob` (287), `restoreJob` (310) | `Job.hiddenAt`, `hiddenReason` | — |
| H7 | Payment oversight | Admin | Payout queue, holds, release | I&V | `admin.service.ts` `paymentsOverview` (333), `releaseHold` (384) | `Earning`, `PaymentTransaction` | — |
| H8 | Complaint management | Admin | Queue + decisions + outcomes, sanctions, reinstate | I&V | `complaints.service.ts` `adminList` (320), `decide` (345), `reinstate` (469) | `Complaint`, `ComplaintEvent`, `Sanction` | — |
| H9 | Platform config | Admin | List/get/set `platform_config` JSON with version | I&V | `admin.service.ts` `configList` (430), `configSet` (444) | `PlatformConfig` | Some config keys not consumed by code (e.g. RATING_WINDOW_DAYS) |
| H10 | Audit log view | Admin | Paginated/filterable append-only trail with before/after | I&V | `admin.service.ts` `auditList` (74); `GET /admin/audit` | `AuditLog` | — |
| H11 | Reports / analytics dashboard | Admin | Only counters (H2); no charts/time-series exports | PART | `Admin/src/components/Charts.tsx` exists but limited | — | No BI/export |
| H12 | Job expiry sweep trigger | Admin | Manual POST + hourly in-process timer | I&V | `admin/jobs/expire-sweep`; `jobs.service.ts` (135-141) | `Job.status='EXPIRED'` | — |

## I. Security, Privacy & Reliability

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| I1 | Authentication enforcement (global guard) | System | Every route JWT-guarded unless `@Public()` | I&V | `auth.module.ts` APP_GUARD; `common/guards.ts` | — | — |
| I2 | Role-based access control | System | `@Roles` per route + ownership checks in services | I&V | `common/guards.ts` `RolesGuard`; controllers | `Account.role` | — |
| I3 | API input validation | System | Zod schemas via `ZodBody`/`ZodQuery` pipes | I&V | `common/zod.ts`; `packages/contracts` | — | — |
| I4 | Rate limiting | System | In-memory sliding windows (OTP 10/min, verify 10/min, refresh 30/min) + KYC fixed windows | I&V | `auth.service.ts` `checkRate` (259-267); `kyc/rate-limit.ts` | — | **Per-process only**; no Redis; login/IP only |
| I5 | OTP abuse protection | System | Cooldown + attempt cap + hash-at-rest + IP+phone windows | I&V | `otp.service.ts`; `auth.service.ts` (43-51) | `OtpChallenge` | — |
| I6 | Sensitive data encryption/masking | System | AES-256-GCM (ID number), HMAC dedupe, `maskPhone` in logs | I&V | `kyc.domain.ts`, `common/crypto.ts` | `KycSubmission.idNumberEnc` | KYC **image files** not encrypted at rest |
| I7 | File-upload validation | System | Byte-sniffing JPEG/PNG/WEBP, size caps, signed tickets, path sanitization | I&V | `kyc.domain.ts` `docRules`; `files.controller.ts` `PHOTO_KEY_RE` | `KycDocument.contentSha` | Local disk storage |
| I8 | Private document access | System | KYC docs only via admin route with logging; photos via auth `files/:key` | I&V | `admin-kyc.controller.ts`; `files.controller.ts` | `DocumentAccessLog` | No signed URL expiry (served through API) |
| I9 | Secrets handling | System | Env-only; fail-fast length checks; no logging of secrets | I&V | `config/configuration.ts`; `msg91.service.ts` (65-84) | — | — |
| I10 | DB constraints & transactions | System | Unique constraints, row locks (`FOR UPDATE`), unique keys | I&V | `applications.service.ts` (181-200); `schema.prisma` | many `@@unique` | — |
| I11 | Logging & audit trails | System | Request-id, audit rows for money/KYC/admin, append-only | I&V | `common/all-exceptions.filter.ts`, `request-id.interceptor.ts`; `AuditLog` | `AuditLog` | Append-only enforced by grant in migration comment |
| I12 | Error handling & recovery | System | Single error envelope `{error:{code,message,requestId}}`; stacks never returned | I&V | `common/all-exceptions.filter.ts`; `errors.ts` | — | — |
| I13 | Idempotency | System | Key+route, request-hash reuse detection, stored response | I&V | `common/idempotency.ts` | `IdempotencyKey` | — |
| I14 | HTTP security headers (helmet/CSP/HSTS) | — | — | **NF** | No `helmet` dependency or headers | — | Recommended before public launch |
| I15 | Data retention / deletion policy | — | — | **NF** | No retention/erasure jobs | — | DPDP gap |
| I16 | Multi-instance-safe rate limiting / sessions | — | — | PART | Documented as single-process (`kyc/rate-limit.ts` comment) | — | Scaling risk |

## J. UX, Accessibility & Technical Quality

| ID | Feature | Role | What it does | Status | Evidence | Limitations |
|----|---------|------|--------------|--------|----------|-------------|
| J1 | Screen inventory & navigation | Both | 37 route files; role-gated stacks; custom 5-tab bar | I&V | `Mobile App/src/app/**`; `components/TabBar.tsx` | Some screens are detail-only (no edit) |
| J2 | Loading/error/empty/success states | Both | Skeleton, EmptyState, ErrorBanner, StatusPill | I-V | `components/motion.tsx`, `ui.tsx`, `feedback.tsx` | — |
| J3 | Responsive layout | Both | Safe-area, tab layout, sheets | I-V | `components/screen.tsx`, `TabBar.tsx` | — |
| J4 | Form validation | Both | Client Zod/react-hook-form + server Zod | I-V | `react-hook-form`, `zod` deps; `zod.ts` pipe | — |
| J5 | Accessibility | Both | 236 `accessibilityLabel/Role` usages; 48dp touch tokens | I-V | `rg` count 236; `constants/theme.ts` `Touch` | No automated a11y test |
| J6 | Performance / list virtualization | Both | Feed uses ScrollView+map, not FlatList/virtualized | PART | `rg` found no `FlatList`/`FlashList` | Large feeds could degrade |
| J7 | Offline / poor network | Both | `OfflineBanner` via NetInfo; Query retry=1 | I-V | `components/OfflineBanner.tsx`; `app/_layout.tsx` | No offline write queue (explicitly not claimed) |
| J8 | Mobile platform compatibility | Both | Android release APK built; iOS unverified | PART | release APK 120 MB built this session | iOS not built/tested |
| J9 | i18n (English + Tamil) | Both | 580 en keys / 549 ta keys | I-V | `i18n/strings.ts`, `i18n/ta.ts` | Tamil key count lower than EN (gap) |
| J10 | Design system / tokens | Both | Colors, spacing, typography, gradients, motion | I-V | `constants/theme.ts`, `components/*` | — |

---

<!-- ===== 04-screens-navigation.md ===== -->

# Report 4 — Screen & Navigation Inventory

## Mobile app (Expo Router)

Root: `Mobile App/src/app/`. Role groups use Stacks; the custom 5-column `TabBar` (`components/TabBar.tsx`) is rendered by `Screen` when a screen passes `tab`.

### Entry & auth

| Route | File | Purpose | APIs |
|---|---|---|---|
| `/` | `index.tsx` | Entry router: hydrate tokens → route by role | `authApi.me` |
| `/dev` | `dev.tsx` | Dev hub: API base + health check, session state | health via `client` |
| `/design-kit` | `design-kit.tsx` | Design-system gallery | none |
| `(auth)/login` | `(auth)/login.tsx` | Phone entry → request OTP | `authApi.requestOtp` |
| `(auth)/otp` | `(auth)/otp.tsx` | OTP entry; MSG91 widget verify or simulated OTP verify | `authApi.requestOtp`, `authApi.verifyMsg91`, `authApi.verifyOtp` |
| `(auth)/role` | `(auth)/role.tsx` | Choose Worker or Employer | (navigates) |
| `(auth)/profile` | `(auth)/profile.tsx` | Minimal profile (role-specific) + location picker | `authApi.onboard`, `authApi.catalog` |

### Worker (tab keys: home, explore, work, earnings, profile)

| Route | File | Purpose | APIs |
|---|---|---|---|
| `/worker` | `worker/index.tsx` | Home: nearby jobs, offers, earnings teaser | `jobsApi.feed`, `matchingApi.myOffers`, `paymentsApi.myEarnings`, `notificationsApi.unreadCount`, `authApi.logout` |
| `/jobs` | `jobs.tsx` | Explore: map-first discovery, filters/sort, search | `jobsApi.feed` |
| `/job/[publicId]` | `job/[publicId].tsx` | Job detail; apply (KYC-gated) | `jobsApi.detail`, `applicationsApi.apply`, `applicationsApi.mine` |
| `/applications` | `applications.tsx` | My applications | `applicationsApi.mine` |
| `/offers` | `offers.tsx` | Quick Match offers; accept/decline | `matchingApi.myOffers`, `matchingApi.respond` |
| `/attendance` | `attendance.tsx` | Today's shift, rotating code, check-in/out | `attendanceApi.today`, `staffApi.myEvents`, `jobsApi.detail` |
| `/event-attendance/[publicId]` | `event-attendance/[publicId].tsx` | Manager: on-site attendance marking + incentive | `staffApi.eventAttendance`, `staffApi.incentive` |
| `/earnings` | `earnings.tsx` | Earnings ledger | `paymentsApi.myEarnings` |
| `/rate` | `rate.tsx` | Rate counterparty / pending ratings | `ratingsApi.pending`, `ratingsApi.create`, `ratingsApi.summary` |
| `/complaints` | `complaints.tsx` | File/view/reply complaints | `complaintsApi.submit`, `mine`, `reply` |
| `/worker/profile` | `worker/profile.tsx` | Profile, skills, availability, photo, sessions, logout | `authApi.me`, `patchWorker`, `putSkills`, `putAvailability`, `uploadPhoto`, `sessions`, `logout` |
| `/verify` | `verify.tsx` | KYC: ID type/number, consent, doc upload, submit | `kycApi.create`, `ticket`, `upload`, `submit` |
| `/inbox` | `inbox.tsx` | Notification inbox (shared) | `notificationsApi.list`, `markAllRead` |
| `/prefs` | `prefs.tsx` | Notification preferences (shared) | `api.get/put /me/notification-prefs` |

### Employer (tab keys: home, opportunities, workers, payments, profile)

| Route | File | Purpose | APIs |
|---|---|---|---|
| `/employer` | `employer/index.tsx` | Dashboard: today, seats, applications, formation | `jobsApi.mine`, `attendanceApi.roster`, `paymentsApi.jobEarnings`, `authApi.logout` |
| `/employer/jobs` | `employer/jobs.tsx` | My opportunities; publish / delete draft / cancel | `jobsApi.publish`, `jobsApi.remove`, `jobsApi.cancel` |
| `/employer/post` | `employer/post.tsx` | Create job (draft) + publish | `jobsApi.create`, `publish`, `welfareCatalog`, `authApi.catalog` |
| `/employer/queue/[publicId]` | `employer/queue/[publicId].tsx` | Applicant queue; decide (or bulk) | `applicationsApi.queue`, `decide`, `roster` |
| `/employer/candidates/[publicId]` | `employer/candidates/[publicId].tsx` | Scored candidate recommendations | `matchingApi.candidates` |
| `/employer/quickmatch/[publicId]` | `employer/quickmatch/[publicId].tsx` | Launch Quick Match wave | `matchingApi.launch` |
| `/employer/quickhire` | `employer/quickhire.tsx` | Quick Hire hub + availability radar | `jobsApi.mine`, `quick-match/availability` |
| `/employer/workers` | `employer/workers.tsx` | All hired workers aggregated across jobs | `applicationsApi.roster`, `jobsApi.mine` |
| `/employer/attendance/[publicId]` | `employer/attendance/[publicId].tsx` | QR + roster; manual marks, approve, correct, complete job, staff assignment | `attendanceApi.*`, `staffApi.*`, `completeJob` |
| `/employer/earnings/[publicId]` | `employer/earnings/[publicId].tsx` | Earnings rows; approve; record payout | `paymentsApi.jobEarnings`, `approve`, `markPaid` |
| `/employer/payments` | `employer/payments.tsx` | Payments overview across jobs | `paymentsApi.jobEarnings` |
| `/employer/profile` | `employer/profile.tsx` | Org profile, sessions, logout | `authApi.me`, `patchOrg`, `sessions`, `logout` |

**Navigation notes / gaps**
- Detail screens are stacks without tabs; tab row only navigates (`TabBar.tsx` header comment).
- **No route for job editing** (`PATCH /jobs/:publicId` exists server-side; no UI, `api/jobs.ts` has no `update`).
- **No chat/messaging screen**, **no SOS screen**, **no account-deletion screen**.
- `/rate` is reachable but no in-app entry point from attendance/earnings was found; entry likely via notifications (`rg` found no direct link).

## Admin console (`Admin/src/`)

Single-page app (`App.tsx`) with 8 nav pages: **Dashboard, KYC queue, Users, Jobs moderation, Complaints, Payments oversight, Config & flags, Audit view** (`App.tsx` NAV constant). Login is phone OTP (`/auth/otp/request` + `/auth/otp/verify`, operator phone from `VITE_ADMIN_PHONE`) with tokens in `localStorage` and silent refresh (`Admin/src/api.ts`).

| Page | Purpose | Backing endpoints |
|---|---|---|
| Dashboard | Counters/queues | `GET /admin/stats` |
| KYC queue | Pick, view docs (audited), verify/reject | `/admin/kyc`, `/admin/kyc/:id`, `/admin/kyc/:id/documents/:docType`, `/admin/kyc/:id/decision` |
| Users | Search, detail, sanctions | `/admin/accounts`, `/admin/accounts/:id`, `/admin/accounts/:id/sanctions` |
| Jobs moderation | Hide/restore with reason | `/admin/jobs`, `/admin/jobs/:id/hide`, `.../restore` |
| Complaints | Case work + decisions + reinstate | `/admin/complaints`, `/admin/complaints/:id/decision`, `/admin/accounts/:id/reinstate` |
| Payments oversight | Payout queue, release hold | `/admin/payments/overview`, `/admin/payments/earnings/:id/release-hold` |
| Config & flags | View/set platform config | `/admin/config`, `PUT /admin/config/:key` |
| Audit view | Append-only trail | `/admin/audit` |

No separate "document access log" page in the admin UI (the data exists in `DocumentAccessLog`; surfaced only via audit where logged).

---

<!-- ===== 05-api-inventory.md ===== -->

# Report 5 — API & Integration Inventory

Base: `http://<host>:3000/api/v1` (global prefix, `bootstrap.ts`). Every route is JWT-authenticated unless `@Public()`. Roles shown are enforced by `@Roles(...)`; ownership is checked inside services.

## Auth — `auth.controller.ts`

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/auth/otp/request` | Public | Rate 10/min/IP; cooldown/TTL; simulated SMS | `OtpChallenge`, `SmsLog` |
| POST | `/auth/otp/verify` | Public | Verify code → find/create account → session | `OtpChallenge`, `Account`, `Session`, `AuditLog`, `Notification` |
| POST | `/auth/msg91/verify` | Public | Rate 10/min/IP+`msg91`; MSG91 `verifyAccessToken` with Authkey → identifier → login | `Account`, `Session`, `AuditLog` |
| POST | `/auth/refresh` | Public | Rate 30/min/IP; rotate refresh (theft detection) | `Session` |
| POST | `/auth/logout` | Auth | Revoke session / by refresh / all devices | `Session` |
| GET | `/auth/sessions` | Auth | List active sessions | `Session` |
| DELETE | `/auth/sessions/:publicId` | Auth | Revoke one (ownership) | `Session` |

## Profiles & files

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| GET | `/me` | Auth | Account + worker/employer profile + prefs + KYC badge | `Account`, `WorkerProfile`, `EmployerProfile`, `NotificationPref`, `KycSubmission` |
| POST | `/me/onboarding` | Auth | One-time role + minimal profile → ACTIVE | `Account`, `WorkerProfile`/`EmployerProfile`, `WorkerSkill`, `NotificationPref`, `AuditLog` |
| PATCH | `/me` | Worker | Patch worker profile (area resolve) + completeness | `WorkerProfile` |
| PATCH | `/me/org` | Employer | Patch org profile | `EmployerProfile` |
| PUT | `/me/skills` | Worker | Replace worker skills | `WorkerSkill` |
| PUT | `/me/availability` | Worker | Replace availability slots | `AvailabilitySlot` |
| POST | `/me/photo` | Worker | Store profile photo (validated) | `WorkerProfile.photoStorageKey` |
| GET | `/files/:key` | Auth | Serve profile photos (key allow-listed, path-safe) | — |

## KYC

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| GET | `/kyc` | Auth | Active submission (or null) | `KycSubmission` |
| POST | `/kyc` | Auth | Create/reopen submission: encrypt ID, HMAC dedupe, consent snapshot; attempt cap; rate limit | `KycSubmission`, `KycConsent` |
| POST | `/kyc/documents/upload-ticket` | Auth | Signed 10-min ticket + pre-created doc row | `KycDocument` |
| PUT | `/kyc/upload/:ticket` | Auth | Verify ticket, byte-sniff, store file | `KycDocument` |
| POST | `/kyc/submit` | Auth | DRAFT→SUBMITTED (docs + consent + cap) → admin notify | `KycSubmission`, `Notification`, `AuditLog` |
| GET | `/admin/kyc` | Admin | Queue (status filter, search) | `KycSubmission` |
| GET | `/admin/kyc/:publicId` | Admin | Submission detail | `KycSubmission`, `KycDocument` |
| GET | `/admin/kyc/:publicId/documents/:docType` | Admin | Serve document bytes + VIEW log | `KycDocument`, `DocumentAccessLog` |
| POST | `/admin/kyc/:publicId/decision` | Admin | Verify (attestation) / reject (reason) → notify + audit | `KycSubmission`, `AuditLog`, `Notification` |

## Jobs

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/jobs` | Employer | Create DRAFT + work days/skills/welfare | `Job`, `JobWorkDay`, `JobSkill`, `JobWelfare` |
| PATCH | `/jobs/:publicId` | Employer | Edit patch (ownership) | same |
| GET | `/jobs/mine` | Employer | Own jobs (drafts incl.), paginated | `Job` |
| POST | `/jobs/:publicId/publish` | Employer | DRAFT→OPEN; **requires KYC VERIFIED** | `Job` |
| POST | `/jobs/:publicId/cancel` | Employer | Cancel with crew-handling confirmation → notify | `Job`, `Application`, `Notification` |
| POST | `/jobs/:publicId/complete` | Employer | IN_PROGRESS→COMPLETED when attendance resolved; finalize earnings | `Job`, `Earning` |
| DELETE | `/jobs/:publicId` | Employer | Delete DRAFT | `Job` |
| GET | `/jobs` | Auth | Discovery feed (filters/sort/pagination, badges, distance) | `Job` |
| GET | `/jobs/:publicId` | Auth | Detail; drafts hidden from non-owners; address gated | `Job` |
| POST | `/jobs/expire-sweep` | Admin | J10 sweep (also hourly timer) | `Job`, `Application` |

## Applications & crew

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/applications` | Worker | Apply (KYC gate, row-lock, conflict guard, idempotent, Quick Match claim) | `Application`, `QuickMatchOffer`, `CrewMember`, `AuditLog` |
| GET | `/applications` | Worker | My applications (status filter) | `Application` |
| POST | `/applications/:publicId/withdraw` | Worker | Withdraw (pre-hire/hired pre-start) | `Application`, `CrewMember` |
| GET | `/jobs/:publicId/queue` | Employer | Applicant queue + sort | `Application` |
| POST | `/applications/:publicId/decision` | Employer | shortlist/waitlist/reject/hire/release | `Application`, `CrewMember`, `Notification`, `AuditLog` |
| POST | `/applications/bulk-decision` | Employer | Batch decisions with per-row results | `Application` |
| GET | `/jobs/:publicId/crew` | Employer | Crew roster + seat summary | `CrewMember` |

## Attendance

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/jobs/:publicId/attendance/token` | Employer | Rotating signed QR token for a work day | signed claims |
| GET | `/attendance/today` | Worker | Own shift token + record for today | `CrewMember`, `AttendanceRecord`, `JobWorkDay` |
| POST | `/attendance/check` | Worker/Employer | Verify token, window guards, replay guard, IN/OUT | `AttendanceRecord` |
| GET | `/jobs/:publicId/roster` | Employer | Day roster | `AttendanceRecord`, `JobWorkDay` |
| POST | `/attendance/approve` | Employer | Approve closed-out days | `AttendanceRecord` |
| POST | `/attendance/:recordId/correct` | Employer/Admin | Audited correction / reversal (reason ≥5) | `AttendanceRecord`, `AuditLog` |

## Matching & Quick Match

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| GET | `/matching/jobs/:publicId/candidates` | Employer | Scored ranked candidates + reason codes; logs match | `WorkerProfile`, `WorkerSkill`, `AvailabilitySlot`, `MatchLog` |
| POST | `/quick-match` | Employer | Launch wave of timed offers (idempotent) | `QuickMatchOffer`, `Notification` |
| GET | `/quick-match/availability` | Employer | Aggregate availability + distance bands | `CrewMember`, `Application`, `QuickMatchOffer`, `WorkerProfile` |
| GET | `/quick-match` | Worker | My offers (lazy expiry) | `QuickMatchOffer` |
| POST | `/quick-match/:publicId/respond` | Worker | Accept/decline (expiry guard); accept → application | `QuickMatchOffer`, `Application`, `CrewMember` |

## Payments

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| GET | `/earnings` | Worker | My earnings (status filter, paginated) | `Earning` |
| GET | `/jobs/:publicId/earnings` | Employer | Per-job earnings | `Earning` |
| POST | `/earnings/approve` | Employer | ELIGIBLE→APPROVED (idempotent) | `Earning` |
| POST | `/earnings/mark-paid` | Employer | Record payout, exact reconciliation, idempotent | `PaymentTransaction`, `PaymentEarning`, `Earning` |

## Ratings, complaints, staff, welfare, notifications, meta

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/ratings` | Worker/Employer | Rate counterparty on COMPLETED job (double-blind) | `Rating`, aggregates |
| GET | `/me/rating-summary` | Auth | Aggregate + distribution | `Rating` / denorms |
| GET | `/ratings/pending` | Auth | Jobs awaiting your rating | `Rating`, `Job` |
| GET | `/ratings?scope=` | Auth | Received/given | `Rating` |
| POST | `/complaints` | Worker/Employer | File case (party check, 5/24h cap); PAYMENT type holds linked earning | `Complaint`, `ComplaintEvent`, `Earning` |
| GET | `/complaints` | Worker/Employer | My cases (status filter) | `Complaint` |
| POST | `/complaints/:publicId/reply` | Worker/Employer | Party reply (returns to review) | `ComplaintEvent` |
| GET | `/admin/complaints` | Admin | Queue (status/type/severity/sort) | `Complaint` |
| POST | `/admin/complaints/:publicId/decision` | Admin | Status transitions, outcome, hold release, possible sanction | `Complaint`, `ComplaintEvent`, `Earning`, `Sanction` |
| POST | `/admin/accounts/:publicId/reinstate` | Admin | Lift suspension | `Account`, `Sanction`, `AuditLog` |
| GET | `/me/event-staff` | Worker | Jobs where I'm attendance manager | `JobStaffAssignment` |
| GET | `/jobs/:publicId/event-attendance` | Worker(manager) | Manager view for a day | `AttendanceRecord` |
| POST | `/jobs/:publicId/event-attendance/mark` | Worker(manager) | On-site marking | `AttendanceRecord` |
| GET | `/jobs/:publicId/event-attendance/incentive` | Employer | Incentive due | `Earning` |
| GET | `/jobs/:publicId/event-staff` | Employer | Assigned staff | `JobStaffAssignment` |
| POST | `/jobs/:publicId/event-staff` | Employer | Assign manager (+ incentive %) | `JobStaffAssignment` |
| DELETE | `/jobs/:publicId/event-staff/:workerPublicId` | Employer | Revoke | `JobStaffAssignment` |
| POST | `/jobs/:publicId/event-staff/incentive/apply` | Employer | Apply incentive to earnings | `Earning` |
| GET | `/welfare/catalog` | Public | Welfare items | `WelfareItem` |
| GET | `/notifications` | Auth | Inbox page (unread filter) | `Notification` |
| GET | `/notifications/unread-count` | Auth | Unread count | `Notification` |
| POST | `/notifications/read` | Auth | Mark read (ids or all) | `Notification` |
| GET | `/me/notification-prefs` | Auth | Read prefs | `NotificationPref` |
| PUT | `/me/notification-prefs` | Auth | Update prefs | `NotificationPref` |
| POST | `/devices/push-token` | Auth | Register push token (upsert) | `PushToken` |
| GET | `/config` | Public | Bootstrap config (OTP, quick match, attendance, KYC policy, locale) | static |
| GET | `/catalog` | Public | Areas, skills, categories | `Area`, `Skill`, `JobCategory` |
| GET | `/health` | Public | Health | — |

## External integrations summary

| Integration | Purpose | Status | Evidence |
|---|---|---|---|
| MSG91 OTP Widget | Login OTP (send + verify) | Integrated; server token verification implemented; live path proven in prior session, not re-run here | `auth/msg91.service.ts`, `Mobile App/src/lib/msg91.ts` |
| SMS vendor | OTP + SMS notifications | **Simulated** (no vendor) | `auth/sms.service.ts` `DevSmsAdapter`, dispatcher `sms-dev-sim` |
| Push provider | Push notifications | **Simulated** | dispatcher `push-dev-sim`; no mobile push registration |
| Email | — | **Absent** | no code |
| Payment gateway | Money movement | **Absent** (by design V1) | `payments.domain.ts:5` |
| Maps | Map discovery (client-side) | Integrated (react-native-maps); coordinates from seeded `Area` | `Mobile App/package.json`, `constants/areaGeo.ts` |
| Object storage | KYC docs / photos | **Local disk** (`UPLOAD_DIR`) | `kyc.service.ts`, `files.controller.ts` |
| Google Maps API key | Manifest meta-data present | Configured in Android manifest | `android/app/src/main/AndroidManifest.xml:18` |

---

<!-- ===== 06-business-rules.md ===== -->

# Report 6 — Business Rules & Restrictions

All rules below are enforced in code; pure transition tables live in `*.domain.ts` and are unit-tested.

## Authentication & sessions

- OTP: **60s cooldown**, **120s TTL**, **5 attempts**; code stored as HMAC hash, never plaintext (`otp.service.ts`; `config otp`).
- OTP rate: **10/min per IP** (request), **10/min per IP+phone** (verify), **30/min per IP** (refresh) — in-memory (`auth.service.ts` `checkRate`).
- MSG91 verify: **10/min per IP** (`auth.service.ts:62`).
- Login refused for `SUSPENDED` (`ACCOUNT_SUSPENDED`) and `CLOSED` (`ACCOUNT_CLOSED`).
- Access token ~**15 min** (`ACCESS_TTL_SEC` 900); refresh ~**30 days**, rotating with family theft detection → `REFRESH_TOKEN_REUSED`.
- One role per account; onboarding is one-time (`profiles.service.ts:124` → `STATE_INVALID`).
- Admin role granted server-side for phones in `ADMIN_PHONES` at every login.

## KYC policy (`config kyc`, `kyc.domain.ts`)

| Rule | Value | Evidence |
|---|---|---|
| ID types | PAN, VOTER, DRIVING, PASSPORT (Aadhaar deferred) | schema:131 |
| Attempt cap | 3 (configurable `KYC_MAX_ATTEMPTS`) | `configuration.ts`; `assertCanCreate` |
| Docs required to submit | ≥1 | `assertSubmittable` |
| Consent required to submit | yes (version + text snapshot + IP hash) | `assertSubmittable`; `KycConsent` |
| Duplicate ID across accounts | rejected (`@@unique([accountId,idNumberHash])` → VALIDATION_FAILED) | e2e `kyc.e2e-spec` |
| Verify decision | requires explicit `idNumberMatched` attestation | `assertDecidable` |
| Reject decision | requires reason ≥5 chars | `assertDecidable` |
| After VERIFIED | terminal — corrections via support | `assertCanCreate` |
| Upload | JPEG/PNG/WEBP only, byte-sniffed, ≤5 MB (`KYC_MAX_BYTES`) | `docRules` |
| Upload ticket | signed, 10-min expiry, ownership-bound | `issueTicket`, `saveDocument` |
| KYC endpoint limits | create 10, ticket 20, upload 30, submit 10 per 60s | `config kyc.rate` |
| Gates | **apply** (worker), **be hired** (worker), **publish** (employer) all require VERIFIED | `applications.service.ts:174`, `:654`; `jobs.domain.ts:44` |

## Job lifecycle (`jobs.domain.ts` — J1–J11)

| Event | From → To | Actors | Guard |
|---|---|---|---|
| PUBLISH | DRAFT→OPEN | Employer | **KYC VERIFIED** |
| FIRST_APPLICATION | OPEN→HIRING | System | — |
| STAFFED | OPEN/HIRING→FILLED | System | headcount reached |
| SHORTFALL | FILLED→HIRING | System | seat released |
| RELEASE_ALL | HIRING→OPEN | System | no hires left |
| START | OPEN/HIRING/FILLED→IN_PROGRESS | System/Employer | — |
| COMPLETE | IN_PROGRESS→COMPLETED | Employer/System | all days attendance-resolved |
| CLOSE | COMPLETED→CLOSED | Employer/System | earnings settled |
| CANCEL | OPEN/HIRING/FILLED→CANCELLED | Employer/Admin | crew-handling confirmed (reason) |
| EXPIRE | OPEN/HIRING→EXPIRED | System | past ends, unfilled (hourly + admin trigger) |
| DELETE | DRAFT→DELETED | Employer | — |

Work-window rules: reversed/absurd ranges rejected; max **366**-day span; **≤90** derived days (`deriveWorkDays`).

## Application rules (`applications.domain.ts` — A0–A10)

- Apply guard: job must be OPEN/HIRING with a free seat; CANCELLED→`JOB_CANCELLED`; FILLED/full→`JOB_ALREADY_FILLED`; other states→`JOB_NOT_OPEN`.
- One application per (job, worker) → `DUPLICATE_APPLICATION`.
- Legal transitions: shortlist APPLIED/WAITLISTED→SHORTLISTED; waitlist APPLIED/SHORTLISTED→WAITLISTED; reject from APPLIED/WAITLISTED/SHORTLISTED→REJECTED; hire from APPLIED/WAITLISTED/SHORTLISTED→HIRED; release HIRED→CANCELLED (crew RELEASED, reason required); withdraw from pre-hire or HIRED before job IN_PROGRESS/COMPLETED/CLOSED.
- **Double-booking guard:** daily windows overlap ⇒ `CREW_DOUBLE_JOB` at apply and hire; queue shows a conflict warning (`windowsOverlap`).
- Hire requires worker KYC VERIFIED; re-checked inside the transaction; seat race → `HIRE_RACE_LOST`/`JOB_ALREADY_FILLED`.
- Deleting a DRAFT is allowed; no re-apply after withdraw (V1).

## Matching rules (`matching.domain.ts`)

Weights (version 1, sum 100): proximity 25, skill 25, reliability 15, rating 15, recency 10, availability 5, overlap 5. Signals are integer milli-units; unknown coordinates ⇒ neutral 400; unrated ⇒ neutral 600; no attendance history with jobs ⇒ neutral 500. Reason codes only for ≥900 signals.
Quick Match: respond-by **+30 min** (`ATENDANCE…`/`QUICKMATCH_EXPIRY_SEC` 1800); expired window wins over the choice; wave number increments per job; offer requires job OPEN/HIRING and worker `openToWork`; already-applied/applied/offered workers skipped.

## Attendance rules (`attendance.domain.ts` — T0–T6)

- Check-in window: `[dayStart − grace(30m), dayStart + cutoff]`; out-of-window ⇒ `ATTENDANCE_WINDOW_CLOSED`.
- Check-out until `dayEnd + grace`; auto-close overdue CHECKED_IN and no-show abandoned `NOT_STARTED` days.
- Approve only `CHECKED_OUT` → `APPROVED` (`approveEligible`); NO_SHOW stays NO_SHOW.
- Reversal requires reason ≥5 chars and only from `CHECKED_IN`.
- Corrections require reason ≥5 chars; never reopen APPROVED or move back to NOT_STARTED; separate reversal path.
- Token: signed, rotating (60s TTL), replay guard via `checkTokenId`; duplicate check-in ⇒ `ATTENDANCE_DUPLICATE`; manual marks restricted to the hiring employer or the assigned manager; only crew members can be marked.

## Money rules (`payments.domain.ts` — P0–P9)

- Amount = job terms × approved work: DAY = rate×days; HOUR = rate×minutes/60; TOTAL = rate; NO_SHOW pays 0.
- Legal transitions: eligible PENDING→ELIGIBLE; approve ELIGIBLE→APPROVED (amount locked); pay APPROVED/PROCESSING→PAID; adjust PENDING/ELIGIBLE/APPROVED/PROCESSING (pre-PAID only); cancel PENDING→CANCELLED; hold ELIGIBLE/APPROVED→ON_HOLD; release ON_HOLD→APPROVED.
- PAID is immutable; every worker-initiated money write refused by role guard.
- Mark-paid reconciliation: client `totalPaise` must equal server locked amounts, same currency, non-empty → else **409 AMOUNT_MISMATCH** (`reconciles`).
- Money writes require an `Idempotency-Key`.
- No commission/fee engine; adjustments are the only deduction mechanism.

## Ratings rules (`ratings.domain.ts`)

- Only counterparties of a **COMPLETED** job; once per (job, rater, ratee) → `ALREADY_RATED`.
- Employer may rate any hired worker of the job; worker may rate the job's employer.
- Comments are **double-blind**: visible when both submitted, or after **48 h**.
- Aggregates recomputed in integer milli-units.

## Complaint rules (`complaints.domain.ts` — L0–L7)

- Legal transitions: OPEN→UNDER_REVIEW (admin); UNDER_REVIEW→WAITING_ON_PARTY/RESOLVED/DISMISSED (admin); WAITING_ON_PARTY→UNDER_REVIEW (party/admin)/RESOLVED/DISMISSED (admin)/CLOSED_TIMEOUT (system); RESOLVED/DISMISSED→OPEN (admin, **once only**).
- Spam cap: **5 complaints / account / rolling 24 h**.
- Party check: submitter, job owner, or crew of the linked job; unlinked complaints are inherently the submitter's.
- PAYMENT complaints hold the linked earning (only `APPROVED` earnings are holdable); resolving releases (ON_HOLD→APPROVED).
- Sanctions: WARN / SUSPEND / BAN (SUSPEND/BAN set account SUSPENDED and kill sessions); reinstate restores access + `ACCOUNT_REINSTATED`.

## Admin & permissions

- All `/admin/*` routes `@Roles('admin')`; admin identity from `ADMIN_PHONES` allow-list.
- Moderation: hidden jobs (`hiddenAt`) are excluded from discovery and worker detail; owner keeps access.
- Config edits write `PlatformConfig` with version; audit row appended.
- Audit log is append-only (migration grants no UPDATE/DELETE to the app role, per schema comment).

## Notification rules

- Channel plan = INAPP (always) + PUSH/SMS per event catalog and user prefs; OTP SMS exempt from mute.
- Outbox dedupe key `eventKey:contextType:contextPublicId:recipient`; retries 3× with `60s × attempt` backoff then `DEAD`.
- **quietHours is stored but not applied** by the dispatcher (confirmed: only `pushEnabled`/`smsEnabled` consumed in `channels.ts`).

---

<!-- ===== 07-journeys.md ===== -->

# Report 7 — End-to-End User Journeys

Each journey is traced against code. "Verified" means an automated test exercises the path (`Backend/test/journey.e2e-spec.ts` and module e2e suites).

## Journey 1 — New Worker: register → OTP → profile → KYC → discover → apply → offer → accept → attendance → earnings

| Step | Endpoint / screen | Code | Outcome / failure paths |
|---|---|---|---|
| Register | `POST /auth/otp/request` · `(auth)/login` | `auth.service.requestOtp` | `OTP_COOLDOWN`, `RATE_LIMITED` |
| OTP | `POST /auth/otp/verify` or `POST /auth/msg91/verify` · `(auth)/otp` | `verifyOtp` / `verifyMsg91` → `completeLogin` | `OTP_INVALID/EXPIRED/MAX_ATTEMPTS`, `ACCOUNT_SUSPENDED` |
| Onboarding | `POST /me/onboarding` · `(auth)/role`, `(auth)/profile` | `profiles.onboard` | `STATE_INVALID` if role already set |
| Profile | `PATCH /me`, `PUT /me/skills`, `PUT /me/availability`, `POST /me/photo` | `profiles.*` | completeness computed |
| KYC | `/kyc` → ticket → `PUT /kyc/upload/:ticket` → `/kyc/submit` → admin decide · `/verify` | `kyc.service` | `KYC_ATTEMPT_CAP`, `DOCUMENT_REQUIRED`, `KYC_SUBMISSION_ACTIVE`, `FILE_*` |
| Discover | `GET /jobs` · `/jobs`, `/job/[publicId]` | `jobs.feed` | empty state; badges show skill/experience/KYC readiness |
| Apply | `POST /applications` · job detail | `applications.apply` | **KYC_REQUIRED** if not verified; `DUPLICATE_APPLICATION`; `CREW_DOUBLE_JOB`; `JOB_ALREADY_FILLED`; `HIRE_RACE_LOST` at hire |
| Offer | `GET /quick-match` → `POST /quick-match/:id/respond` · `/offers` | `matching.myOffers/respond` | `QUICKMATCH_EXPIRED`; accept creates application + auto-hire path |
| Hired | employer `POST /applications/:id/decision` action=hire | `applications.decide` | worker KYC re-checked; crew ACTIVE; job may flip FILLED |
| Attendance | `GET /attendance/today` → `POST /attendance/check` · `/attendance` | `attendance.today/check` | `ATTENDANCE_WINDOW_CLOSED`, `ATTENDANCE_DUPLICATE`, token invalid/expired, not-on-crew `FORBIDDEN` |
| Approval | employer `POST /attendance/approve` | `attendance.approve` | only CHECKED_OUT |
| Completion | employer `POST /jobs/:id/complete` | `jobs.complete` → `payments.finalizeJobEarnings` | attendance must be resolved |
| Earnings | employer approve → mark-paid; worker `GET /earnings` · `/earnings` | `payments.approve/markPaid` | `EARNING_STATE_INVALID`, `AMOUNT_MISMATCH` |
| Rating | `POST /ratings` · `/rate` | `ratings.create` | `NOT_JOB_PARTY`, `ALREADY_RATED`, `STATE_INVALID` (only COMPLETED) |

**Verdict:** complete, with tests covering register→apply→hire→check-in/out→approve→complete→approve earnings→payout→rate (`journey.e2e-spec.ts`, 16 tests). Manual steps: admin KYC decision; employer pays offline.

## Journey 2 — New Employer: register → OTP → profile → post → search → select → offer → hire → attendance → payment

| Step | Endpoint / screen | Code | Notes |
|---|---|---|---|
| Register/OTP | same as Journey 1 | `auth.service` | role employer |
| Onboarding | `POST /me/onboarding` (role employer) | `profiles.onboard` | sets `EmployerProfile`, ACTIVE |
| KYC | `/kyc` flow + admin decide | `kyc.service` | required to publish |
| Post job | `POST /jobs` → `POST /jobs/:id/publish` · `/employer/post` | `jobs.create/publish` | draft first; publish needs VERIFIED; `deriveWorkDays` limits |
| Worker search | `GET /matching/jobs/:id/candidates`, `GET /quick-match/availability` · `/employer/candidates/[id]`, `/employer/quickhire` | `matching.candidates/availability` | **no open worker directory**; only scored candidates for a job |
| Select/hire | `POST /applications/:id/decision` (or bulk) · `/employer/queue/[id]` | `applications.decide/bulk` | race-safe seats; release with reason |
| Quick hiring | `POST /quick-match` · `/employer/quickmatch/[id]` | `matching.launch` | timed offers; workers accept → applications |
| Attendance | `POST /jobs/:id/attendance/token`, `POST /attendance/check` (manual), `approve`, `correct` · `/employer/attendance/[id]` | `attendance.*` | QR + manual + manager role |
| Payment | `POST /earnings/approve` → `POST /earnings/mark-paid` · `/employer/earnings/[id]` | `payments.*` | record-only payout (offline transfer) |

**Verdict:** complete end-to-end; tested in `jobs.e2e-spec.ts`, `applications.e2e-spec.ts`, `attendance.e2e-spec.ts`, `staff.e2e-spec.ts`. **Gap:** no free-form worker search; job editing not exposed in app.

## Journey 3 — Admin: login → KYC queue → document review → approve/reject → user notified

| Step | Endpoint / page | Code |
|---|---|---|
| Login | `POST /auth/otp/request` + `/verify` with operator phone · Admin login | `auth.service` + `ADMIN_PHONES` |
| Queue | `GET /admin/kyc` · KYC queue page | `kyc.adminQueue` |
| Pick | `GET /admin/kyc/:id` (+ status→UNDER_REVIEW on pick) | `kyc.adminPick` |
| View docs | `GET /admin/kyc/:id/documents/:docType` | `kyc.adminViewDocument` → `DocumentAccessLog` |
| Decide | `POST /admin/kyc/:id/decision` | `kyc.adminDecide` → `AuditLog` + `KYC_DECISION` notification |
| Notified | app `/inbox` | `dispatcher` → `Notification` |

**Verdict:** complete and tested (`kyc.e2e-spec.ts`, `admin.e2e-spec.ts`). Failure paths: `KYC_SUBMISSION_ACTIVE`, missing attestation/reason, `STATE_INVALID` for DRAFT.

## Journey 4 — Employer payment initiation → status → transaction record → worker earnings/payout

| Step | Endpoint | Code | Notes |
|---|---|---|---|
| Earnings generated | job completion | `payments.finalizeJobEarnings` | PENDING→ELIGIBLE from approved attendance |
| Approve | `POST /earnings/approve` | `payments.approve` | amount LOCKED at APPROVED |
| Record payout | `POST /earnings/mark-paid` | `payments.markPaid` | `PaymentTransaction` + `PaymentEarning`; `AMOUNT_MISMATCH` guard; idempotent |
| Worker sees | `GET /earnings` | `payments.myEarnings` | PAID row |
| Hold/release | complaint flow | `complaints.*` | ON_HOLD ↔ APPROVED |

**Verdict:** implemented and tested, but **record-only** — no gateway, no disbursement, no receipt/invoice. Status tracking is internal.

## Journey 5 — Worker/employer complaint → admin handling → resolution

| Step | Endpoint | Code | Notes |
|---|---|---|---|
| Submit | `POST /complaints` · `/complaints` | `complaints.submit` | party check; `rateLimitOk` 5/24h; PAYMENT type holds linked APPROVED earning |
| Ack | dispatcher | `COMPLAINT_ACK` notification | admin `ADMIN_QUEUE_ALERT` |
| Reply | `POST /complaints/:id/reply` | `complaints.reply` | returns to UNDER_REVIEW (L3) |
| Admin decide | `POST /admin/complaints/:id/decision` | `complaints.decide` | transitions, outcome, hold release, sanctions |
| Reopen | admin only, once | `canReopen` | `ClOSED_TIMEOUT` after 7 days silence (sweep) |
| Reinstate | `POST /admin/accounts/:id/reinstate` | `complaints.reinstate` | restores suspended account |

**Verdict:** complete and tested (`complaints.e2e-spec.ts`, 8 tests), including the hold/release, spam cap, timeout sweep, and sanction/session-kill paths. **Note:** `sweepTimeouts()` has no scheduler caller (see Report 8) — it is exercised by tests but will not run automatically in production unless invoked.

---

<!-- ===== 08-gaps-risks.md ===== -->

# Report 8 — Implementation Gaps & Risks

Severity: **P0** launch-blocking · **P1** high (fix before scale) · **P2** medium · **P3** low/enhancement.
"Launch-blocking?" is judged for a production launch with real users, not for a demo.

## P0 — Launch-blocking

| # | Gap | What exists | What is missing | Impact | Dependencies | Blocking? |
|---|---|---|---|---|---|---|
| P0-1 | Real OTP SMS vendor | `DevSmsAdapter` logs a simulated send; MSG91 widget path is real | No SMS provider + DLT registration | Without MSG91 fully configured, real users cannot log in | MSG91 account, DLT, egress IP allow-list, `MSG91_AUTHKEY` | **Yes** (owner action, external) |
| P0-2 | Push notifications | Outbox + `PushToken` table + registration endpoint | Real push provider; mobile never registers a token (no `expo-notifications`) | Users miss offers/hire/payment alerts when app is closed — core to a marketplace | Expo push/FCM/APNs project; mobile token registration | **Yes** for a usable launch |
| P0-3 | Production deployment & first-run migrations | Local dev server verified; production API previously served an older build | Deploy current backend + run migrations + secrets + TLS | Users hit 404/old API | Host, DB, DNS (`api.swon.in`), secrets rotation | **Yes** |
| P0-4 | KYC document storage hardening | Local disk, private access, validated bytes | Object storage + per-file encryption at rest + retention/erasure | Sensitive ID images at rest unencrypted; DPDP exposure | S3-compatible bucket | **Yes** for compliance |

## P1 — High

| # | Gap | Now | Missing | Impact |
|---|---|---|---|---|
| P1-1 | Rate limits are per-process memory | OTP/KYC/refresh windows in maps | Redis/shared store | Multi-instance deploy silently weakens abuse protection |
| P1-2 | Complaint timeout sweep unscheduled | `complaints.sweepTimeouts()` exists, tested | A scheduler caller | Cases never auto-close on silence; holds linger |
| P1-3 | `quietHours` ignored | Stored and returned | Dispatcher enforcement | Users can be notified during quiet hours |
| P1-4 | No HTTP security headers | CORS allowlist + guards | `helmet` (CSP/HSTS/X-Frame) | Reduced defense-in-depth |
| P1-5 | Employer worker search absent | Per-job scored candidates only | Cross-job worker search/directory | Weaker employer acquisition/fulfilment vs competitors |
| P1-6 | Job editing not in the app | `PATCH /jobs/:id` exists | UI + client call | Employers cannot fix a posted job without cancel/repost |
| P1-7 | No account deletion / phone change | `closedAt`, `PHONE_CHANGE` placeholders | Endpoints + flows | No self-service lifecycle; compliance gap |
| P1-8 | Payment settlement manual & record-only | Reconciliation + ledger | Gateway/payouts/invoices | Operational load; no in-app money movement |

## P2 — Medium

| # | Gap | Now | Missing | Impact |
|---|---|---|---|---|
| P2-1 | No chat / direct messaging | Complaints thread + notifications | Real-time or async messaging | Weaker coordination between host and crew |
| P2-2 | No SOS / emergency | — | Panic flow with location | Field-worker safety gap |
| P2-3 | Email channel absent | Schema allows it | Provider + templates | No email receipts/notices |
| P2-4 | Tamil coverage below English | 549 vs 580 keys | Complete translation | Some strings fall back to English |
| P2-5 | Feed uses ScrollView, not virtualized | Full render | `FlatList`/`FlashList` | Large feeds could jank on low-end devices |
| P2-6 | `q` search uses LIKE | `contains` on title/description | Indexed full-text | Slow at scale; no fuzzy/relevance |
| P2-7 | No radius filter in worker feed | Per-item distance badge | Server-side radius | Users can't constrain discovery by distance |
| P2-8 | Employer `verificationStatus` unused | Column defaults UNVERIFIED | Any writer/reader beyond display | Dead field; verification semantics live in KYC only |
| P2-9 | Some seeded `platform_config` keys unconsumed | 12 rows seeded | Code reading e.g. `RATING_WINDOW_DAYS`, `GRACE_DAYS_CLOSE` | Config appears tunable but is inert |
| P2-10 | Admin analytics limited | Counters only | Time-series/exports | Weak operational insight |
| P2-11 | No iOS build verified | Android APK built | iOS build/sign/run | Platform coverage unknown |

## P3 — Low / enhancement

| # | Gap | Notes |
|---|---|---|
| P3-1 | No re-apply after withdrawal | Explicit V1 rule (`applications.service`) |
| P3-2 | No one-tap "replace worker" | Release + re-hire manually |
| P3-3 | `DocumentAccessLog` has no admin UI | Data exists; only in audit trail |
| P3-4 | `MatchLog` pool capped at 500 | Fine for launch scale; revisit |
| P3-5 | No CI workflow files in tree | `.github/workflows` absent though README references `ci.yml` |
| P3-6 | No a11y automated tests | 236 manual a11y props present |

## Risk themes

1. **External integrations are the real launch gate**, not code completeness: SMS/OTP, push, storage, deployment.
2. **Simulated channels can masquerade as working features** in demos — push/SMS must be labelled as simulated in any client-facing material until wired.
3. **Single-process assumptions** (rate limits, in-process sweeps/outbox drain) are safe now but must move to shared infra before horizontal scaling.
4. **Privacy/compliance depth** is strong for IDs but incomplete for documents/media and retention.

---

<!-- ===== 09-testing-evidence.md ===== -->

# Report 9 — Testing & Evidence

All commands below were executed during **this audit (2026-10-19)** unless marked otherwise. No project files were changed by the test runs (backend e2e uses its configured test database).

## Backend unit tests

```
cd Backend && npm test          # vitest run
```
Result: **19 test files passed · 257 tests passed** (duration ≈ 52s).

| Suite | Tests |
|---|---|
| applications.domain.spec | 42 |
| kyc.domain.spec | 27 |
| payments.domain.spec | 26 |
| jobs.domain.spec | 25 |
| attendance.domain.spec | 25 |
| matching.domain.spec | 20 |
| ratings.domain.spec | 19 |
| staff.domain.spec | 16 |
| complaints.domain.spec | 13 |
| msg91.service.spec | 8 |
| token.service.spec / otp.service.spec | 7 / 7 |
| kyc rate-limit.spec | 5 |
| profiles completeness.spec | 5 |
| notifications channels.spec | 4 |
| work-type.spec | 3 |
| network.spec | 2 |
| matching.service.spec | 2 |
| health.controller.spec | 1 |

Note: `msg91.service.spec` deliberately exercises rejection, provider error codes (418 etc.), and a network failure (`ECONNRESET`) — the `Error`-level lines in the log are **expected test fixtures**, not failures.

## Backend e2e tests

```
cd Backend && npm run test:e2e   # vitest run --config vitest.config.e2e.ts
```
Result: **12 files passed · 124 tests passed** (duration ≈ 204s).

| File | Tests | Notable coverage |
|---|---|---|
| journey.e2e-spec | 16 | Full worker+employer journey incl. QR attendance, earnings, ratings |
| kyc.e2e-spec | 22 | Admin bootstrap, consent/encryption, submit, verify, duplicate ID |
| applications.e2e-spec | 12 | KYC gate, J2 flip, withdraw, conflict guard, release, bulk, roster |
| notifications.e2e-spec | 12 | Outbox/inbox/prefs/push-token |
| jobs.e2e-spec | 11 | Onboarding, feed & badges, cancel |
| staff.e2e-spec | 11 | Event-manager role, marking, incentive |
| attendance.e2e-spec | 9 | Check-in/replay/duration, auto-close/no-show |
| admin.e2e-spec | 9 | Sanctions, job moderation |
| complaints.e2e-spec | 8 | Hold/release, spam cap, status machine, sanction, timeout sweep |
| auth.e2e-spec | 7 | Register→verify→tokens→welcome→audit; onboarding; profiles |
| msg91.e2e-spec | 5 | MSG91 token path |
| app.e2e-spec | 2 | Bootstrap/health |

## Mobile

```
cd "Mobile App" && npx tsc --noEmit   # exit 0
cd "Mobile App" && npm test            # jest
```
Result: **4 suites / 30 tests passed** — `msg91.test.ts`, `msg91-unconfigured.test.ts`, `mapRegion.test.ts`, `session.test.ts`.

## Build / lint / typecheck

| Target | Command | Result |
|---|---|---|
| Backend build | `npm run build` (`nest build`) | ✅ exit 0 |
| Backend lint | `npm run lint` (`oxlint --type-aware src/ test/`) | ✅ **0 warnings, 0 errors** on 160 files |
| Mobile typecheck | `npx tsc --noEmit` | ✅ exit 0 |
| Admin build | `npm run build` (`tsc --noEmit && vite build`) | ✅ exit 0 (index ~268 kB JS / 17 kB CSS) |
| Android release APK | `gradlew :app:assembleRelease` (JDK 21) | ✅ `app-release.apk` (~120 MB, universal ABIs), signed with debug keystore |

## Existing vs audit-run distinction

- **Existing tests:** the suites above are part of the repo (they were not written by this audit).
- **Executed in this audit:** all unit, e2e, mobile, typecheck, lint and build commands listed here were run on 2026-10-19; results are reproduced above.
- **Not run in this audit:** live MSG91 WhatsApp OTP end-to-end (requires a human to receive the OTP and an allow-listed egress IP); iOS build; production deploy; load/performance tests.

## Untested / weakly covered areas

- No automated coverage for the **Admin React UI** (only backend admin endpoints).
- No tests for **mobile screens** beyond session/msg91/mapRegion helpers.
- No tests for `complaints.sweepTimeouts()` scheduling (there is no scheduler).
- No tests for notification **quiet hours** (unimplemented) or real push/SMS delivery.
- No contract tests between `packages/contracts` and mobile beyond TypeScript types.
- No security/penetration tests; no load tests.

## Known failures

None observed in this audit. The only non-zero exits encountered were PowerShell wrapper notices around `npm`, not test/tool failures.

---

<!-- ===== 10-competitor-readiness.md ===== -->

# Report 10 — Competitor-Comparison Readiness

Only capabilities with **evidence in this repository** are listed. For each, the exact artefact a future competitor comparison must be run against is named. No competitor research was performed.

## 1. Authentication & verification

| Capability | SWON evidence | Evidence needed for comparison |
|---|---|---|
| Phone-first auth (OTP) | `Backend/src/auth/auth.service.ts`, `otp.service.ts` | Auth methods offered; OTP channel (SMS/WhatsApp/voice); cooldown/TTL policies |
| WhatsApp OTP via MSG91 widget | `auth/msg91.service.ts`, `Mobile App/src/lib/msg91.ts` | Whether competitors use WhatsApp OTP and by which provider |
| Session security (rotation, theft detection) | `auth/token.service.ts` | Token lifetimes, multi-device session management |
| KYC document types | PAN/VOTER/DRIVING/PASSPORT (`kyc.domain.ts`, schema:131) | Supported IDs incl. Aadhaar/DigiLocker |
| Automated KYC (OCR/liveness/face match) | **Absent** — human review only | Whether competitor KYC is automated vs manual; verification time |
| Duplicate identity detection | `idNumberHash` + unique constraint | Dedupe/fraud controls |
| Consent capture (DPDP evidence) | `KycConsent` text snapshot + version | Consent records/compliance posture |

## 2. Worker acquisition & onboarding

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Minimal-profile onboarding | `profiles.service.ts` `onboard` | Time-to-first-application; onboarding steps |
| Skills + availability + work-type | `WorkerSkill`, `AvailabilitySlot`, `WorkerProfile.workType` | Depth of worker profile (certifications, languages) |
| Profile completeness scoring | `profiles/completeness.ts` (weighted) | Profile quality mechanics |
| Bilingual (en/ta) | `i18n/strings.ts`, `ta.ts` | Language coverage |
| Referral/agent/vendor acquisition | **Absent** | How competitors acquire workers (agents, referrals) |

## 3. Employer acquisition & onboarding

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Org profile + KYC-to-publish | `profiles.onboard`, `EmployerProfile`, publish gate | Employer vetting requirements |
| Multi-org / team accounts | **Absent** (one employer profile per account) | Enterprise/team features |
| GSTIN/PAN capture | `EmployerProfile.gstin`, `panRef` | Billing/compliance fields |

## 4. Job posting & discovery

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Draft → publish → lifecycle (9 states) | `jobs.domain.ts` J1–J11 | Job lifecycle flexibility |
| Multi-day jobs + per-day work windows | `JobWorkDay`, `deriveWorkDays` | Shift/scheduling granularity |
| Pay types HOUR/DAY/TOTAL | `payType` + `payLabel` | Pay model variety |
| Welfare benefits on jobs | `JobWelfare`, `WelfareItem` | Non-wage benefits support |
| Filters/search/sort | `jobs.feed`, `jobSearchSchema` | Search quality (geo, radius, relevance) |
| Job editing in app | **Absent UI** | Edit-after-publish support |
| Worker feed radius filter | **Absent** | Distance-based discovery |
| Map discovery | `jobs.tsx`, `OpportunityMapView.tsx` | Map UX |

## 5. Search & matching

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Explainable weighted scoring (7 signals, versioned) | `matching.domain.ts`, `MatchLog` | Match algorithm transparency |
| Quick Match flash offers (30-min window) | `matching.service.ts` `launchInner` | Instant-hire mechanisms (gig urgent hiring) |
| Availability aggregates w/ distance bands | `matching.service.ts` `availability` | Nearby-worker visibility |
| Employer worker directory search | **Absent** | Worker search breadth |
| AI/ML ranking | **Absent** (deterministic weights) | Whether competitors use ML |

## 6. Hiring & workforce management

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Race-safe hiring, seat counting | `applications.service.ts` row-lock | Reliability under concurrency |
| Shortlist/waitlist/reject/bulk decisions | `applications.domain.ts`, `bulk` | Queue management depth |
| Crew roster + release with reason | `CrewMember`, `roster` | Crew lifecycle |
| Per-job attendance-manager role | `JobStaffAssignment`, `staff.service.ts` | On-site supervisor features |
| Worker replacement flow | Manual (release + re-hire) | Any one-tap replacement |

## 7. Attendance & work tracking

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Rotating signed QR attendance (60s) | `attendance.service.ts`, `attendance.domain.ts` | Geo/QR/biometric attendance |
| Check-in/out windows with grace | `assertCheckInWindow`, `assertCheckOutWindow` | Tolerance rules |
| Auto-close + no-show sweep | `attendance.service.ts` `sweep` | Automation |
| Approval + audited corrections | `approve`, `correct` | Audit/edit controls |
| GPS capture on attendance | `AttendanceRecord.sourceLat/Lng` (columns exist) | Whether populated/used in practice (verify at runtime) |

## 8. Payments & earnings

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Earnings from approved attendance | `payments.domain.ts` `computeEarningAmount` | Pay computation model |
| Employer approval + exact reconciliation | `payments.service.ts` `approve`, `markPaid`, `reconciles` | Settlement accuracy |
| Gateway / instant payout | **Absent** | Payout speed and rails |
| Platform fee/commission | **Absent** | Monetization model (critical comparator) |
| Wallet/ledger balance | **Absent** (ledger list only) | Wallet features |
| Invoices/receipts/tax | **Absent** | Compliance/accounting features |

## 9. Communication & notifications

| Capability | Evidence | Needed for comparison |
|---|---|---|
| In-app inbox with retry outbox | `dispatcher.service.ts`, `inbox.service.ts` | Notification reliability |
| Push | **Simulated** | Push implementation |
| SMS | **Simulated** | SMS use-cases |
| WhatsApp (beyond OTP) | **Absent** | WhatsApp-first communication |
| Chat/messaging | **Absent** | In-app chat |
| Preferences + quiet hours | Prefs stored; quiet hours not enforced | Notification controls |

## 10. Trust, safety & complaints

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Double-blind ratings | `ratings.domain.ts` | Rating integrity |
| Complaints with payment holds | `complaints.service.ts` | Dispute/payment protection |
| Sanctions (warn/suspend/ban) + reinstate | `admin.service.ts`, `complaints.reinstate` | Enforcement tooling |
| Append-only audit log | `AuditLog`, `admin.auditList` | Auditability |
| SOS / emergency | **Absent** | Worker safety features |
| Insurance/benefits | **Absent** | Worker protection offers |

## 11. Admin operations & analytics

| Capability | Evidence | Needed for comparison |
|---|---|---|
| KYC queue + logged doc access | `kyc.admin*`, `DocumentAccessLog` | Ops review workflow |
| Job moderation (hide/restore) | `admin.hideJob/restoreJob` | Content moderation |
| Payments oversight + hold release | `admin.paymentsOverview/releaseHold` | Finance ops |
| Platform config editing | `admin.configList/configSet` | Tunability |
| Analytics/reporting | Counters only | Dashboards/BI/export |

## 12. Pricing & business model

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Platform commission / fees | **Absent** — no fee engine anywhere | Competitor take-rate/commission |
| Subscription/pricing tiers | **Absent** | Pricing model |
| Job posting fees | **Absent** | Monetization mechanics |
| Reference pay guidance | `JobCategory.suggestedPayMinPaise` (guidance only) | Wage benchmarking |

> **Important for comparison fairness:** SWON's current model is explicitly "compute, record, reconcile" money with no gateway and no platform fee. Any competitor comparison on pricing must not assume SWON already monetizes transactions.

---

<!-- ===== 11-open-questions.md ===== -->

# Report 11 — Open Questions, Conflicting Evidence & Evidence Pack

## A. Questions requiring clarification from the product owner

1. **KYC gate strictness.** Code requires KYC **to apply** (`applications.service.ts:169-175`) and to be hired (`:652-655`), and to publish (`jobs.domain.ts:44`). Some design notes describe "browse **and apply** free; verify to be hired." Which is intended for launch — verify-to-apply, or verify-only-to-be-hired?
2. **SMS/OTP channel of record.** Is production intended to use (a) MSG91 OTP **Widget** only (client sends via widget, server verifies), (b) a backend SMS vendor through `DevSmsAdapter`'s port, or (c) both? This determines what "OTP delivery" means in competitor comparisons.
3. **Payments model.** Confirmed V1 is record-only with no commission. Is a platform commission/fee or a payment gateway planned for V1.x? This is central to pricing comparisons.
4. **Push notifications.** Should the mobile app register push tokens in V1 (no `expo-notifications` dep today), or is push deferred?
5. **Job editing.** `PATCH /jobs/:id` exists but is not exposed in the app. Was editing intentionally deferred, or is the API ahead of the UI (to be wired)?
6. **Complaint timeout sweep.** `sweepTimeouts()` exists but has no scheduler. Should it run on a timer like the job/attendance/match sweeps?
7. **quietHours.** The preference is stored and shown but never enforced. Intended behaviour for notifications during quiet hours?
8. **Seed/config keys.** `RATING_WINDOW_DAYS`, `GRACE_DAYS_CLOSE`, `QUICKMATCH_WAVE_MULTIPLIER` are seeded but not clearly consumed. Are they aspirational or should code read them?
9. **Employer `verificationStatus`.** The column is never written beyond `UNVERIFIED`. Is employer verification a separate concept from KYC, or should it be removed?
10. **Attendance GPS.** `AttendanceRecord.sourceLat/Lng` exist; is location capture intended/required at check-in?
11. **Wedding/multi-day event scope.** `JobStaffAssignment` and welfare suggest event work; is "event crew" a primary segment vs daily labour?
12. **iOS.** Is iOS in scope for the first release, or Android-only initially?

## B. Conflicting evidence (unresolved)

| Item | Conflict | Where |
|---|---|---|
| KYC gate for apply | Code gates apply; design prose says apply is free | `applications.service.ts:169-175` vs `kyc.domain.ts:125` comment ("browse/apply free") |
| Match weights | Code uses 7 signals (25/25/15/15/10/5/5); seed `MATCH_WEIGHTS` uses 5 (30/25/20/15/10) | `matching.domain.ts:12-20` vs migration seed `platform_config` |
| Progress reporting | `Documentation/audit.md` / `client-progress.md` claim "95%, all modules built" | Audit found simulated SMS/push, record-only payments, and the gaps in Report 8 — plausible as "built breadth," but not production-verified |
| `SELFIE` docType | Accepted as a document type | Only human review; no face/liveness processing |
| CI | README references `.github/workflows/ci.yml` | No workflow files present in the working tree |

## C. Most important findings (one-screen)

1. **The product is genuinely deep, not a prototype** — state machines, KYC encryption, race-safe hiring, explainable matching, audit + idempotency are all real and tested (257 unit + 124 e2e green).
2. **The launch blockers are integrations, not features** — OTP SMS, push, KYC storage hardening, production deploy.
3. **Several "working-looking" surfaces are simulated**: SMS and push notification delivery; money movement is record-only.
4. **Real competitive gaps**: no employer worker search/directory, no radius discovery, no chat, no SOS, no commission engine, no gateway, no invoices.
5. **Structural risks at scale**: in-process rate limits and sweeps; KYC media unencrypted at rest; complaint timeout sweep unscheduled.

## D. Exact file/evidence list to share with another AI for the competitor comparison

**Backend (read in this order)**
1. `Backend/prisma/schema.prisma` — authoritative data model (42 models).
2. `Backend/src/app.module.ts`, `Backend/src/bootstrap.ts`, `Backend/src/config/configuration.ts` — architecture + config.
3. All controllers for the API surface: `Backend/src/{auth,profiles,kyc,jobs,applications,attendance,payments,ratings,matching,complaints,notifications,admin,staff,welfare,meta}/**/*controller.ts`.
4. All domain rule files: `Backend/src/{jobs,applications,attendance,payments,matching,kyc,ratings,complaints,staff}/**/*.domain.ts`.
5. Key services: `auth/auth.service.ts`, `auth/token.service.ts`, `kyc/kyc.service.ts`, `kyc/rate-limit.ts`, `matching/matching.service.ts`, `payments/payments.service.ts`, `notifications/dispatcher.service.ts`, `notifications/channels.ts`, `admin/admin.service.ts`, `profiles/profiles.service.ts`.
6. `Backend/src/common/{guards,idempotency,all-exceptions.filter,request-id.interceptor,crypto,zod}.ts`.

**Contracts**
7. `packages/contracts/src/{jobs,auth,kyc,payments,matching,notifications,errors,events,admin}.ts`.

**Mobile**
8. `Mobile App/src/app/**` (route inventory), `Mobile App/src/api/*.ts` (endpoint map).
9. `Mobile App/src/i18n/strings.ts` (product vocabulary/copy), `Mobile App/src/config/env.ts`, `Mobile App/src/store/session.ts`, `Mobile App/src/api/client.ts`.

**Admin**
10. `Admin/src/App.tsx`, `Admin/src/pages.tsx`, `Admin/src/api.ts`.

**Database design docs** (design intent vs code — useful for comparison narrative)
11. `Database/ERD.md`, `Database/STATE_MACHINES.md`, `Database/SEED_DATA.md`.

**Test evidence**
12. `Backend/src/**/__tests__/*.spec.ts`, `Backend/test/*.e2e-spec.ts`, `Mobile App/src/**/__tests__/*`.

**Docs (secondary — do not treat as source of truth)**
13. `Documentation/architecture.md`, `Documentation/openapi.yaml`, `Documentation/audit.md`, `Documentation/client-progress.md`, `Documentation/deployment-readiness.md`, `Documentation/MSG91_OTP_INTEGRATION.md`.

**This audit**
14. Everything in `audit-output/` (this folder).

## E. Method note

This audit inspected source, schema, routes, tests and configuration directly. It did not modify application code (only added `audit-output/`). Where it could not verify runtime behaviour (live OTP, push delivery, production deploy), it says so explicitly rather than inferring success.

---

