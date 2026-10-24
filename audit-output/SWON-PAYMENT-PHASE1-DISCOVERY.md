# SWON — Payment System: Technical Discovery & Codebase Audit (Phase 1 Planning Input)

**Repository:** `WorkBridge/` · **Product:** SWON · **Audit date:** 2026-10-19
**Mode:** READ-ONLY. No files, schema, migrations, dependencies, environment variables, or data were modified; no live services were contacted. The only artefact is this report.
**Purpose:** establish exactly what exists today so a Phase-1 payment implementation can reuse it rather than duplicate it.

**Evidence labels used:** **CONFIRMED** (read directly in source) · **INFERRED** (follows from confirmed code but not executed) · **UNKNOWN** (cannot be established from the repository).

**Status labels:** IMPLEMENTED AND VERIFIED IN CODE · PARTIALLY IMPLEMENTED · CONFIGURED BUT NOT VERIFIED · MOCKED OR SIMULATED · NOT IMPLEMENTED · UNVERIFIED.

---

## A. Project Architecture

### A.1 Repository structure (CONFIRMED)

```
WorkBridge/
├─ Mobile App/       Expo Router React Native app (worker + employer, role-gated)
├─ Backend/          NestJS API + Prisma schema + tests
├─ Admin/            Vite + React admin console
├─ Database/         ERD / state-machine / seed design docs
├─ Documentation/    architecture.md, openapi.yaml, UI + audit docs
├─ packages/contracts/  shared Zod schemas, error catalog, notification event catalog
├─ scripts/          check-msg91-env.mjs
├─ audit-output/     prior audits (including the payment audit)
└─ README.md
```

### A.2 Stack (CONFIRMED from manifests)

| Layer | Technology | Evidence |
|---|---|---|
| Backend | NestJS, TypeScript ESM, `jose` (JWT), Prisma client, Zod, oxlint, Vitest | `Backend/package.json`, `Backend/src/main.ts` |
| Database | MySQL 8 (single datasource) | `Backend/prisma/schema.prisma:15-17` |
| ORM / migrations | Prisma (`prisma-client` generator → `Backend/src/generated/prisma`), SQL migrations directory | `schema.prisma:10-13`; `Backend/prisma/migrations/` (11 migrations) |
| Mobile | React Native 0.86.3, Expo ~57.0.27, expo-router, Zustand, TanStack Query, expo-secure-store, react-native-maps, `@msg91comm/sendotp-react-native` | `Mobile App/package.json` |
| Admin | Vite 7 + React 19 + TypeScript; tokens in `localStorage` | `Admin/package.json`, `Admin/src/api.ts` |
| Shared contracts | Zod schemas imported by backend + admin + mobile | `packages/contracts/src/*.ts` |
| Tests | Vitest for backend (unit + e2e); Jest for mobile | `Backend/vitest.config.ts`, `Backend/vitest.config.e2e.ts`, `Mobile App/package.json` |

### A.3 Backend modules (CONFIRMED — `Backend/src/app.module.ts`)

`PrismaModule, HealthModule, AuthModule, ProfilesModule, NotificationsModule, KycModule, JobsModule, ApplicationsModule, AttendanceModule, PaymentsModule, RatingsModule, MatchingModule, ComplaintsModule, AdminModule, StaffModule, WelfareModule` + `ConfigController`, `CatalogController`.

Request pipeline (`Backend/src/bootstrap.ts`): global prefix `api/v1`, CORS from `CORS_ORIGINS`, `RequestIdInterceptor`, `AllExceptionsFilter`. Global guards: `JwtAuthGuard` then `RolesGuard` (`Backend/src/auth/auth.module.ts:61-62`), with `@Public()` opt-out and `@Roles(...)` restrictions (`Backend/src/common/guards.ts`).

### A.4 API surface relevant to money (CONFIRMED)

19 controllers, ~90 routes total. Payment-relevant modules: `payments`, `attendance`, `applications`, `jobs`, `admin`, `complaints`, `staff`. Full inventory in §E.

### A.5 Mobile architecture relevant to money (CONFIRMED)

- Routes: `Mobile App/src/app/**` (37 files). Role groups `(auth)`, `worker/`, `employer/`.
- API layer: `Mobile App/src/api/{client,auth,jobs,applications,attendance,matching,kyc,complaints,ratings,staff}.ts`; `attendance.ts` contains the payments client (`paymentsApi`).
- Server state: TanStack Query (retry 1, staleTime 30s) in `app/_layout.tsx`; session in `store/session.ts` (SecureStore on device).
- Design system: `constants/theme.ts`, `components/{screen,ui,feedback,marketplace,motion,TabBar}.tsx`; money rendered via `MoneyDisplay` (`components/marketplace.tsx`).
- i18n: `i18n/strings.ts` (en) + `i18n/ta.ts` (Tamil).

### A.6 Admin architecture (CONFIRMED)

`Admin/src/App.tsx` (single-page shell, 8 nav pages), `Admin/src/pages.tsx` (page implementations), `Admin/src/api.ts` (fetch wrapper + silent refresh), `Admin/src/{ui,theme,components/*}`. Login = phone OTP → `/auth/otp/request` + `/auth/otp/verify`; role must be `admin` (`App.tsx:80`) and is re-checked against `/me` on load (`App.tsx:492-495`).

---

## B. Existing Payment and Earnings Flow (what happens today)

**There is no gateway and no money movement.** The verified flow is bookkeeping only.

### B.1 Numbered flow (CONFIRMED)

1. **Employer posts a job** — `POST /jobs` then `POST /jobs/:publicId/publish`. Publish requires employer KYC `VERIFIED` (`jobs.domain.ts:44`). **No payment is required or recorded.**
2. **Worker applies** — `POST /applications` (worker KYC `VERIFIED` required; row-locked seat check; conflict guard) — `applications.service.ts:154-283`.
3. **Quick Match (optional)** — `POST /quick-match` launches timed offers; `POST /quick-match/:id/respond` accept creates the application — `matching.service.ts:333, 680`.
4. **Employer hires** — `POST /applications/:publicId/decision` action `hire`. Inside one transaction: application→HIRED, `CrewMember` ACTIVE, one `AttendanceRecord` per work day, **one `Earning` shell with `amountPaise = 0n`** (`applications.service.ts:690-697`), job seat counts updated.
5. **Attendance** — worker `GET /attendance/today` → `POST /attendance/check` (signed rotating token, window + replay guards); employer may mark manually; employer `POST /attendance/approve` sets `APPROVED`.
6. **Job completion** — employer `POST /jobs/:publicId/complete` requires every attendance record resolved; sets job `COMPLETED` and calls `PaymentsService.finalizeJobEarnings(jobId)` (`jobs.service.ts:597-603`).
7. **Earnings computed** — `finalizeJobEarnings` (`payments.service.ts:374-410`) computes `amountPaise` via `computeEarningAmount` (`payments.domain.ts:39-55`) and sets `ELIGIBLE` (or `CANCELLED` when zero approved work).
8. **Employer approves** — `POST /earnings/approve` (Idempotency-Key) → `APPROVED`, `approvedAt`, amount locked, `PAYMENT_APPROVED` notification (`payments.service.ts:185-232`).
9. **Employer records an offline payout** — `POST /earnings/mark-paid` (Idempotency-Key) → exact reconciliation gate → creates `PaymentTransaction(status='PAID')`, `PaymentEarning[]`, sets earnings `PAID`/`paidAt`, increments `jobsDoneCount`, audit + `PAYMENT_RECORDED` notification (`payments.service.ts:243-367`).
10. **Worker sees the record** — `GET /earnings` shows `PAID`. **No money is transferred by SWON.**

### B.2 Sequence diagram (current implementation)

```
EMPLOYER                 BACKEND (NestJS)                    DB                      WORKER
   |                          |                                |                        |
   |-- POST /jobs ----------->| create DRAFT                   | Job ------------------> |
   |-- POST /jobs/:id/publish| KYC gate                       | Job.status=OPEN         |
   |                          |                                |                        |
   |                          |<---- POST /applications -------|------------------------|
   |                          |     (KYC gate, FOR UPDATE)     | Application/crew       |
   |-- POST /applications/:id/decision (hire) ----------------->| Earning shell (0n)    |
   |                          |     one AttendanceRecord/day   |                        |
   |<---- attendance check-in/out (signed token) ---------------|------------------------|
   |-- POST /attendance/approve ------------------------------->| Attendance=APPROVED    |
   |-- POST /jobs/:id/complete -------------------------------->| finalizeJobEarnings    |
   |                          | computeEarningAmount()          | Earning=ELIGIBLE       |
   |-- POST /earnings/approve (Idem-Key) ---------------------->| Earning=APPROVED (lock)|
   |                          |                                |                        |
   |  === money moves OUTSIDE SWON (bank / UPI / cash) ===      |                        |
   |                          |                                |                        |
   |-- POST /earnings/mark-paid (Idem-Key, reference, total) -->| reconciles() gate      |
   |                          | PaymentTransaction(PAID)       | Earning=PAID            |
   |                          | audit PAYMENT_RECORDED         | notify worker --------->|
   |                          |                                |                        |
   |  GATEWAY CHARGE .......... NOT IMPLEMENTED                 |                        |
   |  COMMISSION .............. NOT IMPLEMENTED                 |                        |
   |  WORKER PAYOUT API ....... NOT IMPLEMENTED                 |                        |
   |  WEBHOOKS ................ NOT IMPLEMENTED                 |                        |
```

### B.3 Source of truth (direct answers)

| Question | Answer | Evidence |
|---|---|---|
| 1. Amount an employer owes | **No such entity exists.** The closest is the sum of `Earning.amountPaise + adjustmentPaise` per (job, worker). No employer invoice/order/balance. | `payments.service.ts:279`; no order/invoice model |
| 2. Amount a worker earns | `Earning.amountPaise`, computed server-side from job terms × approved attendance | `payments.domain.ts:39-55`; `payments.service.ts:374-410` |
| 3. Amount approved for payment | `Earning.amountPaise` **locked when status becomes `APPROVED`** (`approvedAt` set); payable = amount + `adjustmentPaise` | `payments.service.ts:208-211, 279` |
| 4. Has an employer payment been gateway-confirmed? | **No.** There is no gateway. A payout is "confirmed" only by the employer's manual record + internal total reconciliation. | `payments.service.ts:243-367`; no provider call |
| 5. Has a worker actually received money? | **No.** The DB only marks the earning `PAID`. No transfer exists. | no payout API; no beneficiary data |
| 6. Duplicate/concurrency prevention | Idempotency-Key (key+route hash, stored response) + `PAID` status wall + unique `(job, worker)` earning. **Concurrency gap:** the in-transaction re-read is not row-locked. | `common/idempotency.ts`; `payments.domain.ts:17-33`; `payments.service.ts:288-297` (non-locking) vs `applications.service.ts:181-200` (`FOR UPDATE`) |

---

## C. Database Inventory

### C.1 Schema organisation (CONFIRMED)

Single `schema.prisma` (42 models), MySQL, no multi-schema. Conventions: BIGINT autoincrement PK + cuid `public_id`; money in **paise (BigInt)**; UTC; status as `String` with documented CHECKs; snake_case `@map`; FKs default RESTRICT. 11 SQL migrations (`Backend/prisma/migrations/`), the first creating all tables and one seeding reference data.

### C.2 Money-relevant models

| Model | Purpose | Key fields | Keys / constraints / indexes | Relations |
|---|---|---|---|---|
| `Account` (23) | identity | `id`, `publicId`, `phone @unique`, `role`, `status` | `@@index([role,status])` | → WorkerProfile, EmployerProfile, Session, Kyc…, payments recorded |
| `EmployerProfile` (94) | employer org | `orgName`, `orgType`, `panRef`, `gstin`, `verificationStatus`, `avgRatingMilli` | `accountId @unique`; `@@index([city,areaId])` | → Account, Area, Job |
| `WorkerProfile` (59) | worker identity/profile | `fullName`, `areaId`, `openToWork`, `avgRatingMilli`, `jobsDoneCount`, `attendanceRateMilli` | `accountId @unique` | → Account, Area, Application, CrewMember, AttendanceRecord, Earning |
| `Job` (343) | job terms | `payType`, `payAmountPaise`, `currency`, `headcountRequired`, `hiredCount`, `status`, dates/times, `hiddenAt` | `@@index([status,categoryId,city,areaId,startsOn])`, `@@index([employerProfileId,status])`, `@@index([status,endsOn])` | → EmployerProfile, Area, Category, WorkDays, Applications, Crew, Attendance, Earnings |
| `JobWorkDay` (399) | per-day shift window | `workDate`, `startTime`, `endTime`, `headcount` | `@@unique([jobId,workDate])` | → Job, AttendanceRecord |
| `Application` (443) | application + decision | `status`, `source`, `quickMatchOfferId @unique`, `decisionNote` | `@@unique([jobId,workerProfileId])`, `@@index([jobId,status])`, `@@index([workerProfileId,status])` | → Job, WorkerProfile, QuickMatchOffer, CrewMember |
| `QuickMatchOffer` (468) | timed offer | `status`, `waveNo`, `respondBy`, `respondedAt` | `@@unique([jobId,workerProfileId])`, `@@index([workerProfileId,status,respondBy])` | → Job, WorkerProfile, Application |
| `CrewMember` (497) | hired seat | `status`, `hiredAt`, `releasedAt`, `releasedReason` | `applicationId @unique`, `@@unique([jobId,workerProfileId])`, `@@index([jobId,status])` | → Job, Application, WorkerProfile, AttendanceRecord |
| `JobStaffAssignment` (523) | per-event manager | `role`, `status`, `incentivePct Decimal(5,2)` | `@@unique([jobId,workerProfileId,role])` | → Job, WorkerProfile |
| `AttendanceRecord` (545) | work evidence | `status`, `checkInAt/OutAt`, `durationMinutes`, `checkSource`, `checkTokenId`, `sourceLat/Lng` | `@@unique([jobId,workerProfileId,workDayId])`, `@@index([jobId,status])`, `@@index([workDayId,status])` | → Job, JobWorkDay, WorkerProfile, CrewMember |
| **`Earning`** (576) | **payable per (job, worker)** | `status`, `amountPaise BigInt`, `currency`, `adjustmentPaise`, `adjustmentReason`, `holdComplaintId`, `approvedAt`, `paidAt` | `@@unique([jobId,workerProfileId])`, `@@index([jobId,status])`, `@@index([workerProfileId,status])` | → Job, WorkerProfile, Complaint, PaymentEarning |
| **`PaymentTransaction`** (603) | **recorded offline payout** | `status` (PROCESSING/PAID/FAILED), `amountPaise`, `currency`, `reference VARCHAR(64)`, `evidenceStorageKey`, `recordedByAccountId`, `paidAt` | `publicId @unique`, `@@index([status,createdAt])`; **no unique on `reference`** | → Account (recorder), PaymentEarning |
| **`PaymentEarning`** (622) | transaction↔earning split | `earningId`, `paymentTransactionId`, `amountPaise` | `@@id([earningId,paymentTransactionId])` | → Earning, PaymentTransaction |
| `Complaint` (677) | dispute/support case | `type` (incl. PAYMENT), `status`, `linkType/linkPublicId`, `narrative`, `resolutionNote` | `@@index([status,severity])`, `@@index([submitterAccountId,createdAt])` | → Account, ComplaintEvent, Earning (held), Sanction |
| `ComplaintEvent` (705) | case timeline/evidence | `kind`, `body`, `evidenceStorageKey` | `@@index([complaintId,createdAt])` | → Complaint, Account |
| `Sanction` (826) | enforcement | `type` (WARN/SUSPEND/BAN/PAYMENT_HOLD), `reason`, `startsAt/endsAt/liftedAt` | `@@index([accountId,liftedAt])` | → Account, Complaint |
| `AuditLog` (805) | append-only trail (convention) | `action`, `entityType/PublicId`, `beforeJson/afterJson`, `requestId`, `ipHash` | `@@index([entityType,entityPublicId])`, `@@index([actorAccountId,at])`, `@@index([at])` | → Account |
| `PlatformConfig` (846) | key/value config | `key @id`, `valueJson`, `scope`, `version`, `updatedByAccountId` | PK `key` | → Account |
| `IdempotencyKey` (856) | duplicate-command guard | `key @id` (`"<key>:<route>"`), `requestHash`, `responseJson`, `status`, `expiresAt` | PK; `@@index([expiresAt])` | → Account |

### C.3 Reusable structures

- **`Earning`** is the right anchor for "worker payable": one row per (job, worker), amount lock, adjustment, hold, paid timestamps.
- **`PaymentTransaction` + `PaymentEarning`** already model a batch settlement with exact reconciliation — extendable to represent a *gateway-backed* settlement instead of only a manual record.
- **`PlatformConfig`** is a working, audited, versioned key/value store — the natural home for commission policy.
- **`AuditLog`** already records config changes with before/after JSON and actor.
- **`IdempotencyKey`** is generic and reusable for all new money commands.
- **`Complaint`/`ComplaintEvent`** already cover disputes and evidence; no separate dispute table is needed for Phase 1.
- **`KycSubmission`/`KycDocument`** demonstrate the encrypted-field + signed-upload pattern reusable for bank/UPI data.

### C.4 Gaps (no existing equivalent found)

| Missing concept | Why it matters | Existing closest thing |
|---|---|---|
| Employer charge / payment order | Phase 1 needs a gateway order per job (or per hire) | none — `Job` + `Earning` only |
| Gateway identifiers | payment/order/transfer/refund IDs | `PaymentTransaction.reference` (free text) |
| Provider status + webhook events | confirmed/failed/refunded states | none |
| Commission rate / allocation snapshot | split ₹1,000 → ₹50 / ₹950 | `Earning.adjustmentPaise` is a worker bonus, not a platform cut |
| Worker payout / transfer record | payout initiation + status | `PaymentTransaction` is an employer record, not a payout |
| Worker payment account (bank/UPI) | recipient for payout | none |
| Refund / reversal record | money-back flows | `Complaint` (non-financial) |
| Double-entry ledger | debit/credit auditability | none (records only) |
| DB-enforced append-only | audit immutability | none (no GRANT/REVOKE in migrations) |

---

## D. Commission Configuration Audit

### D.1 Is a commission calculated today?

**No.** Verified: no commission/fee code; explicit design statement "no platform fees" (`payments.service.ts:16`; `packages/contracts/src/payments.ts:12-14`). No commission key in the seeded `platform_config` (`migrations/20260925081400_seed_reference/migration.sql:231-243`).

### D.2 The only earning adjustment that exists

`Earning.adjustmentPaise` is written by exactly one path: the **event attendance-manager incentive** (`staff.service.ts:405-440` `applyIncentive`), using `computeIncentivePaise(basePaise, pct) = Math.round(basePaise × pct / 100)` (`staff.domain.ts:72-77`). Default pct comes from `platform_config` key `ATTENDANCE_MANAGER_INCENTIVE_PCT` (`staff.service.ts:35,97-103`) — **this key is not in the seed**, so it is effectively 0 until an admin creates it. This is a **worker bonus**, not a SWON cut, and it is the only precedent for percentage-based money math.

### D.3 Admin settings architecture (CONFIRMED)

| Concern | Implementation | Evidence |
|---|---|---|
| Storage | `PlatformConfig` rows: `key` (PK), `valueJson` (JSON), `scope`, `version`, `updatedByAccountId` | `schema.prisma:846-854` |
| Read API | `GET /admin/config` → `{ flags[], matchWeights }` | `admin.service.ts:430-443` |
| Write API | `PUT /admin/config/:key` body `{ value }` | `admin.controller.ts`; `admin.service.ts:444-486` |
| Key validation | UPPER_SNAKE_CASE, 2–60 chars; `value` must not be `undefined` | `admin.service.ts:445-448` |
| Value validation | **Only** `MATCH_WEIGHTS` (numeric, sums to 100 ±1). **No per-key schema for any other key.** | `admin.service.ts:449-453` |
| Versioning | `version: { increment: 1 }` on update | `admin.service.ts:463-470` |
| Audit | `PLATFORM_CONFIG_UPDATED` with `beforeJson {value,version}` / `afterJson {value,version}` + actor + role | `admin.service.ts:472-484` |
| UI | `ConfigPage` (`Admin/src/pages.tsx:956+`): read-only match-weights card + one JSON textarea + Save per flag; new-key form; **no typed/validated form, no confirmation dialog** | `Admin/src/pages.tsx:956-1070` |
| Authorization | `@Roles('admin')` on all `/admin/config` routes; admin role granted only via `ADMIN_PHONES` at OTP login | `admin.controller.ts`; `auth.service.ts:85-116` |

### D.4 Historical behaviour

- **Changing config does not recalculate anything.** No code reads a commission key, and `Earning.amountPaise` is locked at `APPROVED`.
- Existing amounts are stable because they are stored, not derived on read (`payments.service.ts:279`; `PaymentEarning.amountPaise` snapshot).
- **No effective-date mechanism exists** — only the current value plus the audit log of changes.

### D.5 What is required for an admin-controlled commission (analysis, not implementation)

| Requirement | Existing support | Gap |
|---|---|---|
| Default 5% | `PlatformConfig` + admin UI | no key, no typed validation |
| Change to 10/15% without deploy | Yes — `PlatformConfig` is runtime-read | no runtime reader for a commission key |
| Server-side validation | Generic key/value write only | no numeric/range/JSON-shape validation for a policy key |
| Permission checks | `@Roles('admin')` | none needed |
| Effective-time policy | — | **missing** (no `effectiveFrom`, no history table) |
| Historical integrity | Amounts locked at APPROVED; payment snapshots | **missing** commission snapshot + guarantee that rate changes never touch existing records |
| Audit of rate changes | `PLATFORM_CONFIG_UPDATED` with before/after | sufficient, but append-only is **not DB-enforced** |
| Rounding rules | `Math.round` precedent in incentive; BigInt elsewhere | **policy decision required** (round half-up? floor? per worker vs per job) |

### D.6 Configuration scope options and their implications

| Scope | Implication | Evidence/constraint |
|---|---|---|
| **Global** (`platform_config`) | Simplest; one rate for all; effective-date needed to avoid retroactive changes | Existing config infra is global (`scope` defaults `GLOBAL`) |
| **Per job** | Requires a field on `Job` or a policy snapshot created at publish; must be frozen before workers are hired | No field exists |
| **Per employer** | Requires a field on `EmployerProfile` or a pricing table | No field exists |
| **Per worker/category** | Most complex; needs a rule-resolution service | None exists |
| **Per event type** | Would extend `JobCategory` | `JobCategory` has only `suggestedPayMinPaise` guidance, no fee field |

**Recommendation for planning (not a decision):** start global with an effective-date, and snapshot the resolved rate+basis onto the earning/allocation at the moment the amount is locked. That keeps the admin simple and guarantees history.

### D.7 How to prevent a rate change from altering agreed amounts

Evidence-backed options:
1. **Snapshot at lock time** — when an earning becomes `ELIGIBLE`/`APPROVED`, persist the applied rate, basis, commission amount and commission version. Nothing downstream recomputes.
2. **Never recompute `PAID`** — already the code rule (`assertEarningAction`), keep it for commission too.
3. **Effective-date resolution** — resolve the rate by the transaction's effective timestamp, not by "current config".
4. **Immutable allocation rows** — if a separate allocation/ledger row is added, it must be append-only.

---

## E. Backend API Inventory (money-relevant)

All routes are under `/api/v1`. Authentication is global JWT; `@Roles` shown.

| Method | Path | Role | Request | Response | Source |
|---|---|---|---|---|---|
| POST | `/jobs` | employer | job create (title, category, dates, payType/payAmountPaise, headcount, skills, welfare, work days) | `{data: JobCard}` | `jobs.controller.ts`; `jobs.service.ts:365` |
| PATCH | `/jobs/:publicId` | employer | partial job | `{data: JobCard}` | `jobs.service.ts:410` |
| POST | `/jobs/:publicId/publish` | employer | — | `{data:{publicId,status}}` | `jobs.service.ts:520` (KYC gate) |
| POST | `/jobs/:publicId/cancel` | employer | `{reason, crewHandlingConfirmed}` | job | `jobs.service.ts:544` |
| POST | `/jobs/:publicId/complete` | employer | — | `{data:{publicId,status,earnings:{eligible,cancelled}}}` | `jobs.service.ts:597-637` |
| DELETE | `/jobs/:publicId` | employer | — | `{data:{publicId,deleted}}` | `jobs.service.ts:645` |
| GET | `/jobs` | any auth | filters/sort/cursor | `{data[], meta}` | `jobs.service.ts:662` |
| GET | `/jobs/:publicId` | any auth | — | `{data: JobCard}` | `jobs.service.ts:725` |
| POST | `/applications` | worker | `{jobId, offerId?, coverNote?}` + Idem-Key | `{data:{publicId,status,jobId}}` | `applications.service.ts:154` |
| GET | `/applications` | worker | status/cursor | `{data[], meta}` | `applications.service.ts:284` |
| POST | `/applications/:publicId/withdraw` | worker | `{reason?}` | `{data}` | `applications.service.ts:360` |
| GET | `/jobs/:publicId/queue` | employer | sort/cursor | `{data[], meta}` | `applications.service.ts:441` |
| POST | `/applications/:publicId/decision` | employer | `{action, note?}` + Idem-Key | `{data}` | `applications.service.ts:556` |
| POST | `/applications/bulk-decision` | employer | `{decisions[]}` | per-row results | `applications.service.ts:792` |
| GET | `/jobs/:publicId/crew` | employer | — | roster | `applications.service.ts:869` |
| POST | `/jobs/:publicId/attendance/token` | employer | `{date?}` | signed token payload + TTL | `attendance.service.ts:209` |
| GET | `/attendance/today` | worker | — | token + record + job | `attendance.service.ts:221` |
| POST | `/attendance/check` | worker/employer | `{payload, action, workerPublicId?}` | record | `attendance.service.ts:249` |
| GET | `/jobs/:publicId/roster` | employer | `{date?}` | roster | `attendance.service.ts:360` |
| POST | `/attendance/approve` | employer | `{recordIds[]}` | `{approved}` | `attendance.service.ts:397` |
| POST | `/attendance/:recordId/correct` | employer/admin | `{reason, status?, times?}` | record | `attendance.service.ts:435` |
| **GET** | **`/earnings`** | **worker** | `status` (csv), cursor, limit≤50 | `{data: EarningDto[], meta}` | `payments.controller.ts:19`; `payments.service.ts:131` |
| **GET** | **`/jobs/:publicId/earnings`** | **employer** | status/cursor | `{data: EarningDto[], meta}` | `payments.controller.ts:29`; `payments.service.ts:154` |
| **POST** | **`/earnings/approve`** | **employer** | `{earningIds[]}` + **Idempotency-Key** | `{data:{approved}}` | `payments.controller.ts:39`; `payments.service.ts:185` |
| **POST** | **`/earnings/mark-paid`** | **employer** | `{earningIds[], reference, totalPaise, currency, paidAt?, evidenceUploadTicket?, note?}` + **Idempotency-Key** | `{data: PaymentTransactionDto}` | `payments.controller.ts:45`; `payments.service.ts:243` |
| GET | `/jobs/:publicId/event-attendance` | worker (manager) | `date` | records | `staff.controller.ts` |
| POST | `/jobs/:publicId/event-attendance/mark` | worker (manager) | mark | record | `staff.service.ts:204` |
| GET | `/jobs/:publicId/event-staff` | employer | — | staff | `staff.service.ts:304` |
| POST | `/jobs/:publicId/event-staff` | employer | `{workerPublicId, incentivePct?}` | assignment | `staff.service.ts:325` |
| DELETE | `/jobs/:publicId/event-staff/:workerPublicId` | employer | — | `{revoked}` | `staff.service.ts:376` |
| POST | `/jobs/:publicId/event-staff/incentive/apply` | employer | — | `{earningPublicId, pct, incentivePaise, totalPaise}` | `staff.service.ts:405` |
| POST | `/complaints` | worker/employer | `{type, severity?, linkType?, linkPublicId?, narrative, evidenceUploadTickets?}` | complaint | `complaints.service.ts:170` |
| POST | `/admin/complaints/:publicId/decision` | admin | `{status, note?, sanction?}` | complaint | `complaints.service.ts:345` |
| GET | `/admin/payments/overview` | admin | — | `{awaitingPayment, onHold, recentTransactions}` | `admin.service.ts:333` |
| POST | `/admin/payments/earnings/:publicId/release-hold` | admin | `{reason}` | `{publicId,status}` | `admin.service.ts:384` |
| GET | `/admin/config` | admin | — | `{flags, matchWeights}` | `admin.service.ts:430` |
| PUT | `/admin/config/:key` | admin | `{value: JSON}` | config row | `admin.service.ts:444` |
| GET | `/admin/audit` | admin | filters/cursor | audit rows | `admin.service.ts:74` |

### E.1 Status models and transitions (CONFIRMED)

**Earning** (`payments.domain.ts:17-33`): `PENDING → ELIGIBLE → APPROVED → PAID`; `ON_HOLD ↔ APPROVED`; `PENDING → CANCELLED`; `PROCESSING` allowed as a pay source but never written. `FAILED` never written.

**PaymentTransaction**: enum `PROCESSING|PAID|FAILED`; **only `PAID` is ever written** (`payments.service.ts:298`); no update path.

**Attendance** (`attendance.domain.ts`): `NOT_STARTED → CHECKED_IN → CHECKED_OUT → APPROVED`; `NOT_STARTED → NO_SHOW`.

**Job** (`jobs.domain.ts`): `DRAFT → OPEN → HIRING → FILLED → IN_PROGRESS → COMPLETED → CLOSED`, plus `CANCELLED`, `EXPIRED`, `DELETED`.

### E.2 Transactions, idempotency, webhooks, provider refs

| Concern | Current state | Evidence |
|---|---|---|
| DB transactions | `markPaid` in `$transaction`; hire in `$transaction`; approve uses `updateMany` (no explicit tx) | `payments.service.ts:288-330`; `applications.service.ts` |
| Idempotency | Key+route, request hash, stored response, in-progress guard | `common/idempotency.ts`; `payments.controller.ts:41,47` |
| Webhooks | **None** | no webhook route anywhere |
| Provider references | **None** (free-text `reference` only) | `PaymentTransaction.reference` |
| Failed/pending/delayed ops | Not modelled for payments | §B.3 |
| Background jobs | Job expiry (hourly), attendance sweep (interval), Quick Match expiry (60s), notification outbox drain. **No payout/reconciliation job.** | `jobs.service.ts:135-141`; `attendance.service.ts:78-84`; `matching.service.ts:103-112`; `dispatcher.service.ts` |
| Error handling | Global envelope `{error:{code,message,details?,requestId}}` | `common/all-exceptions.filter.ts` |
| Audit logging | Money actions + config changes + KYC/admin actions | `payments.service.ts:212,332`; `admin.service.ts:472` |

### E.3 Retry safety

| Operation | Safe to retry? | Why |
|---|---|---|
| `POST /earnings/approve` | **Yes** with the same Idempotency-Key | replay returns stored response; status wall |
| `POST /earnings/mark-paid` | **Yes** with the same key | replay returns stored response; `PAID` wall |
| Same command, **different** key | **Rejected** by `PAID` wall — but concurrent requests may race (§B.3 row 6) | no row lock |
| `POST /applications` (apply) | Yes with key; duplicates → `DUPLICATE_APPLICATION` | unique `(job, worker)` |
| `POST /applications/:id/decision` | Yes with key; `HIRE_RACE_LOST` on seat race | row lock + unique crew |
| Future gateway charge | **Not yet defined** — requires provider idempotency keys | Phase 1 design |
| Future payout | **Not yet defined** — requires provider idempotency + transfer lookup | Phase 1 design |

### E.4 Smallest backend changes to discuss for Phase 1 (proposal only)

1. Add a provider port (mirroring `SMS_PORT` / `MSG91_VERIFIER`) + mock adapter — no schema change required to start.
2. Add an employer **payment order** concept tied to `Job` (or to the selection) — reuse `PaymentTransaction` if the semantics fit, otherwise add a sibling model.
3. Add **commission snapshot fields** on `Earning` (rate, basis, commission paise, policy version) rather than recomputing.
4. Add **payout** representation (recipient, provider transfer id, status, attempts) — do not overload `PaymentTransaction` if it must stay an employer-side record.
5. Add **webhook event** storage with signature verification + dedupe key.
6. Harden `mark-paid` concurrency (`FOR UPDATE` or a unique guard).

---

## F. Mobile UI Inventory

### F.1 Employer screens

| Screen | File | API | Current behaviour | Phase-1 change |
|---|---|---|---|---|
| Post opportunity | `Mobile App/src/app/employer/post.tsx` | `POST /jobs`, `/jobs/:id/publish`, `/catalog`, `/welfare/catalog` | Create draft, publish. No payment. | Add an explicit "payment required before publishing/hiring" step **if** the owner chooses prepay (policy decision). |
| Opportunities | `Mobile App/src/app/employer/jobs.tsx` | `GET /jobs/mine`, publish/remove/cancel | Lifecycle. | Show payment state per job (new). |
| Applicant queue | `Mobile App/src/app/employer/queue/[publicId].tsx` | `GET /jobs/:id/queue`, decisions/roster | Shortlist/hire. | Possibly gate hire on payment if prepay is chosen. |
| Attendance | `Mobile App/src/app/employer/attendance/[publicId].tsx` | attendance + staff APIs, `completeJob` | QR, marks, approve, complete. | Show commission preview / payable summary after approval. |
| **Earnings / payout** | `Mobile App/src/app/employer/earnings/[publicId].tsx` | `GET /jobs/:id/earnings`, `POST /earnings/approve`, `POST /earnings/mark-paid` | Approve, record reference + total. | Replace/augment manual "Record payout" with gateway pay/confirm (Phase 2) while keeping manual as fallback. |
| **Payments tab** | `Mobile App/src/app/employer/payments.tsx` | `GET /jobs/:id/earnings` (aggregated) | Ready-to-approve hero, rows, timeline. | Add commission split, payment status, refunds/failures. |
| Dashboard | `Mobile App/src/app/employer/index.tsx` | `GET /jobs/mine` + earnings | Today/seat/earnings teaser. | Payment status chip. |

### F.2 Worker screens

| Screen | File | API | Current behaviour | Phase-1 change |
|---|---|---|---|---|
| **Earnings** | `Mobile App/src/app/earnings.tsx` | `GET /earnings` | Filter ALL/WAITING/PAID; rows with status chips, adjustment line. | Show gross → commission → net breakdown; payout status/failure/retry. |
| Work/Attendance | `Mobile App/src/app/attendance.tsx` | `GET /attendance/today`, `POST /attendance/check` | Today's shift, rotating code. | None (feeds earnings). |
| Rate | `Mobile App/src/app/rate.tsx` | ratings | Post-job rating. | None. |
| Profile | `Mobile App/src/app/worker/profile.tsx` | `GET /me`, patch, skills, availability, photo, sessions | Profile mgmt. | **New**: payment account (bank/UPI) onboarding section or a dedicated screen. |

**No worker withdrawal, balance, payout-status, or bank/UPI screen exists today** (verified by search).

### F.3 Conventions to preserve

- TanStack Query keys + invalidation; `api` modules per domain; `Screen`/`TabBar` layout; `MoneyDisplay` for ₹; `StatusChip`/`statusColors`; `Idempotency-Key` generated inside the API module (`Mobile App/src/api/attendance.ts:130-140`); i18n keys (en + ta); skeletons and empty/error states.

### F.4 Screens to add (proposal only)

- Employer: payment checkout/confirmation state, job payment status.
- Worker: payment-account onboarding, payout status detail (already reachable via earnings rows), commission breakdown.
- Shared: provider return/deep-link handling (Phase 2).

Reuse `earnings.tsx` / `employer/payments.tsx` rather than building parallel "wallet" screens.

---

## G. Admin UI Inventory

### G.1 Existing admin application (CONFIRMED)

`Admin/src/App.tsx` — single-page shell with 8 nav ids: `dashboard | kyc | users | jobs | complaints | payments | config | audit` (`App.tsx:25-33`). Page implementations live in `Admin/src/pages.tsx`. API wrapper: `Admin/src/api.ts` (base `/api/v1`, bearer token from `localStorage` under `wb_admin_tokens`, one silent refresh, error type `ApiError`). UI primitives: `Admin/src/ui.tsx` (`Card, Button, EmptyState, ErrorBanner, ErrorState, LoadingState, StatusPill, statusTone`), `Dialog`, `Toast`, `Charts`.

| Page | Component | Endpoints | Current capability |
|---|---|---|---|
| Dashboard | `DashboardPage` | `GET /admin/stats` | Counters incl. `unpaidEarnings`, `heldEarnings`, `pendingKyc`, `openComplaints` |
| KYC queue | `KycQueuePage` (`App.tsx:230`) | `/admin/kyc*` | Pick, view docs (logged), verify/reject |
| Users | `UsersPage` | `/admin/accounts*` | Search/detail/sanctions (WARN/SUSPEND/BAN) |
| Jobs moderation | `JobsPage` | `/admin/jobs*` | Hide/restore with reason |
| Complaints | `ComplaintsPage` | `/admin/complaints*` | Case work, decisions, reinstate |
| **Payments** | `PaymentsPage` (`pages.tsx:769`) | `/admin/payments/overview`, `.../release-hold` | Approved-awaiting-payment, on-hold, recent transactions, hold release |
| **Config** | `ConfigPage` (`pages.tsx:956`) | `GET/PUT /admin/config` | Read-only match weights; JSON textarea per flag; new-key form |
| Audit | `AuditPage` | `GET /admin/audit` | Filterable append-only trail |

### G.2 Where commission configuration should fit

Two workable placements, both reusing existing components:

1. **`ConfigPage`** — add a typed card above the raw JSON flags: current rate, scope, effective-from, last change (from audit), and an inline edit with a **confirmation dialog** (the `Dialog` component already exists and is used for hold release). This is the smallest change and matches the existing "every write bumps version and is audited" contract.
2. A dedicated **Payments settings** sub-section under the Payments page — better separation if more payment config arrives (fee base, rounding, payout schedule), but requires a small nav/card addition.

**Recommendation for planning:** start in `ConfigPage` (reuse), move to a dedicated section only if the policy grows beyond a few fields.

### G.3 Existing vs new for the seven required capabilities

| Capability | Existing | New work |
|---|---|---|
| 1. Configurable commission rate | `PlatformConfig` + `PUT /admin/config/:key` | commission key + numeric validation in `configSet` |
| 2. Confirmation before changing the rate | `Dialog` component exists (used for hold release) | confirmation UI bound to the typed card |
| 3. Display active rate + effective policy | config list shows key/version/scope | resolve/display effective policy (effectiveFrom, rounding, basis) |
| 4. Historical commission / allocation breakdown | `PaymentsPage` shows earnings and txns | per-earning commission columns/rows (new fields) |
| 5. Payment & payout status monitoring | `recentTransactions` list | order + payout states, provider refs, filters |
| 6. Failed payout & refund visibility | none | new sections/filters (depend on Phase-2 provider) |
| 7. Auditable config changes | `PLATFORM_CONFIG_UPDATED` before/after | surface in UI (already queryable via `/admin/audit`) |

### G.4 Minimum admin changes (proposal only)

- Extend `ConfigPage` with a typed **Commission policy** card (rate %, basis, effectiveFrom, rounding) + confirm dialog.
- Extend `PaymentsPage` with columns/sections for **employer payment orders**, **worker payouts**, **failures**, **refunds**, and provider references.
- No new auth/permission model needed — `@Roles('admin')` + `ADMIN_PHONES` already govern everything.

---

## H. Security and Encryption Audit

### H.1 Verified protections

| Control | Status | Evidence |
|---|---|---|
| Authentication | JWT HS256 access (~15 min) + rotating opaque refresh (~30 d), family theft detection | `auth/token.service.ts` |
| Authorization | Global `JwtAuthGuard` + `RolesGuard`; money writes employer-only; admin routes admin-only | `common/guards.ts`; `payments.controller.ts:40,46` |
| Input validation | Zod schemas via `ZodBody`/`ZodQuery`; money bounded by `moneyPaiseSchema` (int, ≥0, cap) | `common/zod.ts`; `packages/contracts/src/common.ts:75-81` |
| Server-side amount control | Amounts computed server-side; exact reconciliation | `payments.domain.ts:39-83` |
| Idempotency | Key + request hash + stored response | `common/idempotency.ts` |
| Encryption utilities | AES-256-GCM + HMAC helpers exist (KYC ID) | `kyc/kyc.domain.ts:31-57` |
| Key management | Env-only, fail-fast minimum lengths (`JWT_ACCESS_SECRET`, `KYC_ID_SECRET` ≥32) | `config/configuration.ts` |
| Sensitive logging | Phone masked; OTP never logged raw; MSG91 logs omit token/authkey | `common/crypto.ts:maskPhone`; `auth/sms.service.ts`; `auth/msg91.service.ts:65-84` |
| Audit | Money/config/KYC/admin actions written with actor + before/after | `audit_log` writers |
| Secret exposure to mobile | No payment secrets exist; mobile bundles only MSG91 widget token + maps key | `Mobile App/package.json`; `.env.example` |

### H.2 Missing or weak controls relevant to payments

| Gap | Evidence | Consequence |
|---|---|---|
| No webhook signature verification | no webhook code | Phase 2 must add HMAC verification + replay protection |
| No provider secrets/rotation | none exist | Phase 2 secret management must be designed |
| Bank/UPI data not collected | no fields | must be added **encrypted**; decide tokenize-vs-store |
| No field-level encryption for future payout data | only KYC ID is encrypted | bank/UPI must follow the `kyc.domain` AES-GCM pattern |
| No key rotation | secrets read once at boot | rotating `KYC_ID_SECRET` would break decryption of old IDs — plan versioned keys |
| `audit_log` not append-only at DB level | no `GRANT`/`REVOKE` in migrations | financial audit trail is convention-only |
| In-process rate limits | `auth.service.ts` map; `kyc/rate-limit.ts` | multi-instance deploy weakens protection |
| No HTTP security headers | no `helmet` | defense-in-depth gap |
| HTTPS/TLS expectation | not configured in repo (no reverse-proxy/Docker/systemd) | **UNKNOWN** — must be confirmed at deploy |
| `PaymentTransaction.reference` is free text | no format validation beyond length | weak reconciliation key |
| Money cap comment mismatch | `moneyPaiseSchema` max `1_000_000_000_00` = 100,000,000,000 paise (₹100 crore); comment says "₹10 crore" | documentation inconsistency; no runtime bug |

### H.3 What should be encrypted vs tokenized (planning guidance)

- **Store encrypted at rest (AES-GCM, like KYC ID):** bank account number, UPI ID, IFSC+account holder name.
- **Store in clear:** display-safe last-4 / masked VPA, provider recipient/account token, provider customer id — these are references, not secrets.
- **Never store:** full card numbers, CVV, or raw provider secret keys.
- **Never send to mobile:** server authkey/provider secret. The app should receive only short-lived checkout session data.

### H.4 Questions requiring provider/legal confirmation

- Who is merchant of record, and which licence/PA/PG obligations apply if SWON holds funds?
- Is the payout model direct employer→worker, provider marketplace split, or SWON-collected settlement?
- What worker KYC/beneficiary verification is required before payout, and who bears failed-transfer liability?
- GST/TDS treatment and filing responsibility.
- Data-retention and audit-immutability requirements (would they force DB grants/triggers?).

---

## I. Testing and Deployment Audit

### I.1 Frameworks and commands (CONFIRMED)

| Target | Command | Config |
|---|---|---|
| Backend unit | `cd Backend && npm test` (`vitest run`) | `Backend/vitest.config.ts`, includes `**/*.spec.ts` |
| Backend e2e | `cd Backend && npm run test:e2e` (`vitest run --config vitest.config.e2e.ts`) | `Backend/vitest.config.e2e.ts`, includes `**/*.e2e-spec.ts`, `fileParallelism: false` |
| Backend build | `npm run build` (`nest build`) | — |
| Backend lint | `npm run lint` (`oxlint --type-aware src/ test/`) | — |
| Mobile types | `cd "Mobile App" && npx tsc --noEmit` | — |
| Mobile tests | `npm test` (Jest) | `jest-expo` |
| Admin build | `cd Admin && npm run build` (`tsc --noEmit && vite build`) | — |

### I.2 Test-data isolation (CONFIRMED — important)

`Backend/vitest.config.e2e.ts` pins e2e to a **separate MySQL database**:

```
DATABASE_URL: 'mysql://root:@127.0.0.1:3307/workbridge_test'
NODE_ENV: 'test'
```

The config comment states: *"test/e2e never touches workbridge_dev"*. Suites run **serially** (`fileParallelism: false`) because they share one MySQL. Directory `Backend/test/` contains 12 e2e files.

**However:** e2e suites contain `DELETE`/cleanup statements against that test database (e.g. `journey.e2e-spec.ts:104`). They are safe **only if** `DATABASE_URL` truly points at `workbridge_test`; the config enforces this for e2e, but running ad-hoc test code without that config could touch the dev DB. **Recommendation:** verify the MySQL instance on port 3307 and keep e2e behind the npm script only.

### I.3 Results observed in this audit (2026-10-19)

| Check | Result |
|---|---|
| Backend unit | **257 passed** (19 files) |
| Backend e2e | **124 passed** (12 files) |
| Mobile Jest | **30 passed** (4 suites) |
| Backend build | ✅ exit 0 |
| Backend lint | ✅ 0 warnings, 0 errors (160 files) |
| Mobile `tsc --noEmit` | ✅ exit 0 |
| Admin build | ✅ exit 0 |
| Android release APK | ✅ built (pre-existing, debug-keystore signed) |

### I.4 Payment-relevant coverage that exists

- `Backend/src/payments/__tests__/payments.domain.spec.ts` — **26 tests** covering transitions, amount formulas (DAY/HOUR/TOTAL/zero/rounding), adjustments, reconciliation.
- `Backend/test/journey.e2e-spec.ts` — full lifecycle including **approve earnings → mark-paid**, and **AMOUNT_MISMATCH**.
- `Backend/src/staff/__tests__/staff.domain.spec.ts` — **incentive percentage** and rounding (`5% of 100000 = 5000`, `99_999 → 5000`).
- `Backend/test/journey.e2e-spec.ts:578-610` — **hire race** (two simultaneous hires for the last seat ⇒ one 200, one 409).

### I.5 Missing coverage (must be added in Phase 1)

- Concurrent `mark-paid` with **different** Idempotency-Keys (the identified gap).
- Commission calculation, rounding, effective-date resolution, and immutability after rate change.
- Payment order creation and status transitions.
- Webhook signature verification, duplicate/out-of-order events.
- Payout initiation, failure, retry, duplicate payout prevention.
- Refund/reversal flows.
- Mobile payment UI flows (none exist).
- Admin commission config UI (none exists).

### I.6 Deployment configuration

**CONFIRMED absent from the repository:** no `Dockerfile`, no `docker-compose.yml`, no systemd unit, no CI workflow (`.github/workflows` has no files). The only deployment-adjacent artefact is `Documentation/openapi.yaml`. Therefore **TLS termination, process supervision, secret injection, and environment separation are UNKNOWN** and must be established operationally. (Production URL `api.swon.in` appears in documentation and mobile env templates, but the deploy configuration is not in the repo.)

---

## J. Gap Analysis

| Requirement | Existing implementation | Reusable code | Missing work | Dependencies | Risk / open question |
|---|---|---|---|---|---|
| Employer pays for a job | None | `Job`, `Earnings`, `PaymentTransaction` | Payment order + gateway call + status | Provider choice, prepay policy | Prepay before work vs pay after approval — **owner decision** |
| Gateway confirmation recorded server-side | None | Idempotency, audit, error envelope | Webhook receiver + signature verify + status update | Provider webhook secret | Signature/replay handling |
| Commission 5% configurable | No commission; `PlatformConfig` + admin UI exist | `PlatformConfig`, `configSet`, `ConfigPage`, `AuditLog` | Policy key + validation + reader + snapshot | Rate/effective-date policy | Global vs per-job; rounding |
| Commission snapshot for history | Amounts locked at APPROVED | `Earning.amountPaise`, `approvedAt` | Rate/basis/commission fields | Schema migration | Changing rate must not alter locked rows |
| Worker allocation (₹950) | No split | `Earning` per worker | Allocation calc from gross minus commission | Commission base definition | Rounding per worker vs per job |
| Worker payout | None | Record-only ledger | Recipient data + payout API + status | Provider Route/payouts | Route availability not guaranteed |
| Bank/UPI onboarding | None | AES-GCM pattern (`kyc.domain`) | Encrypted fields + UI | Encryption key policy | Key rotation |
| Payout failure/retry | None | Idempotency | Payout state machine + retry job | Provider statuses | Duplicate payout prevention |
| Refunds/reversals | None | `Complaint` for disputes | Refund model + provider call | Provider APIs | Policy decision |
| Reconciliation | None | `PaymentTransaction` | Provider settlement ingest + matching | Provider files/APIs | None |
| Webhooks | None | Error envelope, idempotency | Endpoint + signature + dedupe | Public HTTPS endpoint | Security |
| Admin commission UI | Generic JSON editor | `ConfigPage`, `Dialog`, `Toast` | Typed card + confirm + effective display | Config validation | UX for non-technical admins |
| Admin payment monitoring | Approved/held/recent lists | `PaymentsPage` | Orders, payouts, failures, refunds | Provider data | Scope |
| Audit immutability | `AuditLog` rows | `AuditLog` | DB grants/triggers | DBA decision | Currently convention-only |
| Concurrency safety | Idempotency + status wall | `withIdempotency`, `FOR UPDATE` pattern | Row lock / unique guard on mark-paid | — | **Exists as a real risk today** |

---

## K. Recommended Phase 1 Implementation Sequence (proposal only — no files changed)

### Module 1 — Database and payment ledger

**Goal:** represent an employer charge, a commission split, and a worker payout without breaking existing records.

**Likely files:**
- `Backend/prisma/schema.prisma` (extend `Earning` with commission snapshot fields; add payment-order, payout, payment-account, webhook-event models)
- `Backend/prisma/migrations/<new>/migration.sql`
- `packages/contracts/src/payments.ts` (+ new schemas)
- `Backend/src/payments/payments.domain.ts` (state machines)

**Dependencies:** Module 2 policy shape; provider abstraction from Module 3.

**Acceptance criteria:**
- Existing `Earning`/`PaymentTransaction` rows and endpoints remain valid (additive migration only).
- Commission snapshot fields are immutable once the earning leaves `ELIGIBLE`.
- Unique constraints prevent duplicate orders per job and duplicate payouts per earning.
- Every money row has a `publicId`; provider ids stored as nullable strings.

**Regression tests:** all existing 257 unit + 124 e2e must stay green; migration applies cleanly to a copy of the test DB.

### Module 2 — Commission engine + admin-configurable policy

**Goal:** 5% default, changeable to 10/15% without deploy, with effective dates and history.

**Likely files:**
- `Backend/src/common/commission.ts` (new pure functions: resolve rate, compute split, round)
- `Backend/src/admin/admin.service.ts` (`configSet` per-key validation for the policy key)
- `Backend/src/admin/admin.controller.ts` (unchanged routes)
- `Backend/src/payments/payments.service.ts` (apply policy at earning lock, snapshot)
- `Admin/src/pages.tsx` (`ConfigPage` typed commission card + confirm)
- `packages/contracts/src/admin.ts` (policy schema)

**Dependencies:** Module 1 fields; owner decisions on base/rounding/scope.

**Acceptance criteria:**
- Admin sets rate; next eligible earning uses it; **existing APPROVED/PAID rows never change**.
- Invalid values rejected server-side (range, numeric, JSON shape).
- Each change writes `PLATFORM_CONFIG_UPDATED` with before/after.
- Effective-from policy resolved deterministically.

**Regression tests:** unit tests for rounding and resolution; e2e: change rate → previously locked amounts unchanged; new earning uses new rate; audit row exists.

### Module 3 — Backend payment lifecycle and APIs

**Goal:** provider-abstracted charge + payout with mock adapter.

**Likely files:**
- `Backend/src/payments/payment-gateway.port.ts` (new interface + injection token, mirroring `SMS_PORT`)
- `Backend/src/payments/adapters/mock-gateway.adapter.ts`
- `Backend/src/payments/payments.service.ts`, `payments.controller.ts`, `payments.module.ts`
- `Backend/src/payments/payment-webhook.controller.ts` (new; `@Public` + signature check)
- `Backend/src/common/idempotency.ts` (reuse; no change expected)

**Dependencies:** Modules 1–2; HTTPS endpoint for Phase 2.

**Acceptance criteria:**
- Create order → mock confirms/fails/pends deterministically in tests.
- Webhook rejects bad signature and duplicates (dedupe key).
- Payout initiation is idempotent; duplicate attempts blocked.
- Failed states recorded and queryable.

**Regression tests:** existing payments e2e; new unit tests per state transition; concurrency test for mark-paid/payout.

### Module 4 — Mobile app payment UI

**Goal:** employer pay/confirm + worker payout visibility, reusing existing screens.

**Likely files:**
- `Mobile App/src/api/attendance.ts` (payments client) and/or a new `api/payments.ts`
- `Mobile App/src/app/employer/earnings/[publicId].tsx`, `employer/payments.tsx`
- `Mobile App/src/app/earnings.tsx`
- New: `Mobile App/src/app/payment-account.tsx` (worker bank/UPI), `payment-status.tsx` if needed
- `Mobile App/src/i18n/strings.ts`, `ta.ts`

**Dependencies:** Modules 1–3; provider checkout (Phase 2) or mock.

**Acceptance criteria:**
- Employer can start a (mock) payment and see pending/success/failure.
- Worker sees gross, commission, net, and payout status; can add/edit bank/UPI.
- Existing manual "record payout" remains available if the owner wants a fallback.
- No redesign of unrelated screens; existing components reused.

**Regression tests:** mobile `tsc` + Jest; manual flow with mock adapter.

### Module 5 — Admin dashboard payment management

**Goal:** commission settings + payment/payout monitoring.

**Likely files:**
- `Admin/src/pages.tsx` (`ConfigPage`, `PaymentsPage`)
- `Admin/src/App.tsx` (nav hint text only, if needed)
- `Backend/src/admin/admin.service.ts`, `admin.controller.ts` (new read endpoints for orders/payouts/failures)

**Dependencies:** Modules 1–3.

**Acceptance criteria:**
- Typed commission card with current rate, effective policy, confirm dialog, last-change info.
- Payments page shows orders, earnings splits, payouts, failures, refunds, provider refs.
- All views respect admin auth; no new permission system.

**Regression tests:** admin build; backend admin e2e additions.

### Module 6 — Testing, security, release readiness

**Goal:** prove it before any live money.

**Likely files:**
- `Backend/test/*.e2e-spec.ts` (new payment suite), `Backend/src/**/__tests__/*`
- `.github/workflows/ci.yml` (currently absent)
- `Backend/.env.example` (payment vars, no secrets)
- documentation (`Documentation/` payment runbook — proposed)

**Dependencies:** Modules 1–5.

**Acceptance criteria:**
- Unit + e2e green, including concurrency, webhook, commission, payout, refund.
- Secrets absent from mobile bundle and logs; webhook signature verified.
- Migration rehearsed on a copy; rollback plan documented.
- CI runs lint/build/tests.

**Regression tests (must pass after implementation):** auth, KYC, jobs, applications (incl. hire race), attendance, earnings/approval, complaints/holds, admin, staff, notifications, msg91, journey.

---

## L. Phase 2 Dependencies (external, cannot be done in Phase 1)

1. **Razorpay merchant account** approval + business KYC.
2. **Marketplace / Route product activation** (must be verified — do not assume availability).
3. **Linked/connected account creation** for workers and their **KYC/beneficiary verification**.
4. **Product approval** for payouts/transfers and any escrow-like arrangement.
5. **API credentials** (key id/secret/webhook secret) + secure injection.
6. **Webhook endpoint registration** on a public HTTPS URL + IP allow-list if required.
7. **Settlement timing confirmation** (T+0/T+1/T+n) and fund-holding rules.
8. **Live payout verification** with a real bank/UPI recipient.
9. **Refund/chargeback policy** confirmed with the provider.
10. **Reconciliation artefacts** (settlement reports/APIs) and matching rules.
11. **GST/TDS and accounting** decisions (accountant/legal).
12. **PA/PG/nodal compliance** opinion if SWON holds funds.

**Explicit warning:** Razorpay Route, payout timing, fund holding, and settlement capabilities must be treated as **unverified** until confirmed in writing by the provider. No code in this repository assumes them.

---

## M. Questions for the Project Owner

Only questions that cannot be answered from the repository and that materially change the design:

1. **Payment timing:** Does the employer prepay **before the job/publish**, at **hire**, or **after attendance approval**? (Today: never.)
2. **What is being charged:** the full job budget upfront, per hired worker, per shift/day, or actual approved work?
3. **Commission base:** gross employer payment, worker wage, or another base? Is it added on top or deducted from the worker?
4. **Default rate:** confirm **5%**, and whether the admin can change it to any value or only within limits.
5. **Rounding:** round half-up, floor, or nearest paise? Per worker or per job? Who absorbs the remainder?
6. **Effective policy:** does a rate change apply to new jobs only, new earnings only, or immediately to anything not yet paid?
7. **Commission scope:** global, per job, per employer, per worker, or per category?
8. **Refunds:** what happens if a job is cancelled after payment, a worker no-shows, or attendance is disputed? Who refunds whom, and from which balance?
9. **Payout timing:** immediately on approval, daily batch, or T+n? Any minimum payout threshold?
10. **Worker payout eligibility:** which KYC/verification is required before a bank/UPI payout is allowed?
11. **Failed payout liability:** who bears the loss/retry cost when a transfer fails?
12. **Merchant of record / custody:** does SWON collect and settle, or does money go employer→worker directly? (Determines regulatory scope.)
13. **Gateway fees:** deducted from SWON's commission, charged to the employer, or absorbed?
14. **Taxes:** GST on commission, TDS on payouts — who computes and files?
15. **Fallback:** should the existing manual "record payout" remain available after gateway integration?

---

## Closing — information the owner should share if the audit environment cannot access it

The repository was fully accessible and this audit is source-grounded. The following are **outside the repository** and would materially improve the Phase-1 plan:

1. **Provider decision documents** — Razorpay account status, marketplace/Route activation status, written confirmation of payout/settlement capabilities, and commercial terms.
2. **Merchant-of-record / custody model** — the legal/business decision behind who holds funds.
3. **Commission policy document** — rate, base, rounding, effective dates, per-scope rules, refund treatment.
4. **GST/TDS guidance** from the accountant (computations and filing responsibility).
5. **Deployment topology** — where the API runs, how TLS terminates, how secrets are injected (none of this is in the repo).
6. **Production database** details (MySQL version, user grants) if DB-level append-only controls are required.
7. **Worker payout data policy** — what bank/UPI data may be collected/stored and for how long.
8. **Any existing provider sandbox credentials** (do not send secrets in chat; use a secure channel).
9. **Mock-scenario acceptance list** — the exact success/failure/pending/duplicate/refund scenarios the business wants simulated in Phase 1.
10. **Screenshots or Figma** for the desired employer checkout and worker payout screens, if design exists outside the repo (current UI has no payment screens).

**No files were modified by this audit.**

