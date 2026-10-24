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
