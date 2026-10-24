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
