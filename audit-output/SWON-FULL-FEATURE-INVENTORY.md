# SWON — Full Feature Inventory

**Audit date:** 2026-10-22
**Repository:** `C:\Users\kathi\WorkBridge` (branch `main`, HEAD `fc3ebff`; uncommitted source changes present and preserved)
**Scope:** Mobile app, backend API, admin dashboard, Prisma data model, tests, documentation.
**Mode:** Read-only source audit. No code, configuration, database, or data was modified. No E2E suite was executed.

---

## 1. Method and evidence rules

- Every status below is based on direct inspection of the current working tree, not on prior audit reports.
- Prior documents in `audit-output/` were treated as secondary context only.
- Unit tests were executed; backend E2E tests were **not** executed because they mutate `workbridge_test`.
- Typechecks were executed for backend, mobile, and admin.
- No external service was contacted. No OTP, payment, SMS, or push message was sent.
- No secret, credential, phone number, or personal record is reproduced in this report.

### Status legend

| Status | Meaning |
|---|---|
| **VERIFIED IMPLEMENTED** | Source exists, is wired into the running application, and is covered by inspected unit tests and/or a passing typecheck. External delivery may still be simulated; that is called out separately. |
| **IMPLEMENTED — RUNTIME UNVERIFIED** | Source exists and is wired, but correct runtime behavior depends on an external service, environment configuration, or an unexecuted E2E path. |
| **PARTIALLY IMPLEMENTED** | A meaningful subset works, but a stated behavior, edge case, or UI path is missing or contradicted by the code. |
| **MOCK / SIMULATED** | The workflow is exercised end-to-end in software, but the real-world effect (money, SMS, push, identity provider) does not occur. |
| **PLANNED** | Designed or referenced, but no working implementation found. |
| **NOT FOUND** | No implementation or design artifact found in the inspected scope. |
| **UNKNOWN** | Evidence is insufficient to decide. |

---

## 2. System snapshot

| Area | Evidence |
|---|---|
| Backend | NestJS + Prisma. **108 route handlers** across **19 controller files** (22 controller classes). Global `JwtAuthGuard` + `RolesGuard` in `Backend/src/auth/auth.module.ts`. |
| Roles | Exactly three: `worker`, `employer`, `admin`. No other global role exists in `Backend/src/common/guards.ts` and `Backend/prisma/schema.prisma` (`Account.role`, line 27). |
| Admin identity | Admin accounts are bootstrapped from `ADMIN_PHONES` during OTP login (`Backend/src/auth/auth.service.ts`). Admin console uses phone OTP; no password login exists. |
| Database | **45 Prisma models** in `Backend/prisma/schema.prisma` (lines 23–988). Status fields are strings with CHECK constraints applied outside Prisma. |
| Mobile | Expo Router. **39 route/layout files**, of which **35 are screens** and 4 are `_layout.tsx` files under `Mobile App/src/app`. |
| Admin console | React SPA. Eight pages: Dashboard, KYC queue, Complaints, Users, Jobs, Payments, Config, Audit (`Admin/src/App.tsx`, `Admin/src/pages.tsx`). |
| Backend tests | **276 unit tests passed across 20 files** (`npm test -- --run`). **13 E2E spec files present, not run.** |
| Mobile tests | **40 passed, 1 failed** (`npm test -- --runInBand`). Failure: `src/i18n/__tests__/locale.test.ts` — missing Tamil keys `auth.fieldHint`, `auth.next`, `auth.addressLine`. |
| Typechecks | `npx tsc --noEmit` passes in `Backend`, `Mobile App`, and `Admin`. |
| Payments | Mock-only by design. Production boot rejects `PAYMENT_PROVIDER=mock` (`Backend/src/config/configuration.ts:70-80`). No real gateway adapter exists. |
| Messaging | OTP SMS always goes through `DevSmsAdapter`. Notification PUSH/SMS are recorded as `push-dev-sim` / `sms-dev-sim` (`Backend/src/notifications/dispatcher.service.ts:114-121`). |
| Scheduling | In-process `setInterval` only: attendance every 5 min, jobs hourly, QuickMatch every 60 s. Complaint timeout sweep has **no scheduler and no route**. Single-node assumption. |

---

## 3. Feature inventory

### 3.1 Authentication, account, and sessions

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| A1 | Phone OTP request and verification | **VERIFIED IMPLEMENTED** | `Backend/src/auth/auth.controller.ts:33-63`; `Backend/src/auth/auth.service.ts` (`requestOtp`, `verifyOtp`); Zod schemas from `packages/contracts`. Delivery uses `DevSmsAdapter`; the code is returned only in OTP simulation mode. |
| A2 | MSG91 widget OTP verification | **IMPLEMENTED — RUNTIME UNVERIFIED** | `Backend/src/auth/auth.controller.ts:65-83`; real call only when `MSG91_AUTHKEY` is configured, otherwise HTTP 503. No live call was made. |
| A3 | Access/refresh token rotation | **VERIFIED IMPLEMENTED** | `Backend/src/auth/auth.controller.ts:85-96`; refresh sessions persisted in `Session` (`schema.prisma:203`). |
| A4 | Logout and session revocation | **VERIFIED IMPLEMENTED** | `POST /auth/logout`, `GET /auth/sessions`, `DELETE /auth/sessions/:publicId` (`auth.controller.ts:98-120`). |
| A5 | Role selection after verification | **VERIFIED IMPLEMENTED** | Role persisted on `Account.role`; mobile `(auth)/role.tsx`; role-gated route groups in `Mobile App/src/app/worker/_layout.tsx:7` and `employer/_layout.tsx:7`. |
| A6 | Admin bootstrap via allowlisted phones | **VERIFIED IMPLEMENTED** | `Backend/src/auth/auth.service.ts` promotes allowlisted numbers to `admin` during OTP verify. Admin console uses the same OTP flow. |
| A7 | Account suspension and reinstatement | **VERIFIED IMPLEMENTED** | `POST /admin/accounts/:publicId/sanctions`; `POST /admin/accounts/:publicId/reinstate` (`Backend/src/complaints/complaints.controller.ts:74`); session invalidation on refresh. |
| A8 | Account closure / self-delete | **PLANNED** | `Account.closedAt` exists; no self-service close endpoint or mobile screen found. |

### 3.2 Profiles and files

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| B1 | Worker profile, skills, availability, photo | **VERIFIED IMPLEMENTED** | `GET/PATCH /me`, `PUT /me/skills`, `PUT /me/availability`, `POST /me/photo` (`Backend/src/profiles/profiles.controller.ts`); mobile `worker/profile.tsx`. |
| B2 | Employer organisation profile | **VERIFIED IMPLEMENTED** | `PATCH /me/org`; mobile `employer/profile.tsx`; publish gate rejects incomplete profiles. |
| B3 | Profile photo storage and serving | **VERIFIED IMPLEMENTED** | `POST /me/photo` writes local `UPLOAD_DIR`; `GET /files/:key` (`Backend/src/profiles/files.controller.ts:14-34`) allowlists UUID photo keys, blocks traversal, and requires authentication. Keys are unguessable but not per-user authorized. |
| B4 | KYC document storage isolation | **VERIFIED IMPLEMENTED** | KYC keys are rejected by the photo route; documents are served only through `GET /admin/kyc/:publicId/documents/:docType`, with `DocumentAccessLog`. |
| B5 | Resumable/offline upload queue | **NOT FOUND** | Architecture describes queued retry (`Documentation/architecture.md:1062`); no queue implementation found in mobile or backend. |

### 3.3 KYC

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| C1 | KYC draft, upload ticket, submit | **VERIFIED IMPLEMENTED** | `GET/POST /kyc`, `POST /kyc/documents/upload-ticket`, `PUT /kyc/upload/:ticket`, `POST /kyc/submit` (`Backend/src/kyc/kyc.controller.ts:30-60`). |
| C2 | Document rules, consent, resubmission | **VERIFIED IMPLEMENTED** | `KycSubmission`, `KycDocument`, `KycConsent` (`schema.prisma:130-184`); domain tests under `Backend/src/kyc/__tests__`. |
| C3 | Admin KYC queue and decision | **VERIFIED IMPLEMENTED** | `GET /admin/kyc`, `GET /admin/kyc/:publicId`, document download, `POST /admin/kyc/:publicId/decision` (`Backend/src/kyc/admin-kyc.controller.ts:19-46`); admin page `KycQueuePage` (`Admin/src/App.tsx:230`). |
| C4 | Publish gate on approved KYC | **VERIFIED IMPLEMENTED** | `JobsService.publish` checks KYC/welfare policy before transition; unit tests in `Backend/src/jobs/__tests__/jobs.domain.spec.ts`. |

### 3.4 Jobs and discovery

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| D1 | Create/edit/publish/cancel/complete/delete job | **VERIFIED IMPLEMENTED** | `POST/PATCH/DELETE /jobs`, `POST /jobs/:publicId/publish|cancel|complete` (`Backend/src/jobs/jobs.controller.ts:31-82`). Ownership checked in service. |
| D2 | Worker discovery feed and filters | **VERIFIED IMPLEMENTED** | `GET /jobs` (`jobs.controller.ts:84`); deterministic ranking; mobile `jobs.tsx`, `index.tsx`, `worker/index.tsx`. |
| D3 | Job detail and eligibility badges | **VERIFIED IMPLEMENTED** | `GET /jobs/:publicId`; mobile `job/[publicId].tsx`; eligibility explained rather than silently hidden. |
| D4 | Map/discovery view | **VERIFIED IMPLEMENTED** | Mobile discovery/map components inspected; backed by the feed endpoint, not a separate geo API. |
| D5 | Expire unfilled jobs after end | **VERIFIED IMPLEMENTED** | `JobsService.expireSweep` (`jobs.service.ts:746-773`), hourly timer `jobs.service.ts:135-142`, admin trigger `POST /admin/jobs/expire-sweep`. |
| D6 | Job moderation hide/restore | **VERIFIED IMPLEMENTED** | `POST /admin/jobs/:publicId/hide|restore` (`Backend/src/admin/admin.controller.ts`); hidden jobs excluded from feed. |
| D7 | Saved jobs / alerts | **NOT FOUND** | No model, endpoint, or mobile screen. |
| D8 | Recurring job templates | **NOT FOUND** | No model or endpoint. |

### 3.5 Applications and hiring

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| E1 | Apply to job | **VERIFIED IMPLEMENTED** | `POST /applications`; conflict checks, slot checks, KYC/policy gates, idempotency; `Backend/src/applications/applications.service.ts`. |
| E2 | Withdraw application | **VERIFIED IMPLEMENTED** | `POST /applications/:publicId/withdraw`; ownership and state rules. |
| E3 | Employer queue and candidate detail | **VERIFIED IMPLEMENTED** | `GET /jobs/:publicId/queue`, `GET /applications`; mobile `employer/queue/[publicId].tsx`, `candidates/[publicId].tsx`. |
| E4 | Hire / reject / release | **VERIFIED IMPLEMENTED** | `POST /applications/:publicId/decision`; crew and headcount updates; notifications. |
| E5 | Crew roster | **VERIFIED IMPLEMENTED** | `GET /jobs/:publicId/crew`; mobile employer crew views. |
| E6 | Bulk hire/reject/release | **PARTIALLY IMPLEMENTED** | `POST /applications/bulk-decision`. The comment at `applications.service.ts:791` says “one transaction”, but the loop at lines 822-829 calls per-row cores that each open their own transaction. Earlier rows commit before a later failure. Error text at lines 835 and 846 acknowledges this. |
| E7 | Auto-hire / slot filling | **NOT FOUND** | No automatic hire path; QuickMatch acceptance creates an application, not a hire. |
| E8 | Applicant messaging | **NOT FOUND** | Notifications only; no chat thread model or endpoint. |

### 3.6 QuickMatch / Quick Hire

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| F1 | Ranked candidate suggestions | **VERIFIED IMPLEMENTED** | `GET /matching/jobs/:publicId/candidates` (`Backend/src/matching/matching.controller.ts:16`); `MatchLog` model. |
| F2 | QuickMatch offer creation and worker response | **VERIFIED IMPLEMENTED** | `POST /quick-match`, `GET /quick-match`, `POST /quick-match/:publicId/respond`; mobile `offers.tsx`, `employer/quickmatch/[publicId].tsx`. |
| F3 | Offer expiry sweep | **VERIFIED IMPLEMENTED** | 60 s in-process timer, `MatchingService.sweepExpiring` (`matching.service.ts:96-152`); unit tests `matching/__tests__/matching.service.spec.ts`. |
| F4 | Acceptance converts to immediate hire | **NOT FOUND** | Acceptance calls `ApplicationsService.apply`; employer must still decide. This is a deliberate flow, but it is not “instant hire”. |
| F5 | Availability broadcast / radar | **VERIFIED IMPLEMENTED** | `GET /quick-match/availability`; mobile `employer/quickhire.tsx`; radar is explicitly decorative (`quickhire.tsx:24`). |

### 3.7 Attendance and event staffing

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| G1 | Signed rotating attendance token | **VERIFIED IMPLEMENTED** | `POST /jobs/:publicId/attendance/token`; HMAC-signed, 60 s TTL, 30 s rotation; `Backend/src/attendance/attendance.service.ts`. |
| G2 | Worker check-in / check-out | **VERIFIED IMPLEMENTED** | `POST /attendance/check`; mobile `attendance.tsx`; token validation and state machine. |
| G3 | Employer roster and manual approval | **VERIFIED IMPLEMENTED** | `GET /jobs/:publicId/roster`, `POST /attendance/approve`; mobile `employer/attendance/[publicId].tsx`. |
| G4 | Correction workflow | **VERIFIED IMPLEMENTED** | `POST /attendance/:recordId/correct`; employer/admin roles. |
| G5 | Auto-checkout and no-show sweep | **VERIFIED IMPLEMENTED** | 5-minute in-process sweep (`attendance.service.ts:80-87`, `sweep` at line 509); disabled under `NODE_ENV=test`. |
| G6 | Geofence enforcement | **NOT FOUND** | Coordinates are stored as `sourceLat` / `sourceLng` (`attendance.service.ts:314-315`) for audit only. No distance calculation or rejection. |
| G7 | In-app QR scanner | **NOT FOUND** | QR is generated as a real scannable image (`Mobile App/src/components/QR.tsx`; employer attendance screen line 361). Worker check-in is a button; no camera/scanner dependency or code found. |
| G8 | Event staff assignment | **VERIFIED IMPLEMENTED** | `GET/POST/DELETE /jobs/:publicId/event-staff`; `GET /me/event-staff`; `JobStaffAssignment` model. |
| G9 | Event attendance and incentive | **VERIFIED IMPLEMENTED** | `POST /jobs/:publicId/event-attendance/mark`, incentive preview/apply; mobile `event-attendance/[publicId].tsx`. |
| G10 | Biometric / face verification | **NOT FOUND** | No implementation. |

### 3.8 Earnings and payments

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| H1 | Earnings accrual per worker/day | **VERIFIED IMPLEMENTED** | `Earning` model (`schema.prisma:581`); attendance completion creates earnings; `GET /earnings`, `GET /jobs/:publicId/earnings`. |
| H2 | Employer earning approval | **VERIFIED IMPLEMENTED** | `POST /earnings/approve`; status wall and idempotency; domain tests. |
| H3 | Manual “mark paid” reconciliation | **VERIFIED IMPLEMENTED** | `POST /earnings/mark-paid` (`payments.controller.ts:59-62`); exact total reconciliation, single-job rule, immutable PAID; `payments.service.ts:258-310`. It records an offline transfer and creates **no payout rows**. |
| H4 | Phase 1 checkout order (mock) | **MOCK / SIMULATED** | `POST /payments/orders`, `POST /payments/orders/:publicId/mock-confirm`; `MockPaymentGateway` performs no network call and moves no money. |
| H5 | Phase 1 payout and retry/fail | **MOCK / SIMULATED** | `GET /payments/payouts`; admin `retry` / `fail`; `Payout`, `PayoutAttempt`; mock adapter only. |
| H6 | Refunds | **MOCK / SIMULATED** | `POST /admin/payments/orders/:publicId/refund`; `PaymentRefund`; mock gateway. |
| H7 | Webhook signature verification | **VERIFIED IMPLEMENTED** | `POST /payments/webhook/:provider`; HMAC verification with timestamp/replay handling; unit tests. Real-provider behavior is unverified because no real adapter exists. |
| H8 | Real payment gateway / UPI / card | **NOT FOUND** | Production configuration rejects the mock provider (`configuration.ts:70-80`); no alternate adapter in `payments/adapters/`. |
| H9 | Worker payouts to bank/UPI | **MOCK / SIMULATED** | Payout records are mock; no real beneficiary validation or transfer. |
| H10 | Commission and allocation split | **VERIFIED IMPLEMENTED** | `splitGross`, `assertAllocationInvariant`; admin commission card; `PlatformConfig`. |
| H11 | Invoices / receipts / GST | **NOT FOUND** | No invoice model, PDF generation, or tax fields beyond currency/paise. |
| H12 | Payment disputes / chargebacks | **NOT FOUND** | No dedicated model or workflow; complaints can be used generically. |

### 3.9 Ratings and reputation

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| I1 | Mutual rating after completed job | **VERIFIED IMPLEMENTED** | `POST /ratings`; `Rating` model; only parties of a `COMPLETED` job; one rating per `(job, rater, ratee)`. |
| I2 | Double-blind comments for 48 h | **VERIFIED IMPLEMENTED** | `commentVisible` in `Backend/src/ratings/ratings.domain.ts:41-47`; service redacts until both submit or 48 h (`ratings.service.ts:331-345`). Contradicts `Documentation/architecture.md:428` (“ratings visible immediately”). |
| I3 | Aggregate rating and “new” state | **VERIFIED IMPLEMENTED** | Integer milli-unit recomputation; `GET /me/rating-summary`; unit tests. |
| I4 | Rating window expiry | **IMPLEMENTED — RUNTIME UNVERIFIED** | Domain supports a window; no scheduler was found to close expired pending ratings. Pending list is computed on read. |
| I5 | Public worker reputation profile | **PARTIALLY IMPLEMENTED** | Aggregates exposed to counterparties; no public profile route. |

### 3.10 Complaints and trust & safety

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| J1 | File complaint and list own complaints | **VERIFIED IMPLEMENTED** | `POST /complaints`, `GET /complaints`; `Complaint` / `ComplaintEvent`; mobile `complaints.tsx`. |
| J2 | Threaded replies and evidence events | **PARTIALLY IMPLEMENTED** | `POST /complaints/:publicId/reply`; evidence tickets are stored as events (`complaints.service.ts:207-209`, 295), but the response always returns `evidenceUrl: null` (`complaints.service.ts:594`). Mobile always sends severity `MEDIUM` (`Mobile App/src/app/complaints.tsx:99`) and no evidence tickets. |
| J3 | Admin complaint queue and decision | **VERIFIED IMPLEMENTED** | `GET /admin/complaints`, `POST /admin/complaints/:publicId/decision`; admin Complaints page. |
| J4 | Admin evidence viewing | **NOT FOUND** | No document route for complaint evidence; mobile admin surface absent. |
| J5 | 7-day timeout sweep | **IMPLEMENTED — RUNTIME UNVERIFIED** | `ComplaintsService.sweepTimeouts` (`complaints.service.ts:499-538`) exists, but no `setInterval`, no controller route, and no admin trigger references it. Only the E2E test calls it directly. |
| J6 | Sanctions linked to complaints | **VERIFIED IMPLEMENTED** | `Sanction` model; warn/suspend/ban via admin; reinstate route. |
| J7 | Emergency / SOS | **NOT FOUND** | No SOS button or endpoint. |

### 3.11 Notifications and preferences

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| K1 | In-app inbox, unread count, mark read | **VERIFIED IMPLEMENTED** | `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/read`; mobile `inbox.tsx`. |
| K2 | Notification preferences and quiet hours | **VERIFIED IMPLEMENTED** | `GET/PUT /me/notification-prefs`; `NotificationPref`; mobile `prefs.tsx`. |
| K3 | Push token registration | **VERIFIED IMPLEMENTED** | `POST /devices/push-token`; `PushToken` model. |
| K4 | Push delivery | **MOCK / SIMULATED** | `push-dev-sim` delivery rows (`dispatcher.service.ts:114-117`); no push vendor. |
| K5 | SMS notification delivery | **MOCK / SIMULATED** | `sms-dev-sim` (`dispatcher.service.ts:119-121`); OTP path is separate and also dev-simulated. |
| K6 | Transactional outbox and retry | **VERIFIED IMPLEMENTED** | `NotificationOutbox`, `NotificationDelivery`; dispatcher with retry/audit. |
| K7 | Email notifications | **NOT FOUND** | No email channel. |

### 3.12 Admin console

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| L1 | OTP login and role gate | **VERIFIED IMPLEMENTED** | `Admin/src/App.tsx`; backend `@Roles('admin')` on every admin handler. |
| L2 | Dashboard statistics | **VERIFIED IMPLEMENTED** | `GET /admin/stats`; `DashboardPage` (`Admin/src/pages.tsx:43`). |
| L3 | KYC review queue | **VERIFIED IMPLEMENTED** | `KycQueuePage` (`Admin/src/App.tsx:230`); logged document access. |
| L4 | User search, detail, sanctions | **VERIFIED IMPLEMENTED** | `GET /admin/accounts`, `GET /admin/accounts/:publicId`, sanctions; `UsersPage` (`pages.tsx:345`). |
| L5 | Job moderation | **VERIFIED IMPLEMENTED** | `GET /admin/jobs`, hide/restore; `JobsPage` (`pages.tsx:589`). |
| L6 | Complaint case management | **PARTIALLY IMPLEMENTED** | Case moves and decisions work; evidence display/download is absent. |
| L7 | Payments oversight | **VERIFIED IMPLEMENTED** | Overview, holds, release-hold, orders, refunds, payouts, retry/fail; `PaymentsPage` (`pages.tsx:771`), `PaymentsPhase1.tsx`. Operations act on mock records. |
| L8 | Platform config | **VERIFIED IMPLEMENTED** | `GET /admin/config`, `PUT /admin/config/:key`; `ConfigPage` (`pages.tsx:958`). Match weights are editable through the API while the UI labels them read-only (UI/API mismatch). |
| L9 | Commission rate | **VERIFIED IMPLEMENTED** | `CommissionCard.tsx`; config-backed. |
| L10 | Audit trail | **VERIFIED IMPLEMENTED** | `GET /admin/audit`; `AuditPage` (`pages.tsx:1108`). Response includes actor phone numbers (`admin.service.ts:91-103`) — PII exposure to admins; not reproduced here. |
| L11 | Admin mobile complaint evidence | **NOT FOUND** | No admin evidence download in the mobile app. |
| L12 | Role/permission management UI | **NOT FOUND** | Admin role is phone-allowlist only; no in-app admin user management. |

### 3.13 Welfare, catalog, config, platform

| # | Feature | Status | Evidence and limits |
|---|---|---|---|
| M1 | Welfare catalog | **VERIFIED IMPLEMENTED** | `GET /welfare/catalog` (public); `WelfareItem` (`schema.prisma:316`). |
| M2 | Welfare attached to jobs and surfaced to workers | **VERIFIED IMPLEMENTED** | `JobWelfare`; job create resolves welfare codes (`jobs.service.ts:346-355`); job detail exposes labels. |
| M3 | Welfare claims / benefits administration | **NOT FOUND** | No claim, redemption, budget, or approval workflow. Welfare is taxonomy plus job tagging only. |
| M4 | Catalog (areas, categories, skills) | **VERIFIED IMPLEMENTED** | `GET /catalog` (public); models `Area`, `JobCategory`, `Skill`. |
| M5 | Public runtime config | **VERIFIED IMPLEMENTED** | `GET /config` (public). |
| M6 | Idempotency keys | **VERIFIED IMPLEMENTED** | `IdempotencyKey` model; `withIdempotency` used by applications, payments, attendance. |
| M7 | KYC rate limiting | **VERIFIED IMPLEMENTED** | `RateLimitService` used by KYC create/ticket/upload. |
| M8 | Health check | **VERIFIED IMPLEMENTED** | `GET /health` (public). |
| M9 | Audit log | **VERIFIED IMPLEMENTED** | `AuditLog` model; written by auth, admin, payments, complaints. |
| M10 | Data export / account portability | **NOT FOUND** | No endpoint. |
| M11 | Multi-language UI | **PARTIALLY IMPLEMENTED** | i18n infrastructure exists; Tamil test fails on three missing keys. English/Tamil coverage is incomplete. |
| M12 | Dark mode / accessibility | **PARTIALLY IMPLEMENTED** | Design system exists (`design-kit.tsx`); no systematic accessibility audit found. |

---

## 4. Complete API route inventory

**Authentication:** All routes require a valid access token unless marked **Public**. Role column shows `@Roles(...)`; “any” means any authenticated role. `self` means the service scopes by the caller's account.

### 4.1 Auth (7)

| Method | Path | Access |
|---|---|---|
| POST | `/auth/otp/request` | Public |
| POST | `/auth/otp/verify` | Public |
| POST | `/auth/msg91/verify` | Public (503 without MSG91 config) |
| POST | `/auth/refresh` | Public |
| POST | `/auth/logout` | Any |
| GET | `/auth/sessions` | Any, self |
| DELETE | `/auth/sessions/:publicId` | Any, self |

### 4.2 Profiles and files (8)

| Method | Path | Access |
|---|---|---|
| GET | `/me` | Any, self |
| POST | `/me/onboarding` | Any, self |
| PATCH | `/me` | Any, self |
| PATCH | `/me/org` | Any, self (employer fields) |
| PUT | `/me/skills` | Any, self |
| PUT | `/me/availability` | Any, self |
| POST | `/me/photo` | Any, self |
| GET | `/files/:key` | Any authenticated; key allowlist |

### 4.3 KYC (5 + 4 admin)

| Method | Path | Access |
|---|---|---|
| GET | `/kyc` | Any, self |
| POST | `/kyc` | Any, self |
| POST | `/kyc/documents/upload-ticket` | Any, self |
| PUT | `/kyc/upload/:ticket` | Any, self |
| POST | `/kyc/submit` | Any, self |
| GET | `/admin/kyc` | Admin |
| GET | `/admin/kyc/:publicId` | Admin |
| GET | `/admin/kyc/:publicId/documents/:docType` | Admin, logged |
| POST | `/admin/kyc/:publicId/decision` | Admin |

### 4.4 Jobs (10)

| Method | Path | Access |
|---|---|---|
| POST | `/jobs` | Employer |
| PATCH | `/jobs/:publicId` | Employer, owner |
| GET | `/jobs/mine` | Employer |
| POST | `/jobs/:publicId/publish` | Employer, owner |
| POST | `/jobs/:publicId/cancel` | Employer, owner |
| POST | `/jobs/:publicId/complete` | Employer, owner |
| DELETE | `/jobs/:publicId` | Employer, owner |
| GET | `/jobs` | Any authenticated |
| GET | `/jobs/:publicId` | Any authenticated |
| POST | `/admin/jobs/expire-sweep` | Admin |

### 4.5 Applications (7)

| Method | Path | Access |
|---|---|---|
| POST | `/applications` | Worker |
| GET | `/applications` | Worker, self |
| POST | `/applications/:publicId/withdraw` | Worker, owner |
| GET | `/jobs/:publicId/queue` | Employer, owner |
| POST | `/applications/:publicId/decision` | Employer, owner |
| POST | `/applications/bulk-decision` | Employer, owner |
| GET | `/jobs/:publicId/crew` | Employer, owner |

### 4.6 Attendance (6)

| Method | Path | Access |
|---|---|---|
| POST | `/jobs/:publicId/attendance/token` | Employer, owner |
| GET | `/attendance/today` | Worker/Admin |
| POST | `/attendance/check` | Worker/Employer |
| GET | `/jobs/:publicId/roster` | Employer, owner |
| POST | `/attendance/approve` | Employer, owner |
| POST | `/attendance/:recordId/correct` | Employer/Admin |

### 4.7 Matching / QuickMatch (5)

| Method | Path | Access |
|---|---|---|
| GET | `/matching/jobs/:publicId/candidates` | Employer, owner |
| POST | `/quick-match` | Employer |
| GET | `/quick-match/availability` | Employer |
| GET | `/quick-match` | Worker, self |
| POST | `/quick-match/:publicId/respond` | Worker, recipient |

### 4.8 Payments (10)

| Method | Path | Access |
|---|---|---|
| GET | `/earnings` | Worker, self |
| GET | `/jobs/:publicId/earnings` | Employer, owner |
| POST | `/earnings/approve` | Employer |
| POST | `/earnings/mark-paid` | Employer |
| GET | `/payments/orders/preview` | Employer |
| POST | `/payments/orders` | Employer |
| GET | `/payments/orders/:publicId` | Employer, owner |
| POST | `/payments/orders/:publicId/mock-confirm` | Employer, owner |
| GET | `/payments/payouts` | Worker, self |
| POST | `/payments/webhook/:provider` | Public, HMAC signature |

### 4.9 Ratings (4)

| Method | Path | Access |
|---|---|---|
| POST | `/ratings` | Worker/Employer |
| GET | `/me/rating-summary` | Worker/Employer, self |
| GET | `/ratings/pending` | Worker/Employer, self |
| GET | `/ratings` | Worker/Employer |

### 4.10 Complaints (6)

| Method | Path | Access |
|---|---|---|
| POST | `/complaints` | Worker/Employer |
| GET | `/complaints` | Worker/Employer, self |
| POST | `/complaints/:publicId/reply` | Worker/Employer, party |
| GET | `/admin/complaints` | Admin |
| POST | `/admin/complaints/:publicId/decision` | Admin |
| POST | `/admin/accounts/:publicId/reinstate` | Admin |

### 4.11 Notifications (6)

| Method | Path | Access |
|---|---|---|
| GET | `/notifications` | Any, self |
| GET | `/notifications/unread-count` | Any, self |
| POST | `/notifications/read` | Any, self |
| GET | `/me/notification-prefs` | Any, self |
| PUT | `/me/notification-prefs` | Any, self |
| POST | `/devices/push-token` | Any, self |

### 4.12 Staff / event (8)

| Method | Path | Access |
|---|---|---|
| GET | `/me/event-staff` | Worker |
| GET | `/jobs/:publicId/event-attendance` | Worker (assigned manager) |
| POST | `/jobs/:publicId/event-attendance/mark` | Worker (manager) |
| GET | `/jobs/:publicId/event-attendance/incentive` | Worker (manager) |
| GET | `/jobs/:publicId/event-staff` | Employer, owner |
| POST | `/jobs/:publicId/event-staff` | Employer, owner |
| DELETE | `/jobs/:publicId/event-staff/:workerPublicId` | Employer, owner |
| POST | `/jobs/:publicId/event-staff/incentive/apply` | Employer, owner |

### 4.13 Admin (18)

| Method | Path | Access |
|---|---|---|
| GET | `/admin/stats` | Admin |
| GET | `/admin/audit` | Admin |
| GET | `/admin/accounts` | Admin |
| GET | `/admin/accounts/:publicId` | Admin |
| POST | `/admin/accounts/:publicId/sanctions` | Admin |
| GET | `/admin/jobs` | Admin |
| POST | `/admin/jobs/:publicId/hide` | Admin |
| POST | `/admin/jobs/:publicId/restore` | Admin |
| GET | `/admin/payments/overview` | Admin |
| POST | `/admin/payments/earnings/:publicId/release-hold` | Admin |
| GET | `/admin/config` | Admin |
| GET | `/admin/payments/orders` | Admin |
| GET | `/admin/payments/orders/:publicId` | Admin |
| POST | `/admin/payments/orders/:publicId/refund` | Admin |
| GET | `/admin/payments/payouts` | Admin |
| POST | `/admin/payments/payouts/:publicId/retry` | Admin |
| POST | `/admin/payments/payouts/:publicId/fail` | Admin |
| PUT | `/admin/config/:key` | Admin |

### 4.14 Public metadata (4)

| Method | Path | Access |
|---|---|---|
| GET | `/health` | Public |
| GET | `/catalog` | Public |
| GET | `/config` | Public |
| GET | `/welfare/catalog` | Public |

**Total: 108 handlers.** Public: 8 (`/auth/otp/request`, `/auth/otp/verify`, `/auth/msg91/verify`, `/auth/refresh`, `/health`, `/catalog`, `/config`, `/welfare/catalog`) plus the signed webhook.

---

## 5. Mobile application inventory

**35 screens + 4 layouts** under `Mobile App/src/app`.

| Route file | Purpose | Role |
|---|---|---|
| `(auth)/login.tsx` | Phone entry | Guest |
| `(auth)/otp.tsx` | OTP verification | Guest |
| `(auth)/role.tsx` | Role selection | Authenticated, no role |
| `(auth)/profile.tsx` | Onboarding profile | Authenticated |
| `index.tsx` | Entry/router | Any |
| `jobs.tsx` | Job discovery list | Worker (also shared) |
| `job/[publicId].tsx` | Job detail and apply | Worker |
| `applications.tsx` | My applications | Worker |
| `attendance.tsx` | Check-in/out with rotating token | Worker |
| `earnings.tsx` | Earnings list | Worker |
| `payouts.tsx` | Payout status | Worker |
| `offers.tsx` | QuickMatch offers | Worker |
| `rate.tsx` | Rate counterparty | Worker/Employer |
| `complaints.tsx` | File/list complaints | Worker/Employer |
| `inbox.tsx` | Notifications | Any |
| `prefs.tsx` | Notification preferences | Any |
| `verify.tsx` | KYC flow | Worker/Employer |
| `worker/index.tsx` | Worker home | Worker |
| `worker/profile.tsx` | Worker profile editor | Worker |
| `employer/index.tsx` | Employer home | Employer |
| `employer/post.tsx` | Create job | Employer |
| `employer/jobs.tsx` | My jobs | Employer |
| `employer/queue/[publicId].tsx` | Applicant queue | Employer |
| `employer/candidates/[publicId].tsx` | Candidate detail | Employer |
| `employer/quickhire.tsx` | Quick hire search | Employer |
| `employer/quickmatch/[publicId].tsx` | QuickMatch offers for a job | Employer |
| `employer/attendance/[publicId].tsx` | QR + roster + approvals | Employer |
| `employer/payments.tsx` | Payments overview | Employer |
| `employer/pay/[publicId].tsx` | Job payment detail | Employer |
| `employer/earnings/[publicId].tsx` | Job earnings | Employer |
| `employer/workers.tsx` | Worker directory/history | Employer |
| `employer/profile.tsx` | Organisation profile | Employer |
| `event-attendance/[publicId].tsx` | Event staff attendance | Worker manager / Employer |
| `design-kit.tsx` | Internal design reference | Internal |
| `dev.tsx` | Developer tools | Internal/dev |

**Layouts:** `_layout.tsx` (root), `(auth)/_layout.tsx`, `worker/_layout.tsx`, `employer/_layout.tsx`. Only the worker and employer layouts call `useRoleGuard`; individual screens rely on backend enforcement.

---

## 6. Data model inventory

All in `Backend/prisma/schema.prisma`.

| Group | Models (line) |
|---|---|
| Identity | `Account` (23), `Session` (203), `OtpChallenge` (222), `PushToken` (239) |
| Profiles | `WorkerProfile` (59), `EmployerProfile` (98), `WorkerSkill` (330), `AvailabilitySlot` (843) |
| KYC | `KycSubmission` (130), `KycDocument` (156), `KycConsent` (173), `DocumentAccessLog` (185) |
| Taxonomy | `Area` (258), `JobCategory` (279), `Skill` (299), `WelfareItem` (316) |
| Jobs | `Job` (347), `JobWorkDay` (404), `JobSkill` (419), `JobWelfare` (431) |
| Hiring | `Application` (448), `QuickMatchOffer` (473), `CrewMember` (502), `JobStaffAssignment` (528) |
| Attendance | `AttendanceRecord` (550) |
| Money | `Earning` (581), `PaymentTransaction` (616), `PaymentEarning` (652), `Payout` (673), `PayoutAttempt` (702), `PaymentWebhookEvent` (718), `PaymentRefund` (734) |
| Trust | `Rating` (755), `Complaint` (794), `ComplaintEvent` (822), `Sanction` (943) |
| Messaging | `Notification` (776), `NotificationOutbox` (863), `NotificationDelivery` (880), `NotificationPref` (897), `SmsLog` (908) |
| Platform | `AuditLog` (922), `PlatformConfig` (963), `IdempotencyKey` (973), `MatchLog` (988) |

**45 models total.** Notable gaps: no chat/message model, no invoice model, no saved-job model, no welfare-claim model, no refresh-token family table beyond `Session`, no geofence/zone model.

---

## 7. Service and module inventory

Backend modules under `Backend/src`:

- `auth` — OTP, MSG91, sessions, admin bootstrap.
- `profiles` — worker/employer profiles, photo storage, file serving.
- `kyc` — submission, upload tickets, admin review, rate limiting.
- `jobs` — lifecycle, discovery, publish gates, expiry sweep.
- `applications` — apply, decide, hire, release, crew, bulk.
- `attendance` — tokens, check-in/out, roster, approvals, corrections, sweeps.
- `matching` — candidate ranking, QuickMatch, expiry sweep.
- `payments` — legacy earnings ledger + Phase 1 mock orders/payouts/refunds/webhooks.
- `ratings` — double-blind ratings, aggregates.
- `complaints` — cases, replies, decisions, timeout sweep (unscheduled).
- `notifications` — inbox, prefs, outbox, dispatcher, push tokens.
- `admin` — stats, users, jobs, config, audit, payment oversight.
- `staff` — event staff assignment, event attendance, incentives.
- `welfare` — catalog.
- `meta` — catalog/config.
- `common` — guards, Zod pipes, filters, idempotency.

Admin services: `Admin/src/api.ts` (fetch wrapper), `App.tsx` (shell + KYC page), `pages.tsx` (all other pages), `PaymentsPhase1.tsx`, `CommissionCard.tsx`.

---

## 8. Test evidence

| Suite | Command | Result |
|---|---|---|
| Backend unit | `npm test -- --run` in `Backend` | **276 passed, 20 files** |
| Backend E2E | 13 `*.e2e-spec.ts` in `Backend/test` | **Not run** (mutates `workbridge_test`; would require explicit approval) |
| Mobile unit | `npm test -- --runInBand` in `Mobile App` | **40 passed, 1 failed** — missing Tamil i18n keys |
| Backend typecheck | `npx tsc --noEmit` | Passed |
| Mobile typecheck | `npx tsc --noEmit` | Passed |
| Admin typecheck | `npx tsc --noEmit` | Passed |

E2E coverage present but unexecuted: journey, auth, KYC, jobs, applications, attendance, payments, complaints, admin, staff, and related suites. Passing unit tests do not prove multi-service runtime behavior.

---

## 9. Documentation drift

| Document claim | Actual source |
|---|---|
| `README.md:70` — “0% of V1 modules complete” | 108 handlers, 45 models, 35 mobile screens, working admin console. Claim is stale. |
| `Database/README.md:16` — “No tables exist yet.” | Full Prisma schema and migrations present. Claim is stale. |
| `Documentation/architecture.md:428` — “ratings visible immediately” | Code implements 48-hour double-blind comments (`ratings.domain.ts:41-47`). Documentation is outdated. |
| `Documentation/architecture.md:1062` — resumable upload queue | No queue implementation found. |

---

## 10. Cross-cutting gaps and risks

1. **No real money movement.** Entire payment stack is mock. Production boot intentionally refuses to start with the mock provider, so production payments are not merely unconfigured — they are unimplemented.
2. **No real notification delivery.** Push and SMS are outbox records with `*-dev-sim` references.
3. **OTP SMS is always simulated** except the optional MSG91 widget path. A production login cannot rely on the default SMS adapter.
4. **No geofence enforcement.** Location is audit metadata only.
5. **No in-app QR scanner.** Employers display a QR; workers tap a button. The QR is real but the worker cannot scan it in-app.
6. **Bulk decisions are not atomic** despite the comment claiming one transaction. Partial commits are possible.
7. **Complaint evidence is incomplete.** API accepts storage keys but returns `evidenceUrl: null`; mobile sends no evidence and hardcodes `MEDIUM` severity; admins cannot view evidence.
8. **Complaint timeout sweep is dead code in production.** No scheduler or route invokes it.
9. **Scheduling is single-node in-process.** Multiple backend replicas would run duplicate sweeps.
10. **17 handlers use plain `@Body()`** rather than Zod-validated bodies (admin, attendance, complaints, matching, payments webhook, ratings). Service-level checks exist in places, but runtime schema validation is inconsistent.
11. **Admin audit exposes actor phone numbers.** This is a PII minimization issue.
12. **Tamil localization is incomplete** and the test suite currently fails.
13. **Docs are stale** in ways that understate and misstate the product.

---

## 11. Features that could not be verified

| Item | Why unverifiable in this audit |
|---|---|
| Real MSG91 OTP | Requires vendor credentials and a live SMS; no request made. |
| Real payment authorization, capture, refund, payout | No real adapter exists. |
| Push and SMS notification delivery | Simulated; no vendor integration. |
| Production boot and deployment | Not run; would require environment and infrastructure. |
| Database migration state | Not queried; no DB connection used. |
| End-to-end user journeys | E2E suites were not run because they mutate the test database. |
| App-store builds / device behavior | No build or device run performed. |
| Performance, scale, concurrency safety | No load tests; in-process sweeps and per-row transactions indicate risk. |
| Legal/compliance readiness (DPDP, KYC retention, invoicing) | No policy or retention automation inspected beyond `DocumentAccessLog`. |
