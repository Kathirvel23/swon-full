# SWON — Employer (Hiring Partner) Experience: Product & Functional Audit

Status: **read-only investigation**. No code, API, database or configuration was modified to produce this document.
Date: 2026-12-12
Scope: employer/host side of the SWON mobile app (`Mobile App/`) and the API that serves it (`Backend/`).
Output of this document only: this file (`Documentation/EMPLOYER_PRODUCT_AUDIT.md`).

## Evidence legend

| Marker | Meaning |
|---|---|
| **VERIFIED** | Read directly in source: file path, route decorator, state table or service body quoted. |
| **DERIVED** | Calculated from verified fields (e.g. "open seats = required − hired"), no extra query. |
| **ASSUMPTION** | Inferred from naming/structure but not proven by code; must be confirmed before it is designed into UI. |

Paths are relative to `C:\Users\kathi\WorkBridge\`. Line counts are current file sizes and are used as a rough proxy for screen complexity, not quality.

---

## 1. Existing screen inventory

### 1.1 Employer-side screens (15)

| # | Screen | File | Purpose | Actions available | Navigates to | API endpoints used | Data displayed | Status |
|---|---|---|---|---|---|---|---|---|
| 1 | Employer Home | `Mobile App/src/app/employer/index.tsx` (1259 lines) | Operational summary + entry points | Open jobs, payments, post job, quick hire, workers, verification, inbox, profile | `/employer/jobs`, `/employer/payments`, `/employer/post`, `/employer/quickhire`, `/employer/workers`, `/employer/verify`, `/employer/profile`, `/inbox` | `GET /me`, `GET /jobs/mine/summary`, `GET /jobs/mine?limit=40`, `GET /employer/verification`, `GET /notifications/unread-count` | Workforce today, live jobs, money due, verification banner, quick actions (**VERIFIED** imports/calls) | Functional (read-only + navigation) |
| 2 | My Jobs | `employer/jobs.tsx` (688) | Job list + lifecycle actions | Publish draft, delete draft, cancel job, open queue, open roster, open earnings | `/employer/post`, `/verify`; pushes jobs/queue/roster/earnings via card taps and chips | `GET /jobs/mine?limit=40`, `GET /jobs/mine/summary`, `POST /jobs/:publicId/publish`, `POST /jobs/:publicId/cancel`, `DELETE /jobs/:publicId` | Status chips, dates, applications count, seats filled/required, pay label, cancel reason | Functional |
| 3 | Post a job | `employer/post.tsx` (1190) | Create + publish a job | Create draft, publish, pick category/area/skills/welfare/pay/dates | `/employer/verify` (when KYC/MSME missing) | `GET /catalog`, `GET /welfare/catalog`, `GET /employer/verification`, `POST /jobs`, `POST /jobs/:publicId/publish` | Numbered steps, clarity meter, live pay total, success sheet | Functional; publish is gated (see §2.1) |
| 4 | Applications queue | `employer/queue/[publicId].tsx` (802) | Decide on applicants for one job | Hire, shortlist, waitlist, reject, release seat, open worker preview | `/verify`, `/employer/candidates/:publicId` (**VERIFIED** decision values: `hire`,`shortlist`,`waitlist`,`reject`) | `GET /jobs/:publicId/queue`, `POST /applications/:publicId/decision`, `GET /jobs/:publicId/crew` | Applicant list, match/score signals, crew list with seats | Functional |
| 5 | Roster / attendance | `employer/attendance/[publicId].tsx` (838) | Run one shift day | Issue QR token, roster by date, manual check-in/out, approve day, correct record, view proof, apply incentive, invite supervisor, assign event staff, complete job | stays in screen (tabbed sections) | `POST /jobs/:publicId/attendance/token`, `GET /jobs/:publicId/roster`, `POST /attendance/check`, `POST /attendance/approve`, `POST /attendance/:recordId/correct`, `GET /attendance/:recordId/proof`, `POST /manager/invites`, `GET/POST/DELETE /jobs/:publicId/event-staff`, `POST /jobs/:publicId/event-staff/incentive/apply`, `POST /jobs/:publicId/complete` | Roster rows (status per worker), absentees, hours, proof photos, supervisor list | Functional; densest screen in the app |
| 6 | Payments ledger | `employer/payments.tsx` (594) | Money view by job | Open a job's earnings, post a job | `/employer/earnings/:publicId`, `/employer/post` | `GET /jobs/mine?limit=40`, `GET /jobs/:publicId/earnings` | Per-job paid / due amounts | Functional |
| 7 | Earnings for a job | `employer/earnings/[publicId].tsx` (544) | Review + approve earnings | Approve eligible earnings, open pay screen | `/employer/pay/:publicId` | `GET /jobs/:publicId/earnings`, `POST /earnings/approve` | Per-worker earnings, gross/commission/net, status chips, delta pills | Functional |
| 8 | Pay | `employer/pay/[publicId].tsx` (398) | Collect money from the hirer | Preview, create payment order, confirm (simulated), poll order | none | `GET /payments/orders/preview`, `POST /payments/orders`, `GET /payments/orders/:publicId`, `POST /payments/orders/:publicId/mock-confirm` | Totals, allocations, order status | Functional against a **simulated** gateway (§2.5) |
| 9 | Quick Hire hub | `employer/quickhire.tsx` (509) | Find workers near a live job | Pick a job, pick radius (5/10/25 km), launch wave | `/employer/post` | `GET /jobs/mine?limit=40`, `GET /quick-match/availability` | Available nearby, matching skills, currently working, potential matches, distance bands (**VERIFIED** type in file) | Functional (discovery only) |
| 10 | QuickMatch wave | `employer/quickmatch/[publicId].tsx` (660) | Launch the offer wave | Launch wave, review results | none | `POST /quick-match` | Wave result set | Functional |
| 11 | Candidates | `employer/candidates/[publicId].tsx` (297) | Browse scored candidates | Filter, invite/hire via queue | none | `GET /matching/jobs/:publicId/candidates` | Scored candidate list, distance band, reason codes | Functional |
| 12 | My workers | `employer/workers.tsx` (338) | Read-only crew directory | Switch job, view crew | none | `GET /jobs/mine?limit=40`, `GET /jobs/:publicId/crew` | Crew names + status per job | Functional (read-only) |
| 13 | Business profile | `employer/business.tsx` (295) | Edit organisation details | Edit org name/type/contact, open verification | `/employer/verify` | `GET /me`, `PATCH /me/org`, `GET /catalog` | Org fields | Functional |
| 14 | Verification | `employer/verify.tsx` (353) | MSME/Udyam + KYC status | Submit MSME number, open KYC | `/verify` (KYC), `/employer/profile` | `GET /employer/verification`, `POST /employer/verification/msme` | Verification states, blockers | Functional |
| 15 | Profile hub | `employer/profile.tsx` (992) | Account management | Language, notifications, switch role, sessions, logout, delete account, open workers/business/verify | `/prefs`, `/switch-role`, `/employer/business`, `/employer/verify`, `/employer/workers`, `/inbox`, `/worker`, `/login` | `GET /me`, `GET /auth/sessions`, `POST /auth/logout`, `GET /employer/verification`, `GET /notifications/unread-count`, `POST /me/role-change` | Profile, verification state, sessions | Functional |

### 1.2 Shared screens reachable from the employer side (7)

| Screen | File | Purpose | Endpoints | Status |
|---|---|---|---|---|
| Inbox | `app/inbox.tsx` (175) | Notification list | `GET /notifications`, `POST /notifications/read`, `GET /notifications/unread-count` | Functional |
| Notification prefs | `app/prefs.tsx` (210) | Notification + language prefs, delete account | `GET/PUT /me/notification-prefs`, `POST /me/delete-account` | Functional (**VERIFIED** route exists in `notifications.controller.ts`) |
| Switch role | `app/switch-role.tsx` (384) | Request worker↔employer switch | `GET /me/role-change`, `DELETE /me/role-change` | Functional |
| Supervisor home | `app/manager/index.tsx` (232) | Supervisor (venue manager) view: my jobs, roster, approve, proofs | `GET /manager/my-jobs`, `GET /jobs/:publicId/roster`, `POST /attendance/approve`, `GET /attendance/:recordId/proof` | Functional, **separate actor** (§6) |
| Event staff attendance | `app/event-attendance/[publicId].tsx` (347) | Worker-side event check-in | `GET /me/event-staff`, `/jobs/:publicId/event-attendance*` | Functional (worker-facing) |
| Job detail (worker view) | `app/job/[publicId].tsx` (1101) | Worker job detail + apply | `GET /jobs/:publicId`, `POST /applications`, `GET /applications` | Functional (not an employer screen) |
| Ratings | `app/rate.tsx` (351) | Rate the other party | `POST /ratings`, `GET /ratings/pending`, `GET /me/rating-summary` | Functional, **no employer entry point** (§8) |
| Complaints | `app/complaints.tsx` (313) | Raise/reply to complaints | `POST /complaints`, `GET /complaints`, `POST /complaints/:publicId/reply` | Functional, employer entry point exists but is not surfaced from employer nav (**ASSUMPTION** — no push from employer screens found) |

### 1.3 Duplicate or overlapping screens (VERIFIED by endpoint overlap)

| Overlap | Screens | Evidence |
|---|---|---|
| Employment totals repeated in three places | Jobs list cards, Employer Home live-jobs block, Payments ledger rows | All read `GET /jobs/mine` and show seats/applications/pay |
| Crew list in two places | `workers.tsx` (all jobs) and `queue/[publicId].tsx` crew tab (one job) | Both call `GET /jobs/:publicId/crew` |
| Earnings in two places | `payments.tsx` (per-job totals) and `earnings/[publicId].tsx` (rows) | Both call `GET /jobs/:publicId/earnings` |
| Candidate discovery in two places | `quickhire.tsx` (availability aggregates) and `candidates/[publicId].tsx` (scored persons) | `GET /quick-match/availability` vs `GET /matching/jobs/:id/candidates` |
| Verification reachable from four places | Home banner, Post form, Profile, Business | All read `GET /employer/verification` |
| Job creation entry in two places | Bottom-bar FAB and Home quick action both go to `post.tsx` | Both push `/employer/post` |

No screen is a placeholder: every screen above issues at least one real API call. Screens with the least independent behaviour are `workers.tsx` (read-only fan-out over jobs) and `quickhire.tsx` (chooser + aggregates that hands off to `quickmatch`).

---

## 2. Job lifecycle — what actually exists

### 2.1 Stage 1 — Job creation and publishing

| Item | Finding |
|---|---|
| Screens | `employer/post.tsx`, `employer/jobs.tsx` |
| Endpoints | `POST /jobs`, `PATCH /jobs/:publicId`, `POST /jobs/:publicId/publish`, `DELETE /jobs/:publicId`, `POST /jobs/:publicId/cancel` (**VERIFIED** route decorators) |
| Tables | `Job`, `JobWorkDay`, `JobSkill`, `JobWelfare`, `EmployerProfile`, `AuditLog` |
| Status transitions | `PUBLISH: DRAFT → OPEN` (actor EMPLOYER); `DELETE: DRAFT → DELETED`; `CANCEL: OPEN|HIRING|FILLED → CANCELLED` (EMPLOYER, ADMIN) — **VERIFIED** `jobs.domain.ts` RULES |
| Guards | Publish requires ≥1 welfare item (`JobWelfare` count), KYC `VERIFIED`, and MSME review via `employerVerification.canHire()` → else `KYC_REQUIRED`; cancel requires `crewHandlingConfirmed` |
| Permissions | `@Roles('employer')` on create/publish/cancel/delete/complete; PATCH and detail are auth-only |
| Incomplete | No duplicate/repeat-job action; no "save as template"; no bulk date pattern beyond derived work days (`MAX_DERIVED_DAYS`, `MAX_RANGE_DAYS` in `jobs.domain.ts`) |

### 2.2 Stage 2 — Applications, hiring, seat management

| Item | Finding |
|---|---|
| Screens | `employer/queue/[publicId].tsx`, `employer/candidates/[publicId].tsx` |
| Endpoints | `GET /jobs/:publicId/queue`, `POST /applications/:publicId/decision`, `POST /applications/bulk-decision`, `GET /jobs/:publicId/crew`, `GET /matching/jobs/:publicId/candidates`, `POST /quick-match`, `POST /quick-match/:publicId/respond` |
| Tables | `Application`, `CrewMember`, `Job`, `MatchLog`, `QuickMatchOffer` |
| Status transitions | Job: `FIRST_APPLICATION: OPEN → HIRING`; `STAFFED: OPEN|HIRING → FILLED` when `hiredCount >= headcountRequired`; `SHORTFALL: FILLED → HIRING`; `RELEASE_ALL: HIRING → OPEN` — **VERIFIED** (`statusAfterFirstApplication`, `statusAfterHire`, `statusAfterRelease`) |
| Application transitions | `shortlist: APPLIED|WAITLISTED`, `waitlist: APPLIED|SHORTLISTED`, `reject: APPLIED|WAITLISTED|SHORTLISTED`, `hire: APPLIED|WAITLISTED|SHORTLISTED`, `release: HIRED → CANCELLED` (crew → RELEASED, reason required), `withdraw: any live state by worker` — **VERIFIED** `ACTION_RULES` |
| Permissions | All decisions `@Roles('employer')`; bulk decision exists but the UI does not call it (**VERIFIED**: no `bulk-decision` usage in mobile) |
| Incomplete | Seat release exists in code and in the queue screen, but there is no "replace this worker" flow that targets a specific vacated seat |

### 2.3 Stage 3 — Attendance and shift management

| Item | Finding |
|---|---|
| Screens | `employer/attendance/[publicId].tsx`, `manager/index.tsx` (supervisor view) |
| Endpoints | `POST /jobs/:publicId/attendance/token`, `GET /attendance/today`, `POST /attendance/check`, `GET /jobs/:publicId/roster?date`, `POST /attendance/:recordId/correct`, `GET /attendance/:recordId/proof`, `POST /manager/invites` |
| Tables | `AttendanceRecord`, `JobWorkDay`, `CrewMember`, `JobManager`, `JobStaffAssignment` |
| Status transitions | `NOT_STARTED → CHECKED_IN → CHECKED_OUT → APPROVED`, plus `NO_SHOW`; auto no-show when `status = NOT_STARTED` and now ≥ shift end + cutoff (`noShowDue`) — **VERIFIED** `attendance.domain.ts` |
| Rules | Check-in/out window enforcement (`assertCheckInWindow`, `assertCheckOutWindow`), duplicate check-in rejected (`ATTENDANCE_DUPLICATE`), reverse check-in (`assertReverseCheckIn`) |
| Permissions | Owner employer **or** a supervisor with a `job_manager` row (no employer profile needed) — **VERIFIED** `approve()` and `managedJobIds()` |
| Incomplete | Manual no-show is not exposed as a labelled UI action (auto sweep only); incentive application exists for event staff (`event-staff/incentive/apply`) but the roster "apply incentive" path is only partly wired (**ASSUMPTION** from API surface) |

### 2.4 Stage 4 — Working-hour review and daily approval

| Item | Finding |
|---|---|
| Screens | `employer/attendance/[publicId].tsx` (approve section) |
| Endpoints | `POST /attendance/approve`, `POST /attendance/:recordId/correct` |
| Tables | `AttendanceRecord`, `AuditLog`, `ReferralReward` (side effect) |
| Rules | Only `CHECKED_OUT` records can be approved (`approveEligible` throws `STATE_INVALID` otherwise); batch must be non-empty and duplicate-free; proof photo required when `proofRequired()`; on approval a referral grant fires best-effort and a notification is enqueued |
| Permissions | Employer **or** supervisor (`MANAGER` actor recorded in audit) |
| Incomplete | Approval is per-day per-job only; there is **no cross-job "days waiting to be approved" list or count** — this is the main monitoring gap (§3, signal 4) |

### 2.5 Stage 5 — Earnings approval and payments

| Item | Finding |
|---|---|
| Screens | `employer/earnings/[publicId].tsx`, `employer/pay/[publicId].tsx`, `employer/payments.tsx` |
| Endpoints | `GET /jobs/:publicId/earnings`, `POST /earnings/approve`, `POST /earnings/mark-paid`, `GET /payments/orders/preview`, `POST /payments/orders`, `GET /payments/orders/:publicId`, `POST /payments/orders/:publicId/mock-confirm` |
| Tables | `Earning`, `PaymentTransaction`, `PaymentEarning`, `Payout`, `PayoutAttempt`, `LedgerEvent`, `LedgerEntry`, `IdempotencyKey`, `PlatformConfig` |
| Earning transitions | `PENDING → ELIGIBLE → APPROVED → PROCESSING → PAID`; also `ON_HOLD` (hold/release), `CANCELLED` (from PENDING), `FAILED` — **VERIFIED** `ACTION_RULES` in `payments.domain.ts` |
| Collection transitions | `CREATED → PENDING → PROCESSING → PAID → REFUNDED` with `FAILED/CANCELLED/EXPIRED` branches — **VERIFIED** `COLLECTION_RULES` |
| Payout transitions | `PENDING → PROCESSING → PAID`, `FAILED` retryable, `REVERSED`; `PAID` is terminal, no clawback — **VERIFIED** `PAYOUT_RULES` |
| Pricing | Earnings priced at job completion from approved days/minutes under the current commission policy version (`commissionRateBp`, `commissionPolicyVersion`), fails closed if policy invalid (`finalizeJobEarnings`) |
| Payments safety | `POST /payments/orders` requires an `Idempotency-Key` of ≥8 chars, refuses a second active order per job, refuses unless the job is `COMPLETED`, refuses if already paid; webhook verifies amount (`AMOUNT_MISMATCH`); refunds are durable-first and reconciled |
| Gateway | Phase-1 orchestration is a **simulated** gateway: `mockConfirm` is only enabled when `payments.mockEnabled === true`; a production adapter is present as a port (`payment-gateway.port.ts`, `adapters/`) but no live provider is proven wired (**VERIFIED** for the flag; **ASSUMPTION** for production adapter readiness) |
| Permissions | `POST /earnings/approve` and `POST /earnings/mark-paid` are employer-only (require `EmployerProfile`); supervisors cannot touch money |
| Incomplete | No employer-visible list of payment orders (pending/failed) across jobs; no UI to retry a failed collection (admin-side only); `mark-paid` requires a manual reference ≥6 chars — the "paid outside the app" path |

### 2.6 Stage 6 — Business and account management

| Item | Finding |
|---|---|
| Screens | `employer/business.tsx`, `employer/verify.tsx`, `employer/profile.tsx`, `app/prefs.tsx`, `app/switch-role.tsx`, `app/inbox.tsx` |
| Endpoints | `GET /me`, `PATCH /me/org`, `GET /employer/verification`, `POST /employer/verification/msme`, `GET /kyc`, `POST /kyc/submit`, `GET /auth/sessions`, `POST /auth/logout`, `POST /me/role-change`, `GET/PUT /me/notification-prefs`, `POST /me/delete-account`, `GET /notifications` |
| Tables | `Account`, `EmployerProfile`, `EmployerVerification`, `KycSubmission`, `KycDocument`, `Session`, `NotificationPref`, `RoleChangeRequest`, `AuditLog` |
| Rules | Publishing requires KYC `VERIFIED` **and** MSME `canHire()` — signup and browsing stay open, only publishing is gated (**VERIFIED** `publish()`) |
| Permissions | All self-service, scoped to the signed-in account |
| Incomplete | No org logo/photo upload on the employer side (`POST /me/photo` exists, unused by employer screens — **ASSUMPTION**); no team/multi-user employer account (one `EmployerProfile` per `Account`) |

---

## 3. Seven monitoring signals — backend readiness

The summary endpoint `GET /jobs/mine/summary` (**VERIFIED**, `jobs.service.ts → employerSummary`) already returns four of the seven signals in one call. It is employer-scoped, counts only `OPEN|HIRING|FILLED|IN_PROGRESS` jobs, and matches "today" in IST.

| # | Signal | Data source | Endpoint | Logic (verified) | On Home today? |
|---|---|---|---|---|---|
| 1 | Unfilled seats per job | `Job.headcountRequired`, `Job.hiredCount` | `GET /jobs/mine/summary` (aggregate `openSeats`), `GET /jobs/mine` (per job) | `Σ max(0, required − hired)` over live jobs | **Yes** — no new API |
| 2 | Applications awaiting a decision | `Job.applicationCount` | `GET /jobs/mine/summary` (`applicationsWaiting`), `GET /jobs/mine` per job | Sum of the denormalised counter over live jobs | **Yes**, with one caveat: the counter's exact definition (live vs all-ever applications) was not proven in this pass — **ASSUMPTION** that it excludes withdrawn/rejected; confirm before it becomes a "waiting on you" claim |
| 3 | Attendance shortage / absentees | `AttendanceRecord.status` per worker per `JobWorkDay` (today) | `GET /jobs/mine/summary` | Present = `CHECKED_IN|CHECKED_OUT|APPROVED`; everything else counted absent, with worker names grouped per job | **Yes** — includes a name list per job |
| 4 | Completed shifts awaiting daily approval | `AttendanceRecord.status = CHECKED_OUT` | none (only per-job `GET /jobs/:publicId/roster?date`) | Per-job read; no aggregate anywhere | **No** — would need N calls (one per live job per day) or a new aggregate field |
| 5 | Earnings awaiting approval | `Earning.status = ELIGIBLE` | `GET /jobs/mine/summary` (`earningsReadyToApprove.paise`, `.count`) | `Σ (amountPaise + adjustmentPaise)` over ELIGIBLE earnings of live jobs | **Yes** — no new API |
| 6 | Pending / processing / paid / failed payments | `Earning.status`, `PaymentTransaction.status`, `Payout.status` | `GET /jobs/:publicId/earnings` (per job), `GET /payments/orders/:publicId` (by order id) | Earnings carry `PROCESSING/PAID/FAILED`; order states exist but the job does not surface an order id to the app | **Partly** — per job only; no cross-job employer view of payment orders |
| 7 | Jobs past their end date still `IN_PROGRESS` | `Job.status`, `Job.endsOn` | `GET /jobs/mine` | Client-side filter: `status === 'IN_PROGRESS' && endsOn < today` | **Yes** — no new API; but nothing currently computes or shows it |

### Missing backend work, precisely

| Gap | What is missing | Minimal change (not part of this audit) |
|---|---|---|
| Signal 4 | A count of `CHECKED_OUT` records across the hirer's live jobs | Add `approvalsPending: { count, days: [{jobPublicId, date, count}] }` to `employerSummary` — additive, no migration |
| Signal 6 | Employer-facing payment state per job | Add `paymentState` per job (latest `PaymentTransaction` status + `publicId`) to `GET /jobs/mine` or a `payments/orders?jobPublicId=` list — one extra select, no migration |
| Signals 2 (exactness) | Definition of `applicationCount` | Confirm counter semantics; no schema change |
| All 7 | Nothing pushes; the app must still be opened | Out of scope for UI; notifications table exists and emits `ATTENDANCE_APPROVED`, `PAYMENT_APPROVED`, etc. |

---

## 4. Single-job management — current journey

### 4.1 The journey as it exists today (each arrow = a screen change)

```
Jobs list ──tap card──▶ Applications queue ──hire/shortlist──▶ (same screen, crew tab)
    │
    └──"Attendance" chip──▶ Roster screen (token, check, correct, approve, supervisor, complete)
    │
    └──"Pay" chip──▶ Earnings screen ──▶ Pay screen (preview → order → simulate)
```

**Verified separations:** five distinct routes carry one job's life: `/employer/jobs` → `/employer/queue/:id` → `/employer/attendance/:id` → `/employer/earnings/:id` → `/employer/pay/:id`. Each route re-fetches the job; none carries stage context forward, and each is reachable only from the list (or from the previous screen).

### 4.2 What each stage would lose if consolidated

| Stage | Currently only available in | Consolidation risk |
|---|---|---|
| Applicant decisions + scoring detail | `queue/[publicId].tsx` | High — 802 lines of decision state, bulk selection, seat/crew tabs; keep as a detail view and link from the job screen |
| Roster, QR, manual check, proof, supervisor, completion | `attendance/[publicId].tsx` | High — the single densest screen; contains 9 endpoint families. Keep as a detail view |
| Earnings rows + approve | `earnings/[publicId].tsx` | Medium — could become a section of the job screen, but the approve-all confirmation and money totals must survive verbatim |
| Payment collection | `pay/[publicId].tsx` | High — financial, idempotency-keyed, mock-confirm; must keep its own confirmation surface |
| Candidates discovery | `candidates/[publicId].tsx` + `quickhire` | Low — can become a sheet/section |

**Conclusion (VERIFIED against the above):** a single job screen can own *navigation and status* — the job header, its stage timeline, the count on each stage, and the one next action — while the four heavy screens remain as detail views reached from that timeline. Consolidating the *code* of queue/attendance/pay into one file would risk the financial and audit paths; consolidating the *journey* is what removes the complexity.

### 4.3 Recommended shape of the single job view (design input, not a decision)

Job header (title, dates, pay, status) → stage timeline with a live count per stage:

`Applicants 6 → Crew 3/4 → Today 2 checked-in, 1 absent → Approve 0 days waiting → Pay ₹4,500 approved, ₹0 paid → Complete`

Only the stage that needs action is expanded; every other stage is one tap to its existing screen.

---

## 5. Quick Hire and special operations

| Feature | Implementation status | Evidence / limitation |
|---|---|---|
| Quick Hire hub | Functional | `employer/quickhire.tsx` uses `GET /jobs/mine` + `GET /quick-match/availability`; radar is decoration — the API returns **counts and distance bands only**, never coordinates |
| Worker discovery by location | Functional | `matching.service.candidates()` and `launchInner()` score `workerProfile` rows with haversine over `Area.lat/lng`, city fallback when coordinates are missing, pool capped at `take: 500` |
| Worker invitations (wave) | Functional, send-only | `POST /quick-match` creates `QuickMatchOffer` rows; `GET /quick-match` is **worker-side** (own offers) and `POST /quick-match/:publicId/respond` is worker-only → **the hirer has no screen showing who was invited or who declined** |
| Seat release and replacement | Functional (release), no replacement flow | `decision action = release` (`HIRED → CANCELLED`, crew `RELEASED`, reason required) is called from the queue screen; no "replace this vacancy" wizard |
| Shortlisting and waitlisting | Functional | `ACTION_RULES` verified; queue screen sends `shortlist`, `waitlist`, `reject`, `hire` |
| Supervisor invitations | Functional | `POST /manager/invites`, revoke via `DELETE /manager/invites/:publicId`; supervisor then uses `manager/index.tsx` with `GET /manager/my-jobs` and can approve attendance (not money) |
| Incentives | Partial | Event-staff path verified (`POST /jobs/:publicId/event-staff/incentive/apply`, plus worker-side incentive view); roster-level "apply incentive to a worker's day" is not clearly exposed (**ASSUMPTION**) |
| Manual attendance correction | Functional | `POST /attendance/:recordId/correct` with `assertCorrect` rules; UI action exists in roster screen |
| No-show handling | Partial | Automatic: `noShowDue()` sweep marks `NO_SHOW` after shift end + cutoff; `attendance.sweep()` exists. Manual no-show by the hirer is not a labelled action (**ASSUMPTION**) |

---

## 6. Roles and permissions

### 6.1 Actual roles

| Role | Where it lives | Notes |
|---|---|---|
| `worker` | `Account.role` | Token claim; worker screens |
| `employer` | `Account.role` + `EmployerProfile` row | All money and publishing rights |
| `admin` | `Account.role` | Console; payouts retry/reverse/fail, complaints, KYC/MSME decisions, reinstate |
| **Supervisor / venue manager** | **Not a role.** A `JobManager` row joining an account to a job | **VERIFIED**: guards only know `worker|employer|admin`; `approve()` resolves manager rights through `managedJobIds()` and records actor as `MANAGER` |
| Event staff | `JobStaffAssignment` rows | Assigned workers with event check-in + incentive powers |

### 6.2 Who can do what (verified from route decorators + service bodies)

| Action | Employer | Supervisor | Worker | Admin |
|---|---|---|---|---|
| Publish a job | Yes (`@Roles('employer')`, needs KYC + MSME + ≥1 welfare) | No | No | No |
| Hire / shortlist / waitlist / reject | Yes (`decision`, `bulk-decision` employer-only) | No | No | No |
| Modify roster (check in/out, correct) | Yes | Yes, for managed jobs only | Own check-in via QR/token | No |
| Approve working hours | Yes | **Yes** (managed jobs) | No | No |
| Approve earnings | **Yes only** (requires `EmployerProfile`) | No | No | No (admin uses payout tools, not earning approval) |
| Initiate payment / collect money | **Yes only**, order requires job `COMPLETED` + `Idempotency-Key` ≥8 chars | No | No | Retry/reverse/fail payouts only |
| Complete a job | Yes (`IN_PROGRESS → COMPLETED`, guard `attendanceResolved`) | No | No | No |
| Close a job | Yes/System (`COMPLETED → CLOSED`, guard `earningsSettled`) | No | No | No |

### 6.3 Existing financial safety controls (all verified)

1. State walls before side effects: `assertEarningAction` runs before reconciliation, so a `PENDING` earning can never pay.
2. Idempotency keys on every money-moving or state-changing POST (`earnings/approve`, `earnings/mark-paid`, `payments/orders`, `quick-match`, application decisions) via `IdempotencyKey`.
3. Order uniqueness: one active collection per job; a paid job refuses a second collection.
4. Webhook amount verification (`AMOUNT_MISMATCH`) and provider/event de-duplication (`PaymentWebhookEvent`).
5. Durable-first refunds and payouts, with reconcile-before-retry (`SERVICE_UNAVAILABLE` when outcome unknown).
6. Ledger shadow entries (`LedgerEvent`, `LedgerEntry`, `LedgerIntegrityRun`) and commission policy versioning per earning.
7. `AuditLog` rows on publish, approve, earnings approval, cancellations, and discipline outcomes.

**Implication for the redesign:** any consolidation must preserve the confirmation surface and the idempotency key on these calls. A single "Pay" button inside a job timeline that fires `POST /payments/orders` without its own confirm step would be a regression, not a simplification.

---

## 7. Navigation

### 7.1 Current bottom navigation (`components/TabBar.tsx`, VERIFIED)

| Slot | Host (employer) | Route |
|---|---|---|
| 1 | Home | `/employer` |
| 2 | Jobs | `/employer/jobs` |
| 3 | ＋ (centre FAB, no text label) | `/employer/post` |
| 4 | Payments | `/employer/payments` |
| 5 | Profile | `/employer/profile` |

The bar is role-aware (`worker` gets Home · Explore · Work · Earnings · Profile). Tabs use `router.navigate`, never `push`, so tabs cannot stack.

### 7.2 Hierarchy today

```
/employer (Home)
├── /employer/jobs ──▶ /employer/queue/:id ──▶ /employer/candidates/:id
│                 ├──▶ /employer/attendance/:id
│                 ├──▶ /employer/earnings/:id ──▶ /employer/pay/:id
│                 └──▶ /employer/post
├── /employer/payments ──▶ /employer/earnings/:id ──▶ /employer/pay/:id
├── /employer/quickhire ──▶ /employer/quickmatch/:id
├── /employer/workers
├── /employer/business ──▶ /employer/verify ──▶ /verify (KYC)
├── /employer/profile ──▶ {business, verify, workers, payments, inbox, prefs, switch-role, login}
└── /inbox ──▶ /prefs
```

### 7.3 Mapping to the proposed structure

| Existing screen | Proposed section | Proposed destination | Recommended treatment |
|---|---|---|---|
| `employer/index.tsx` | Home | Rebuilt Home: alerts + today | Rewrite body, keep route |
| `employer/jobs.tsx` | Jobs | Jobs list | Keep, keep grouping, keep inline per-job signals |
| `employer/queue/[publicId].tsx` | Jobs | Job screen → Applicants | Keep as detail view; link from job screen |
| `employer/attendance/[publicId].tsx` | Jobs | Job screen → Today / Approve | Keep as detail view (do not merge code) |
| `employer/earnings/[publicId].tsx` | Jobs | Job screen → Pay (approval) | Keep; safe to fold as a section later |
| `employer/pay/[publicId].tsx` | Jobs | Job screen → Pay (collection) | Keep as its own screen; financial |
| `employer/candidates/[publicId].tsx` | Jobs | Job screen → Find people | Keep; may become a sheet |
| `employer/quickhire.tsx` | Jobs | Job screen → Find people (location) | Keep; reachable from job, not from nav |
| `employer/quickmatch/[publicId].tsx` | Jobs | Job screen → Find people (wave) | Keep |
| `employer/workers.tsx` | Profile | Profile → My crew | Keep as secondary view |
| `employer/payments.tsx` | Home / Jobs | Home money line + Jobs pay stage | Keep as detail; stop being a nav tab |
| `employer/business.tsx` | Profile | Profile → Business details | Keep |
| `employer/verify.tsx` | Profile | Profile → Verification | Keep |
| `employer/profile.tsx` | Profile | Profile hub | Keep, trim |
| `inbox.tsx` | Home | Home bell | Keep as detail |
| `prefs.tsx` | Profile | Profile → Notifications & language | Keep |
| `switch-role.tsx` | Profile | Profile → Switch to worker | Keep |
| `manager/index.tsx` | (separate actor) | Unchanged supervisor entry | **Must keep working**: no employer profile exists for this actor |
| `complaints.tsx` | Profile | Profile → Support | Add entry point (capability exists) |
| `rate.tsx` | Jobs | Job screen → Rate the crew | Add entry point (capability exists) |

**Rule applied:** no screen is deleted. Screens that lose a nav slot remain reachable from the section that owns their work.

---

## 8. Missing or incomplete functionality (consolidated list)

| # | Gap | Verified basis |
|---|---|---|
| 1 | Home cannot show "days waiting for approval" (signal 4) | No aggregate endpoint; only per-job roster |
| 2 | Home cannot show payment states across jobs (signal 6) | No employer payment-order list; order id not surfaced on the job |
| 3 | `applicationCount` semantics unproven | Counter field only; definition not proven |
| 4 | Bulk decisions unused by the app | `POST /applications/bulk-decision` exists, zero mobile callers |
| 5 | Wave results invisible to the hirer | `GET /quick-match` is worker-scoped |
| 6 | No "replace this vacancy" flow | `release` exists; no targeted replacement |
| 7 | Manual no-show not surfaced | Auto sweep only (`noShowDue`) |
| 8 | Employer cannot rate the crew from any employer screen | `POST /ratings` allows employer; only `rate.tsx` (worker flow) exists |
| 9 | Employer complaint entry not surfaced | `POST /complaints` allows employer; no employer-side push to `complaints.tsx` (**ASSUMPTION**) |
| 10 | No repeat/rehire a past crew | No endpoint; workers list is read-only |
| 11 | Live payment gateway unproven | `mockConfirm` behind `payments.mockEnabled`; adapter is a port only |
| 12 | No employer logo/branding upload | `POST /me/photo` exists, unused by employer screens (**ASSUMPTION**) |
| 13 | Jobs list loads first page only | `limit=40`, `meta.next` intentionally not surfaced |

---

## 9. Recommended screen consolidation

Three tabs and one job view, built from the verified capability set above:

1. **Home — "what needs you now."** Rendered from exactly: `GET /jobs/mine/summary` (signals 1, 2, 3, 5), plus clientside derivations from `GET /jobs/mine` (signal 7), plus the new `approvalsPending` field when available (signal 4). Each row is a tappable alert that deep-links into the job stage that resolves it. Home renders **no** job list of its own — the Jobs tab is the single list.
2. **Jobs — the list, then one job screen.** The list keeps today's grouping and inline per-job signals. Tapping a job opens the stage timeline of §4.3; the four heavy screens stay as detail views behind it.
3. **Profile — everything rare.** Business details, verification, crew, notification prefs, language, switch role, support, sessions, logout. Payments ledger becomes a detail screen reached from Home's money line and from the job's pay stage.
4. **＋ — create a job.** Unchanged route, no label.

Explicitly rejected: merging the code of queue/attendance/pay into one file (financial surface + audit paths + 2384 lines of stateful logic), and deleting any screen (nothing here is dead).

---

## 10. Risks and dependencies for the redesign

| # | Risk | Why it matters | Mitigation |
|---|---|---|---|
| 1 | Home becomes a second jobs list | Two sources of truth for the same numbers; they will drift | Home shows alerts only; Jobs owns the list (§9) |
| 2 | Signal 4/6 need backend additions | Home cannot honestly claim them today | Additive fields on `employerSummary`; do not fake from client-side guesses |
| 3 | Supervisor accounts have no `EmployerProfile` | A consolidated employer job screen can 403 for the manager actor | Job screen must resolve "owner vs manager" exactly like `attendance.approve()` does |
| 4 | Financial actions are idempotency-keyed and confirm-gated | A "one-tap pay" in a timeline would bypass both | Keep `pay/[publicId].tsx` as the only money path; job screen links to it |
| 5 | Deep links and route names are used across the app | Renaming routes breaks pushes and notifications | Keep every existing route path; change only the nav slots and screen composition |
| 6 | Three locales (en/hi/ta) carry every string | New Home copy must land in `i18n/strings.ts`, `hi.ts`, `ta.ts` or the app shows English in Tamil | Add keys in all three; the i18n layer is typed |
| 7 | `applicationCount` semantics | "Waiting on you" would overstate work if it counts rejects | Confirm definition before showing the word "waiting" |
| 8 | Payments are simulated (`payments.mockEnabled`) | UI that says "paid" is only true inside the simulation | Keep the existing copy distinction; do not add "money received" claims |
| 9 | Test suite | 99 mobile tests currently pass; backend has its own suites | Consolidation must keep them green; screens that only move still need their route names |
| 10 | Existing uncommitted work in the tree | The employer screens were already modified in this session | Redesign should start from a clean commit of the current state |

---

## Appendix A — API surface used by employer screens (verified)

```
JOBS         POST /jobs · PATCH /jobs/:id · GET /jobs/mine · GET /jobs/mine/summary
             POST /jobs/:id/publish · POST /jobs/:id/cancel · POST /jobs/:id/complete
             DELETE /jobs/:id · GET /jobs · GET /jobs/:id · POST /jobs/expire-sweep
APPLICATIONS GET /jobs/:id/queue · POST /applications/:id/decision · POST /applications/bulk-decision
             GET /jobs/:id/crew · GET /applications
ATTENDANCE   POST /jobs/:id/attendance/token · GET /attendance/today · POST /attendance/check
             GET /jobs/:id/roster · POST /attendance/approve · POST /attendance/:rec/correct
             POST|GET /attendance/:rec/proof
EARNINGS     GET /jobs/:id/earnings · POST /earnings/approve · POST /earnings/mark-paid
PAYMENTS     GET /payments/orders/preview · POST /payments/orders
             GET /payments/orders/:id · POST /payments/orders/:id/mock-confirm
             POST /payments/webhook/:provider
MATCHING     GET /matching/jobs/:id/candidates · POST /quick-match
             GET /quick-match/availability · GET /quick-match · POST /quick-match/:id/respond
SUPERVISION  POST /manager/invites · GET /manager/my-jobs · DELETE /manager/invites/:id
EVENT STAFF  GET|POST|DELETE /jobs/:id/event-staff · POST /jobs/:id/event-staff/incentive/apply
VERIFICATION POST /employer/verification/msme · GET /employer/verification
PROFILE      GET /me · PATCH /me · PATCH /me/org · POST /me/onboarding · POST /me/photo
             POST /me/delete-account · POST|GET|DELETE /me/role-change
KYC          GET /kyc · POST /kyc · POST /kyc/documents/upload-ticket · POST /kyc/submit
NOTIFICATIONS GET /notifications · GET /notifications/unread-count · POST /notifications/read
             GET|PUT /me/notification-prefs
RATINGS      POST /ratings · GET /ratings/pending · GET /me/rating-summary · GET /ratings
COMPLAINTS   POST /complaints · GET /complaints · POST /complaints/:id/reply
```

## Appendix B — Database tables behind the lifecycle (Prisma schema, 61 models)

| Stage | Tables |
|---|---|
| Identity / org | `Account`, `EmployerProfile`, `EmployerVerification`, `KycSubmission`, `KycDocument`, `KycConsent`, `Session`, `RoleChangeRequest` |
| Job | `Job`, `JobWorkDay`, `JobSkill`, `JobWelfare`, `Area`, `JobCategory`, `Skill`, `WelfareItem` |
| Hiring | `Application`, `QuickMatchOffer`, `CrewMember`, `MatchLog` |
| Shift | `JobWorkDay`, `AttendanceRecord`, `JobManager`, `JobStaffAssignment`, `DocumentAccessLog` (proof access) |
| Money | `Earning`, `PaymentTransaction`, `PaymentEarning`, `Payout`, `PayoutAttempt`, `PaymentWebhookEvent`, `PaymentRefund`, `PaymentRefundAttempt`, `PayoutJob`, `PayoutDayTotal`, `FinancialAdjustment`, `FinancialPeriod`, `ProviderSettlement`, `ProviderSettlementItem` |
| Ledger / control | `LedgerEvent`, `LedgerEntry`, `LedgerIntegrityRun`, `IdempotencyKey`, `AuditLog`, `OpsRunLock`, `OpsAlert`, `PlatformConfig` |
| After job | `Rating`, `Complaint`, `ComplaintEvent`, `ReferralReward` |
| Comms | `Notification`, `NotificationPref`, `NotificationOutbox`, `NotificationDelivery`, `PushToken`, `SmsLog`, `OtpChallenge` |

## Appendix C — Status vocabularies (verbatim from schema CHECK comments)

```
Job                 DRAFT | OPEN | HIRING | FILLED | IN_PROGRESS | COMPLETED | CLOSED | CANCELLED | EXPIRED
Application         APPLIED | SHORTLISTED | WAITLISTED | HIRED | REJECTED | WITHDRAWN | CANCELLED | EXPIRED
CrewMember          ACTIVE | COMPLETED | RELEASED | NO_SHOW
AttendanceRecord    NOT_STARTED | CHECKED_IN | CHECKED_OUT | APPROVED | NO_SHOW
Earning             PENDING | ELIGIBLE | APPROVED | PROCESSING | PAID | FAILED | ON_HOLD | CANCELLED
PaymentTransaction  CREATED | PENDING | PROCESSING | PAID | FAILED | CANCELLED | EXPIRED | REFUNDED
Payout              PENDING | PROCESSING | PAID | FAILED | REVERSED
QuickMatchOffer     PENDING | ACCEPTED | DECLINED | EXPIRED | CANCELLED
```

## Appendix D — What was NOT verified in this pass

1. Exact definition of `Job.applicationCount` (denormalised counter; increment/decrement sites not traced).
2. Whether a production payment gateway adapter is complete, or only the port + mock adapter.
3. Whether any employer screenshot-bound action (incentive on a normal roster, manual no-show) exists behind a label this audit did not read.
4. Whether the `POST /jobs/expire-sweep` endpoint is scheduled anywhere (it is exposed; the scheduler was not inspected).
5. Notification delivery actually reaching devices (outbox and push tokens exist; delivery was not exercised).
