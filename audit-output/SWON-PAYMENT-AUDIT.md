# SWON — Complete Payment & Money Flow Audit

**Repository:** `WorkBridge/` · **Product:** SWON · **Audit date:** 2026-10-19
**Auditor role:** fintech software architect / payment-integration auditor / backend security engineer
**Mode:** READ-ONLY discovery. No code, schema, migration, configuration or database was modified; no transactions were initiated. This report is the only artefact produced.

**Status labels used:** IMPLEMENTED AND VERIFIED IN CODE · PARTIALLY IMPLEMENTED · CONFIGURED BUT NOT VERIFIED · MOCKED OR SIMULATED · NOT IMPLEMENTED · UNVERIFIED

---

## 1. Executive summary

**SWON has no payment gateway and no money movement. It has a record-only earnings ledger.**

The platform computes what a worker is owed from approved attendance, lets the employer approve that amount, and lets the employer record an offline payout (bank/UPI/cash reference) with exact server-side reconciliation. No money is charged, held, split, routed, settled, refunded or paid out by the software.

Concretely, verified in code:

- **No payment provider is integrated.** Zero occurrences of Razorpay, Cashfree, PhonePe, Paytm, Stripe, PayU, Instamojo, `order_id`, `payment_id`, `transfer_id`, `payout_id`, `refund_id`, or any webhook handler in application source (`Backend/src`, `Mobile App/src`, `Admin/src`, `packages/contracts/src`). The only matches were unrelated words (`REFUNDED` as a generic UI status colour, `reference` as a free-text field).
- **No payment environment variables exist** — no gateway keys, merchant IDs, webhook secrets, UPI/bank/IFSC settings in `Backend/.env.example` or `Mobile App/.env.example`.
- **No money is held.** There is no escrow, no wallet, no balance, no ledger of debits/credits, no merchant account concept in code.
- **No commission and no taxes.** `Backend/src/payments/payments.domain.ts:5` and `packages/contracts/src/payments.ts:12-14` state explicitly: "NO gateway, no platform fees".
- **No payout/transfer API.** Workers cannot withdraw. No bank account or UPI ID is collected or stored anywhere.
- **No refunds, reversals, settlement, or reconciliation with any provider.**

What *is* strong and verified: money is stored as **integer paise (BigInt)**, amounts are **locked** at approval, mark-paid requires **exact reconciliation** (client total must equal server locked amounts, else `409 AMOUNT_MISMATCH`), every money write requires an **Idempotency-Key** with request-hash reuse detection, `PAID` is code-guarded immutable, money events write **audit rows**, and a per-event **attendance-manager incentive** can add a bonus to a worker's earning (the only earning-adjustment writer).

**Bottom line:** employers pay workers *outside* the app; SWON currently records that it happened. Any statement that "SWON handles payments" means bookkeeping, not funds. Production real-money launch requires a provider integration, custody/settlement design, KYC/beneficiary data, payout rails and compliance work — none of which exist today.

---

## 2. Current payment provider(s) and exact integration status

| Provider | Present in code? | Integration status |
|---|---|---|
| Razorpay (+ Route / linked accounts) | No | **NOT IMPLEMENTED** |
| Cashfree | No | **NOT IMPLEMENTED** |
| PhonePe | No | **NOT IMPLEMENTED** |
| Paytm | No | **NOT IMPLEMENTED** |
| Stripe | No | **NOT IMPLEMENTED** |
| PayU / Instamojo | No | **NOT IMPLEMENTED** |
| Any UPI / cards / net-banking / wallet rail | No | **NOT IMPLEMENTED** |
| Bank/UTR reference (free text only) | Yes, as a string | **IMPLEMENTED AND VERIFIED IN CODE** (as a *record field*, not a rail) |

**Evidence**

- Repo-wide source search for `razorpay|cashfree|phonepe|paytm|stripe|webhook|refund|escrow|settlement|ifsc|upi` in `Backend/src`, `Mobile App/src`, `Admin/src` returned **2 matches**, neither a provider: `Admin/src/ui.tsx:71` and `Admin/src/theme.ts:95` (a `REFUNDED` entry in a generic status→colour map, never emitted by any code path — verified by searching for writers of `REFUNDED`, none exist).
- `Backend/src/payments/payments.service.ts:16` — "H9 payments — record-only ledger (§36a #6): NO gateway in V1, no platform fees."
- `packages/contracts/src/payments.ts:63` — `reference: z.string().min(6).max(64), // UTR / bank ref / "cash"`.
- `Backend/.env.example` contains only `NODE_ENV, PORT, CORS_ORIGINS, DATABASE_URL, JWT_ACCESS_SECRET, OTP_SIM, KYC_ID_SECRET, ADMIN_PHONES, ATTENDANCE_TOKEN_SECRET`. No payment variables.
- No payment module provider/factory (compare `SMS_PORT`/`MSG91_VERIFIER` dependency-injection tokens used for OTP): `payments.module.ts` wires only `PaymentsService` + `PrismaService` + dispatcher. There is not even a stubbed `PAYMENT_GATEWAY` port.

**Verification required to change any of this:** a provider account and a merchant/linked-account decision — neither exists in the repo.

---

## 3. Employer-to-platform payment journey (Question A)

### 3.1 When does an employer have to pay?

**Never, as a precondition of anything.** There is no payment gate on posting a job, publishing, applying, accepting an offer, hiring, or attendance.

Verified absence: `jobs.service.ts` (`create`/`publish`), `applications.service.ts` (`apply`/`decide`/`bulk`), and `matching.service.ts` (`launch`/`respond`) contain no payment, balance or charge check. The only gates are KYC (`KYC_REQUIRED`) and job state.

The **only** money-related action an employer can take is *recording* a payout after the work is done and approved:

```
hire → attendance check-in/out → employer approves attendance
     → job COMPLETED → earnings PENDING→ELIGIBLE (amount computed)
     → employer POST /earnings/approve → APPROVED (amount LOCKED)
     → employer POST /earnings/mark-paid → records PaymentTransaction (status PAID)
```

### 3.2 Charged per worker / hour / shift / job?

There is **no charge**. The amount *recorded as owed* is **per (job, worker)** — one `Earning` row per pair (`schema.prisma`: `@@unique([jobId, workerProfileId])` on `Earning`), computed from the job's pay terms and that worker's approved attendance.

### 3.3 Where is the amount calculated?

**Backend**, in a pure function: `Backend/src/payments/payments.domain.ts:39-55` `computeEarningAmount(payType, ratePaise, {approvedDays, approvedMinutes})`:

```
DAY   : ratePaise × approvedDays
HOUR  : (ratePaise × approvedMinutes) / 60     // BigInt integer division (floors)
TOTAL : ratePaise
default / zero approved work : 0n
```

Inputs: `Job.payType` and `Job.payAmountPaise` (paise, BigInt) from the database; `approvedDays`/`approvedMinutes` from `AttendanceRecord` rows with `status='APPROVED'`. Called by `PaymentsService.finalizeJobEarnings` (`payments.service.ts:374-410`) when the employer completes the job (`jobs.service.ts:597` `complete`). The mobile app never computes the payable amount.

### 3.4 Which component creates the payment order/transaction?

There is **no order**. `PaymentsService.markPaid` (`payments.service.ts:243-367`) creates a `PaymentTransaction` row with `status: 'PAID'` (`:298-308`) plus `PaymentEarning` links (`:309-315`) and flips earnings to `PAID` (`:316-319`) — all inside one `prisma.$transaction`.

### 3.5 Payment methods supported

**None in-app.** The only input is a free-text `reference` (6–64 chars; placeholder "UPI ref / cheque no. / note" — `Mobile App/src/app/employer/earnings/[publicId].tsx:211`). No UPI intent, no card form, no net-banking redirect, no hosted checkout, no payment link, no QR-to-pay.

### 3.6 SDK / hosted checkout / payment link / custom UI?

**Custom recording form only.** `Mobile App/src/app/employer/earnings/[publicId].tsx` collects a reference and (optionally) an evidence ticket, then calls `paymentsApi.markPaid` (`Mobile App/src/api/attendance.ts:135`). No gateway SDK is a dependency (`Mobile App/package.json`).

### 3.7 How is payment success verified?

**It is not.** There is no provider to verify against — no signature check, no provider API query, and no trust of a client success flag (because no checkout exists). The server performs an *internal consistency* check only: `payments.domain.ts:73-83` `reconciles(lockedAmounts, totalPaise, currency, job.currency)` must be exactly true, else `409 AMOUNT_MISMATCH` (`payments.service.ts:280-285`). The employer's claim that they paid is accepted after that check.

### 3.8 Are orders/payments persisted?

Yes, internally: `PaymentTransaction` (+ `PaymentEarning` links) and the `Earning.status` change. No provider IDs are stored (no `order_id`/`payment_id` columns exist).

### 3.9 Can an employer be charged twice?

No real charge exists, so no double charge in money terms. **Double *recording* is prevented** by two mechanisms:

1. **Idempotency** — `markPaid` wraps the command in `withIdempotency(..., route: 'POST /earnings/mark-paid')` (`payments.service.ts:251-254`); a replayed key with the same payload returns the stored response; a reused key with a different payload → `409 IDEMPOTENCY_KEY_REUSED`.
2. **`PAID` immutability** — `assertEarningAction('pay', status)` (`payments.domain.ts:20`, `:27-33`) rejects anything not `APPROVED`/`PROCESSING`, so an already-`PAID` earning cannot be paid again (`payments.service.ts:271`, `:295-297`).

**Residual concurrency risk (see §8.6):** the in-transaction re-read is a plain `findMany` without `SELECT … FOR UPDATE`, unlike the hire path which explicitly row-locks (`applications.service.ts:181-200`). Two simultaneous `mark-paid` calls with **different** Idempotency-Keys could, in principle, both pass the status wall and create two `PaymentTransaction` rows for the same earnings. The code comment at `payments.service.ts:289-291` asserts protection "even against a racing second request with a different key", but no lock enforces this. **Status: UNVERIFIED — needs a concurrency test**; recommended fix is `FOR UPDATE` on the earning rows (or a unique constraint preventing two transactions per earning).

### 3.10 Pending / failed / expired / cancelled / connectivity loss

| Case | Behaviour |
|---|---|
| Payment "pending" | **Not modelled.** Only `Earning.status` has pre-payment states. `PaymentTransaction.status` defaults to `PROCESSING` in schema but the only writer sets `'PAID'` — **`PROCESSING` and `FAILED` are never written** (verified: only writer is `payments.service.ts:298`). |
| Payment "fails" | **No handling.** An offline transfer that fails is invisible to the system. |
| Payment "expires" | **Not applicable / not implemented.** |
| Payment "cancelled" | Only `Earning` PENDING→CANCELLED when zero approved work (`payments.service.ts:395-400`). |
| Success but app loses connectivity | The command is idempotent, so a retry with the same key is safe. If the app never receives the response, the record may already exist — recoverable by re-listing earnings. |
| Employer claims payment but worker never receives it | **Undetectable by the system** (no payout rail, no worker confirmation step). Only a complaint can trigger a hold. |

---

## 4. Financial ownership and custody (Question B)

**No funds ever enter the platform.** The verified flow is: employer pays the worker **directly and off-platform**; SWON stores a record that it happened.

| Question | Verified answer | Evidence |
|---|---|---|
| Who is merchant of record? | **Nobody in this system.** No provider, no merchant account, no MDR handling. **UNKNOWN — CONFIRM WITH PROVIDER** (there is no provider). | §2 |
| Whose provider account receives the charge? | **No charge occurs.** | §2, no gateway calls |
| Who holds/controls funds before worker payment? | **Nobody in the software.** No escrow, no safeguarded account, no platform balance. | No wallet/escrow/ledger models; only `Earning`/`PaymentTransaction` records |
| Separate worker/employer balance or wallet? | **None.** No balance field anywhere (`WorkerProfile`, `EmployerProfile`, `Account` have no balance; no `Wallet`/`Ledger` model in `schema.prisma`). | `Backend/prisma/schema.prisma` (42 models, none financial-custody) |
| Held until job completed + attendance approved? | The **record**, not funds, is gated: earnings are ELIGIBLE only after APPROVED attendance and job COMPLETED. | `payments.service.ts:374-410`; `payments.domain.ts:39-55` |
| Can the employer cancel/dispute a payment? | Only as a **complaint**; it can flag/hold an earning record (no money action). There is no refund or chargeback path. | `complaints.service.ts` hold/release; `payments.domain.ts` hold/release |
| Is money actually transferred to workers? | **No.** The system records an amount owed and marks it PAID. Real transfer is manual/offline. | `payments.service.ts:298-319` (creates rows only) |
| Any transfer/payout API? | **None.** No `/payments/*` beyond two endpoints (below); no provider payout call anywhere. | `payments.controller.ts` (50 lines, 4 routes) |
| Settlement schedules / beneficiary verification / payout limits? | **None.** No settlement model, no beneficiary record, no limits. | absence across source + schema |

**Endpoints that exist for money** (`Backend/src/payments/payments.controller.ts`): `GET /earnings` (worker), `GET /jobs/:publicId/earnings` (employer), `POST /earnings/approve` (employer), `POST /earnings/mark-paid` (employer). No other money endpoint exists in the repository.

### 4.1 Internal balance vs real money — explicit distinction

- **Internal bookkeeping (exists):** `Earning.amountPaise` (locked at APPROVED), `PaymentTransaction.amountPaise`, `PaymentEarning.amountPaise`, `Earning.status`, `paidAt`.
- **Real money held by a bank/provider (does not exist):** no account, no balance, no custody, no settlement ledger.

---

## 5. Commission and fee calculations (Question C)

**SWON's commission is NOT implemented.** There is no rate to report — none is configured, computed, deducted or recorded anywhere. (Per the audit rules, no rate is invented here.)

| Question | Verified answer | Evidence |
|---|---|---|
| Commission implemented at all? | **No.** | `payments.domain.ts:5` "no platform fees"; `contracts/payments.ts:12-14` "no platform fees, no TDS/TDS-removal flows" |
| Model (%, fixed, per-worker…)? | **None exists.** | no fee code/config |
| Percentage/amount configured? | **None.** `PlatformConfig` seeds contain `MATCH_WEIGHTS, QUICKMATCH_*, OTP_*, KYC_ATTEMPT_CAP, RATING_WINDOW_DAYS, GRACE_DAYS_CLOSE, ATTENDANCE_*, COMPLAINT_PARTY_TIMEOUT_DAYS` — **no commission/fee key**. | `prisma/migrations/20260925081400_seed_reference/migration.sql:231-243` |
| Calculated on gross / wages? | N/A | — |
| Deducted from worker / added to employer? | N/A | — |
| Gateway processing fees? | N/A (no gateway) | — |
| GST / TDS / withholding? | **Not represented at all.** `EmployerProfile.gstin` and `panRef` are captured as profile strings only and never used in money math. | `schema.prisma` EmployerProfile:104-105; no GST/TDS in payments source |
| Calculated client/server/provider side? | N/A | — |
| Can a user modify the fee? | N/A (no fee). The only money-adjustment lever is `Earning.adjustmentPaise` (signed, pre-`PAID` only). Its **single writer** is the event **attendance-manager incentive** (`staff.service.ts` `applyIncentive`, `:405-440`), which *adds* a bonus to the manager's earning — it is not a fee or commission. | `payments.domain.ts:57-66`; `staff.service.ts:405-440`; `payments.service.ts:104` |
| Integer paise or float? | **Integer paise, BigInt** throughout (`moneyPaiseSchema`, `amountPaise BigInt`, `computeEarningAmount` uses `bigint`). DTOs convert to `Number` for transport (safe for realistic magnitudes). | `payments.domain.ts:39-55`; `contracts/common.ts` `moneyPaiseSchema` |
| Fee stored as snapshot? | N/A for fees. **Amounts** are snapshotted: `Earning.amountPaise` locked at APPROVED; `PaymentEarning.amountPaise` and `PaymentTransaction.amountPaise` freeze the settled amounts. | `payments.service.ts:279`, `:309-315` |
| Rounding/refunds/reversals? | Only rounding is HOUR integer division (floor). **No refund/reversal logic exists.** | `payments.domain.ts:49` |
| Deducted from real funds or only recorded? | Neither — **commission does not exist**. | §5 |

**Exact formulas present in code (all that exist):**

```
// payments.domain.ts:39-55
DAY   : ratePaise * BigInt(approvedDays)
HOUR  : (ratePaise * BigInt(approvedMinutes)) / 60n
TOTAL : ratePaise
none  : 0n

// payments.domain.ts:58-60  (manual adjustment only, pre-PAID)
amountAfterAdjust(amountPaise, deltaPaise) = amountPaise + deltaPaise

// payments.service.ts:279-285  (payout reconciliation gate)
locked[i] = earning.amountPaise + earning.adjustmentPaise
reconciles(locked, totalPaise, requestCurrency, jobCurrency)
   = locked.length > 0 && requestCurrency === jobCurrency && sum(locked) === totalPaise

// staff.domain.ts:72-77  (attendance-manager incentive -> positive adjustment)
computeIncentivePaise(basePaise, pct) = (basePaise <= 0 || pct <= 0) ? 0
                                      : Math.round((basePaise * normalisePct(pct)) / 100)
// staff.domain.ts:56  normalisePct clamps to 0..100
// staff.service.ts:35  default pct from platform_config key 'ATTENDANCE_MANAGER_INCENTIVE_PCT'
```

**Precision note:** the earnings/payout math is pure **BigInt** (integer paise), but the incentive bonus uses JavaScript `number` arithmetic with `Math.round` (`staff.domain.ts:72-77`). It is deterministic and adequate at realistic magnitudes, but it is a **floating-point hop** in an otherwise integer money path — worth standardising on BigInt if fees/commissions are added later.

**Incentive semantics (verified):** `applyIncentive` sets (never increments) `adjustmentPaise` from the earning's base amount, so re-running cannot stack (`staff.service.ts:400-402`); it is refused if the earning is already `PAID`/`PROCESSING` (`:424-425`). The default percentage comes from `platform_config` key `ATTENDANCE_MANAGER_INCENTIVE_PCT` (`staff.service.ts:35,97-103`) — note this key is **not** present in the reference seed, so the effective default is whatever the config row yields (0 if absent). This is a *worker bonus*, **not** a SWON cut.

---

## 6. Platform-level split and worker payout journey (Question D)

| Capability | Status | Evidence |
|---|---|---|
| Marketplace / linked-account product (e.g. Razorpay Route) | **NOT IMPLEMENTED** | no provider, no linked-account model, no `route`/`transfer` code |
| Linked/connected worker accounts | **NOT IMPLEMENTED** | no beneficiary/account fields on `WorkerProfile` (only `fullName, photoStorageKey, city, areaId, bio, workType, experienceYears, openToWork, …`) |
| Fund transfers to workers | **NOT IMPLEMENTED** | no payout API; only record creation |
| Settlement instructions | **NOT IMPLEMENTED** | no settlement model |
| Transfer reversals | **NOT IMPLEMENTED** | no reversal code |
| Separate platform-fee deduction at provider level | **NOT IMPLEMENTED** | no fees at all |
| Worker payout APIs | **NOT IMPLEMENTED** | `payments.controller.ts` exposes only list/approve/mark-paid |
| Internal ledger entries | **PARTIALLY IMPLEMENTED** (bookkeeping) | `Earning` + `PaymentEarning` + `PaymentTransaction`; no double-entry ledger, no debit/credit accounts |

**Worker payout journey, as actually implemented:**

1. Worker's shift is approved by the employer (`POST /attendance/approve`) — `attendance.domain.ts:46-51`.
2. Employer completes the job (`POST /jobs/:id/complete`) → `finalizeJobEarnings` computes each worker's amount → `Earning.status = ELIGIBLE` (or `CANCELLED` if zero approved work).
3. Employer approves (`POST /earnings/approve`) → `APPROVED`, amount locked, `PAYMENT_APPROVED` notification.
4. Employer transfers money **outside SWON** and records it (`POST /earnings/mark-paid`) with a reference and the echoed total.
5. Server verifies `reconciles(...)`, then creates `PaymentTransaction(status='PAID')` + `PaymentEarning` rows and sets `Earning.status='PAID'`, `paidAt`, increments `WorkerProfile.jobsDoneCount`, writes an audit row, and notifies the worker.
6. The worker sees the row as **PAID** in `/earnings`. **No money reaches the worker through the app.**

**No split exists** at any level — not at a provider (there is none) and not as an internal rule (there is no fee to split).

### 6.1 The only money add-on that exists: event attendance-manager incentive

An employer can assign a hired worker as the per-event **attendance manager** and set a bonus percentage (`POST /jobs/:publicId/event-staff`, `staff.service.ts` `assign`). Applying it (`POST /jobs/:publicId/event-staff/incentive/apply` → `applyIncentive`) writes `Earning.adjustmentPaise = Math.round(base × pct / 100)` for that manager — a **positive adjustment to the worker's earning**, not a platform fee. It is a *set* (idempotent, cannot stack) and is refused once the earning is `PAID`/`PROCESSING`. The default percentage comes from `platform_config` key `ATTENDANCE_MANAGER_INCENTIVE_PCT` (unseeded → effectively 0 until set). This is the *only* code path that alters a computed earning amount.

---

## 7. Database tables and financial records (Question E)

All in `Backend/prisma/schema.prisma` (payment block at lines 576-632) and created in `Backend/prisma/migrations/20260925081309_init/migration.sql`.

### 7.1 `earning`

- **Stores:** the amount owed per (job, worker) and its lifecycle.
- Fields: `amountPaise BIGINT DEFAULT 0` (locked at APPROVED), `currency` (default INR), `adjustmentPaise BIGINT` (signed, pre-PAID), `adjustmentReason`, `holdComplaintId`, `approvedAt`, `paidAt`, `status` (PENDING|ELIGIBLE|APPROVED|PROCESSING|PAID|FAILED|ON_HOLD|CANCELLED).
- **Represents:** pure internal bookkeeping — no provider activity.
- **Relationships:** → `Job` (1:N), → `WorkerProfile` (1:N), → `Complaint` (optional hold), ← `PaymentEarning`.
- **Status updates:** created as a `PENDING` shell at hire (`applications.service.ts:690-697`); `ELIGIBLE`/`CANCELLED` at job completion (`payments.service.ts:395-407`); `APPROVED` on approve (`:208-211`); `PAID` on mark-paid (`:316-319`); `ON_HOLD`/`RELEASED` via complaints/admin.
- **Provider IDs:** **none** (no `order_id`, `payment_id`, `transfer_id`).
- **Uniqueness:** `@@unique([jobId, workerProfileId])` — one earning per (job, worker).
- **Mutable or append-only?** **Mutable** until `PAID`; `PAID` is guarded in code, not by the database.
- **Ledger?** No debits/credits. It is a per-job payable record.

### 7.2 `payment_transaction`

- **Stores:** the employer's *record of an offline payout*.
- Fields: `status` (PROCESSING|PAID|FAILED — only `PAID` is ever written), `amountPaise BIGINT`, `currency`, `reference VARCHAR(64)` (UTR/bank ref/cash), `evidenceStorageKey`, `recordedByAccountId`, `paidAt`, `createdAt`.
- **Represents:** internal bookkeeping; **not** a provider transaction.
- **Status updates:** created once as `PAID`; there is **no update path** (verified: the only writer is `payments.service.ts:298`; `paymentTransaction.update*` appears nowhere).
- **Provider IDs:** **none**. `reference` is free text.
- **Uniqueness/idempotency:** no unique constraint on `reference`; duplicate protection comes from the `IdempotencyKey` layer + the `PAID` earning wall (with the §3.9 concurrency caveat).
- **Mutable or append-only?** Effectively append-only (rows are created, never updated) — but by convention, not enforcement.

### 7.3 `payment_earning`

- **Stores:** the split of one transaction across earnings (batch-capable).
- Fields: `earningId`, `paymentTransactionId`, `amountPaise`.
- **PK:** composite `@@id([earningId, paymentTransactionId])` — prevents the same earning being linked twice to the **same** transaction (does **not** prevent two different transactions covering the same earning).
- **Represents:** internal bookkeeping.

### 7.4 Supporting records

- `audit_log` — receives `EARNINGS_APPROVED` (`payments.service.ts:212-221`), `PAYMENT_RECORDED` (`:332-346`), `HOLD_RELEASED` (`admin.service.ts`), KYC/job/admin actions. `beforeJson`/`afterJson` + `requestId` + `ipHash`.
- `sanction` — includes a `PAYMENT_HOLD` type in the schema enum comment.
- `platform_config` — **no commission/fee keys**.
- `idempotency_key` — key `<Idempotency-Key>:<route>`, `requestHash`, stored `responseJson`, `status`, `expiresAt`.

### 7.5 Is transaction history auditable? Is it a ledger?

- **Auditable: yes, partially** — money events write `audit_log` rows with actor, action, entity and before/after JSON; earnings/settlements are queryable per job and per worker.
- **A true ledger: no** — there are no debit/credit accounts, no running balances, no fee lines, no refund lines, and no double-entry.

### 7.6 Append-only enforcement — important nuance

The schema comment claims `audit_log` is append-only because "the app role has no UPDATE/DELETE grant (migration 0003)". **Verified: no `GRANT`/`REVOKE` statement exists in any migration** (searched `Backend/prisma/migrations/**`; the only DDL constraints found are CHECK constraints, e.g. `20261005200000_job_staff_assignment/migration.sql:26`). The append-only property is therefore an **application convention, not a database guarantee**. If that matters for audit/regulatory purposes, it must be implemented (grants or a trigger) and verified on the real database.

---

## 8. Webhooks, idempotency and reconciliation (Question F)

### 8.1 Signature verification / provider event validation

**Not applicable — there are no webhooks and no provider.** No webhook route exists in any controller; no signature/HMAC verification code for payments exists.

### 8.2 Duplicate webhook handling

**Not applicable.** (Duplicate *commands* are handled — see 8.3.)

### 8.3 Idempotency (verified, strong)

`Backend/src/common/idempotency.ts` — key + route composite PK; request hash; replayed key with identical payload returns the stored response; reused key with different payload → `409 IDEMPOTENCY_KEY_REUSED`; concurrent in-progress → `409 IDEMPOTENCY_IN_PROGRESS`; the key row is deleted on failure so honest retries work. Applied to `approve` and `mark-paid` (`payments.service.ts:191-195`, `:251-255`).

### 8.4 Out-of-order events / retries / failed-event processing

No provider events exist. There is **no retry or dead-letter handling for payouts** (nothing to retry). Notification delivery has retries (`dispatcher.service.ts`: 3 attempts, backoff, `DEAD`) — unrelated to money.

### 8.5 Database transactions and concurrency

`markPaid` runs inside `prisma.$transaction` (`payments.service.ts:288-330`) and re-reads earning statuses inside it. **However the re-read is not a locking read** (§3.9). By contrast, the hire path deliberately locks (`applications.service.ts:181-200` `SELECT id FROM job … FOR UPDATE`), showing the pattern exists in the codebase but was not applied here. **This is the single most material financial-reliability finding in the code.**

### 8.6 Pending transactions that never finalise / duplicate payouts

- Pending payouts: impossible via the app — transactions are created as `PAID` in one atomic step.
- Duplicate payout *records*: mitigated by idempotency + `PAID` wall, with the concurrency caveat above.
- Reconciliation with a provider: **not implemented** (no provider).

### 8.7 Logging and audit trails

Money actions are logged to `audit_log` (`EARNINGS_APPROVED`, `PAYMENT_RECORDED`, `HOLD_RELEASED`) with actor/role/entity/before-after/requestId. The payment `reference` is stored and echoed in notifications (`PAYMENT_RECORDED` args) — operational data, not sensitive credential material.

### 8.8 Reconciliation with provider

**Not implemented.** There is no provider counterparty to reconcile against; the only "reconciliation" is the internal `reconciles(...)` total check.

---

## 9. Refunds, cancellations and disputes (Question G)

| Scenario | What the code does financially | Status |
|---|---|---|
| Job cancelled **before hiring** | Nothing. No earnings exist yet (earnings are created at hire). | NOT IMPLEMENTED (no financial action needed) |
| Employer cancels **after selecting workers** | Earnings exist as `PENDING` shells; cancellation does not settle them. No refund/charge because no money moved. | PARTIALLY IMPLEMENTED (record-level only) |
| Worker **fails to attend** (NO_SHOW) | NO_SHOW days carry no approved minutes/days → amount computes to `0n` → earning set `CANCELLED` at completion with reason "No approved attendance". | IMPLEMENTED AND VERIFIED IN CODE (record-level) |
| Employer **rejects attendance** | Attendance stays non-APPROVED; it simply does not contribute to the payable. No money action. | IMPLEMENTED AND VERIFIED IN CODE (record-level) |
| Worker completes **only part of a shift** | HOUR pay = floor(rate × approvedMinutes / 60); DAY pay counts approved days only. Partial work yields a partial recorded amount. | IMPLEMENTED AND VERIFIED IN CODE |
| Payment succeeds but **hiring fails** | Not applicable — there is no payment tied to hiring. | NOT IMPLEMENTED |
| **Refund requested** | No refund endpoint, model, status or provider call. `REFUNDED` exists only as an unused generic UI colour. | NOT IMPLEMENTED |
| **Payout fails** | Not modelled — `PaymentTransaction` is only ever created as `PAID`; no failure/retry/reversal. A failed offline transfer is invisible. | NOT IMPLEMENTED |
| **Dispute / chargeback** | No chargeback model. A `PAYMENT`-type complaint can hold/release an earning record (`ON_HOLD` ↔ `APPROVED`) but performs no money action. | PARTIALLY IMPLEMENTED (record-level) |
| Partial refund / reversal | Not implemented. | NOT IMPLEMENTED |

**Financial controls that do exist:** `PAID` immutability, exact-total reconciliation, idempotency, an earnings hold linked to a complaint, and admin release with a mandatory reason (`admin.service.ts` `releaseHold`).

---

## 10. Mobile and admin payment UI (Question H)

### 10.1 Worker

| Screen | Route file | Backing API | What it shows | Gap |
|---|---|---|---|---|
| Earnings | `Mobile App/src/app/earnings.tsx` | `GET /earnings` (`paymentsApi.myEarnings`) | Earning rows with status chips, filters (ALL/WAITING/PAID), adjustment line | **No balance, no withdraw, no bank/UPI setup.** Shows amounts owed/recorded only. |
| Home (earnings teaser) | `Mobile App/src/app/worker/index.tsx` | `GET /earnings` | Summary figure | — |
| Work/Attendance | `Mobile App/src/app/attendance.tsx` | `GET /attendance/today`, `POST /attendance/check` | Shift + check-in/out (feeds payable) | — |
| Rate | `Mobile App/src/app/rate.tsx` | `GET /ratings/*` | Post-job rating | Financial-adjacent only |

**No worker payout/withdrawal screen exists** (searched for `withdraw|payout|wallet|balance|bank account|upi id` — the only matches are the *application* withdraw feature and the wallet **icon** on the earnings tab, `components/TabBar.tsx:34`).

### 10.2 Employer

| Screen | Route file | Backing API | What it does |
|---|---|---|---|
| Payments tab | `Mobile App/src/app/employer/payments.tsx` | `GET /jobs/:id/earnings` (aggregated) | Money hero of ELIGIBLE rows, per-worker approve CTA, deep-link to per-job ledger, paid/hold chips, timeline. Header comment states: "V1 is RECORD-ONLY … no gateway, no money moves." |
| Job earnings / payout | `Mobile App/src/app/employer/earnings/[publicId].tsx` | `GET /jobs/:id/earnings`, `POST /earnings/approve`, `POST /earnings/mark-paid` | Approve, then record payout (reference + total echo). Placeholder "UPI ref / cheque no. / note" (`:211`). |
| Dashboard | `Mobile App/src/app/employer/index.tsx` | `GET /jobs/:id/earnings` | Payment teaser |

`paymentsApi.markPaid` sends an `Idempotency-Key` generated client-side (`Mobile App/src/api/attendance.ts:130-140`).

### 10.3 Admin

| Page | Backing API | What it does |
|---|---|---|
| Payments oversight (`Admin/src/pages.tsx:769` `PaymentsPage`) | `GET /admin/payments/overview` | Three panels: **Approved, awaiting payment** (50), **On hold** (50), **Recent recorded payments** (20). |
| Hold release | `POST /admin/payments/earnings/:publicId/release-hold` | Admin releases an `ON_HOLD` earning back to `APPROVED` with a ≥5-char reason (`admin.service.ts` `releaseHold` → `releaseTarget()` = APPROVED); notifies the worker. |

**Admin gaps (verified absent):** no **refund approval** screen/endpoint, no **payout approval/disbursement** action, no **commission configuration** screen or key, no **reconciliation/reporting** beyond the three lists, no transaction export. `Admin/src/App.tsx:33` describes the page as "Payout queue, holds/releases, corrections" — there are no corrections endpoints on this page.

### 10.4 Screens displaying financial figures without a backend transaction

- `employer/payments.tsx` sums ELIGIBLE earnings client-side to form a "ready to approve" hero figure — the underlying rows are real (`GET /jobs/:id/earnings`), but the **sum is computed in the app**.
- All "₹" figures displayed derive from `Earning`/`Job.payAmountPaise`; no screen shows a genuine payment-provider balance or settlement (none exists).

---

## 11. Security, secrets and production-readiness risks (Question I)

### 11.1 Provider secrets and API keys

- **No payment provider secrets exist** — nothing to leak, and nothing configured. `Backend/.env.example` and `Mobile App/.env.example` contain no gateway/merchant/webhook variables.
- **No payment secret is bundled into the mobile app** (there is no payment SDK or key).
- (For context, the mobile app does bundle non-payment client credentials — the MSG91 widget token and a Google Maps key — which are outside this audit's scope; they are not payment credentials.)

### 11.2 Signature verification

**N/A** — no provider callbacks exist to verify.

### 11.3 Server-side amount validation (verified, strong)

- Amounts are computed only on the server from DB values (`computeEarningAmount`).
- The client's echoed total must equal the server's locked sum exactly, in the job currency → else `409 AMOUNT_MISMATCH` (`payments.domain.ts:73-83`, `payments.service.ts:280-285`).
- Status wall runs **before** reconciliation (`payments.service.ts:267-272`), so a non-payable earning can never pay regardless of the echoed total.
- Employer ownership of the job is checked (`:268`), and the employer profile must exist (`:257-258`).

### 11.4 Currency and precision

INR only; **integer paise via BigInt** end-to-end; `currencySchema` + `moneyPaiseSchema` in contracts; no floating-point money arithmetic.

### 11.5 Authorization for payment/refund/payout endpoints

- `POST /earnings/approve` and `POST /earnings/mark-paid`: `@Roles('employer')` (`payments.controller.ts:40`, `:46`), ownership enforced in-service.
- `GET /earnings`: `@Roles('worker')`; `GET /jobs/:id/earnings`: `@Roles('employer')`.
- Admin hold/release: `@Roles('admin')`.
- Worker-initiated money transitions are refused by the role guard — a worker literally cannot call approve/mark-paid.
- **No refund/payout endpoint exists to authorize.**

### 11.6 Worker bank-account / UPI-ID storage

**None.** No such fields exist on any model; nothing is collected. (This is also the reason no payout is possible.)

### 11.7 Sensitive financial information in logs

No card/bank data exists. The free-text `reference` and amounts are stored and appear in audit rows and notification args — normal operational data, not credentials.

### 11.8 Access controls and audit logs

See §7.4/§8.7. Note again: `audit_log` append-only is **not** enforced by DB grants (§7.6).

### 11.9 Provider onboarding / production-mode requirements visible in the project

**None visible** — no merchant agreement artefacts, no KYC-for-merchant flow, no sandbox/live key switch, no webhook endpoint registration, no IP allow-list for a payment provider. (The only provider allow-listing in the project concerns MSG91 egress, unrelated to money.)

### 11.10 Questions requiring provider/accountant/legal confirmation

1. Who is the **merchant of record** for worker wages — SWON, or each employer? (Determines whether SWON needs a PA/PG licence or a marketplace/linked-account model.)
2. Is the intended model **(a)** direct employer→worker transfer with SWON as record-keeper, **(b)** SWON collects and settles (escrow/safeguarding), or **(c)** a provider marketplace split (e.g. Route + linked accounts)? These have very different regulatory duties.
3. Which **settlement/escrow** obligations apply if SWON ever holds funds (RBI PA guidelines, nodal account rules)?
4. What **commission/fee** model is intended, and on what base? (None is implemented.)
5. **GST/TDS** treatment of platform fees and worker payouts, and who files what.
6. Worker **KYC/beneficiary verification** requirements before payouts, and liability for failed transfers.
7. **Dispute/chargeback** policy and who bears the loss.
8. Data-retention and audit-immutability requirements that would force DB-level (not just application-level) append-only controls.

*This audit does not provide a legal or regulatory certification.*

---

## 12. Current money-flow diagrams

### Diagram A — Current implementation (as verified)

```
EMPLOYER                          SWON BACKEND / DB                    WORKER
   |                                     |                               |
   |  (no payment to post/hire)          |                               |
   |------------------------------------>|  Job created/published        |
   |                                     |  (gates: KYC only)            |
   |                                     |                               |
   |                                     |  Hire (row-locked)            |
   |                                     |-- Earning(row) PENDING shell -->|
   |                                     |   amountPaise = 0             |
   |                                     |                               |
   |                                     |<----- attendance check-in/out-|
   |                                     |                               |
   |  POST /attendance/approve           |                               |
   |------------------------------------>|  AttendanceRecord APPROVED    |
   |                                     |                               |
   |  POST /jobs/:id/complete            |                               |
   |------------------------------------>|  finalizeJobEarnings()        |
   |                                     |  amount = computeEarningAmount()  [BACKEND ONLY]
   |                                     |  PENDING -> ELIGIBLE          |
   |                                     |                               |
   |  POST /earnings/approve  [Idem-Key] |                               |
   |------------------------------------>|  ELIGIBLE -> APPROVED         |
   |                                     |  amount LOCKED                |
   |                                     |                               |
   |  *** transfers money OUTSIDE the app (bank/UPI/cash) ***            |
   |.....................................................................|
   |                                     |                               |
   |  POST /earnings/mark-paid [Idem-Key]|                               |
   |    reference (UTR/cash), totalPaise |  reconciles() gate            |
   |------------------------------------>|  AMOUNT_MISMATCH? -> 409      |
   |                                     |  PaymentTransaction(PAID)     |
   |                                     |  PaymentEarning[]             |
   |                                     |  Earning -> PAID              |
   |                                     |  audit_log PAYMENT_RECORDED   |
   |                                     |  notify worker                |
   |<------------------------------------|                               |
   |                                     |                       see PAID row
   |                                     |                               |
   |   PAYMENT GATEWAY PROCESSING ....... NOT IMPLEMENTED
   |   PLATFORM COMMISSION .............. NOT IMPLEMENTED
   |   FEE / GST / TDS LINES ............ NOT IMPLEMENTED
   |   WORKER PAYOUT / TRANSFER ......... NOT IMPLEMENTED (worker never receives money via app)
   |   ESCROW / CUSTODY ................. NOT IMPLEMENTED
   |   PROVIDER WEBHOOKS ................ NOT IMPLEMENTED
   |   SETTLEMENT / RECONCILIATION ...... NOT IMPLEMENTED
   |   REFUNDS / REVERSALS (payout) ..... NOT IMPLEMENTED
```

### Diagram B — Current financial ownership / custody

```
 STAGE                         WHO HOLDS THE MONEY           EVIDENCE
 ----------------------------  ----------------------------  -----------------------------
 Employer initiates work       Employer (their own money)    no charge in app; no gate
                                                             (jobs/applications source)
 SWON records the obligation   NOBODY — no funds received    no wallet/escrow/balance model;
                                                             only Earning records
 Money is transferred          Employer -> Worker DIRECT     "record-only ledger"
 (off-platform)                (outside SWON)                (payments.service.ts:16)
 SWON records the payout       NOBODY — bookkeeping row      PaymentTransaction(PAID)
 Worker receives funds         Worker (from employer)        no payout API; no bank/UPI data
 SWON commission               DOES NOT EXIST                payments.domain.ts:5
 Platform custody / escrow     UNKNOWN — CONFIRM WITH PROVIDER (there is no provider)
 Merchant of record            UNKNOWN — CONFIRM WITH PROVIDER (no merchant account)
```

---

## 13. Feature status matrix

| Feature | Status | Evidence |
|---|---|---|
| Payment gateway integration | **NOT IMPLEMENTED** | no provider in source; `payments.service.ts:16` |
| Checkout / SDK / hosted page / payment link | **NOT IMPLEMENTED** | no dependency, no UI; employer records manually |
| Webhooks (any) | **NOT IMPLEMENTED** | no route/handler |
| Escrow / safeguarded account | **NOT IMPLEMENTED** | no model |
| Wallet / balance / stored value | **NOT IMPLEMENTED** | no fields/models |
| Commission / platform fee | **NOT IMPLEMENTED** | `payments.domain.ts:5`; no config key |
| GST / TDS / tax lines | **NOT IMPLEMENTED** | no code |
| Provider split / linked accounts / Route | **NOT IMPLEMENTED** | no code |
| Payout / transfer API | **NOT IMPLEMENTED** | `payments.controller.ts` has none |
| Worker bank/UPI onboarding | **NOT IMPLEMENTED** | no fields |
| Refunds / chargebacks / reversals | **NOT IMPLEMENTED** | no model/endpoint (`REFUNDED` colour unused) |
| Settlement / reconciliation with provider | **NOT IMPLEMENTED** | no provider |
| Earning computation (DAY/HOUR/TOTAL) | **IMPLEMENTED AND VERIFIED IN CODE** | `payments.domain.ts:39-55`; unit tests (payments.domain.spec) |
| Earning lifecycle & locking | **IMPLEMENTED AND VERIFIED IN CODE** | `payments.domain.ts:17-33`; `payments.service.ts:185-232, 374-410` |
| Employer approve | **IMPLEMENTED AND VERIFIED IN CODE** | `payments.service.ts:185`; e2e journey test |
| Manual payout recording | **IMPLEMENTED AND VERIFIED IN CODE** | `payments.service.ts:243-367`; journey e2e |
| Exact amount reconciliation | **IMPLEMENTED AND VERIFIED IN CODE** | `payments.domain.ts:73-83`; `AMOUNT_MISMATCH` test |
| Idempotency on money writes | **IMPLEMENTED AND VERIFIED IN CODE** | `common/idempotency.ts`; `payments.service.ts:191,251` |
| `PAID` immutability | **IMPLEMENTED AND VERIFIED IN CODE** | `assertEarningAction('pay', …)`; `payments.service.ts:271,295-297` |
| Earnings hold/release (complaint/admin) | **IMPLEMENTED AND VERIFIED IN CODE** | `complaints.service.ts`; `admin.service.ts` `releaseHold` |
| Payment audit trail | **IMPLEMENTED AND VERIFIED IN CODE** | `audit_log` writes `EARNINGS_APPROVED`, `PAYMENT_RECORDED`, `HOLD_RELEASED` |
| Append-only audit enforcement at DB level | **NOT IMPLEMENTED** | no `GRANT`/`REVOKE` in migrations (claim only in schema comment) |
| `PaymentTransaction.status` PROCESSING/FAILED paths | **PARTIALLY IMPLEMENTED** | enum exists; only writer sets `PAID` (`payments.service.ts:298`) |
| Payout failure handling / retry | **NOT IMPLEMENTED** | no code |
| Payment evidence upload (receipt) | **PARTIALLY IMPLEMENTED** | `markPaidSchema.evidenceUploadTicket` accepted and stored; **no endpoint issues such a ticket** (only KYC has `documents/upload-ticket`) and nothing serves `evidenceStorageKey`; `evidenceUrl` always `null` (`payments.service.ts:362`) |
| Concurrency safety of mark-paid (different keys) | **UNVERIFIED** | non-locking re-read `payments.service.ts:288-297` vs row-lock pattern used at `applications.service.ts:181-200` |
| Admin payout queue / hold release | **IMPLEMENTED AND VERIFIED IN CODE** | `admin.service.ts` `paymentsOverview`, `releaseHold`; `Admin/src/pages.tsx:769` |
| Admin refund approval | **NOT IMPLEMENTED** | none |
| Commission config UI | **NOT IMPLEMENTED** | none |
| Payout approvals / disbursement | **NOT IMPLEMENTED** | none |
| `PAYMENT_HOLD` sanction | **PARTIALLY IMPLEMENTED** | allowed by `contracts/admin.ts:65` and handled in `complaints.service.ts:416`, but the admin sanctions endpoint restricts to WARN|SUSPEND|BAN (`admin.service.ts:23,192`) |
| Event attendance-manager incentive (earning bonus) | **IMPLEMENTED AND VERIFIED IN CODE** | `staff.service.ts:405-440` `applyIncentive`; `staff.domain.ts:72-77` `computeIncentivePaise`; unit tests `staff.domain.spec.ts:57-85` | Adds a % bonus to the manager's earning (not a SWON fee); idempotent set; blocked once PAID |
| Integer-only money arithmetic | **PARTIALLY IMPLEMENTED** | `payments.domain.ts:39-55` (BigInt) vs `staff.domain.ts:72-77` (`Math.round` on numbers) | One floating-point hop exists in the incentive path |

---

## 14. Missing components and their dependencies

| Missing component | Depends on | Notes |
|---|---|---|
| Payment gateway integration | Provider account, merchant agreement, secret management, webhook endpoint + signature verification | Required before any real charge |
| Provider/products decision (escrow vs direct vs marketplace split) | Business + legal decision | Drives everything below |
| Worker beneficiary data (bank/UPI + verification) | Product + provider + KYC policy | No fields exist today |
| Payout/transfer API + status tracking | Provider payout product | None exists |
| Webhook receiver + signature verification + idempotent event handling | Provider webhook secret, public HTTPS endpoint | No route exists |
| Provider reconciliation job | Provider settlement files/APIs | None exists |
| Refund/reversal/chargeback handling | Provider APIs + admin tooling | None exists |
| Commission/fee engine + config + snapshotting | Business decision on base and rate | None exists |
| GST/TDS handling + invoices/receipts | Accountant + legal | None exists |
| Payout failure & retry modelling | Provider status + state machine extension | `PaymentTransaction` never leaves `PAID` |
| DB-level audit immutability (if required) | DB grants/triggers, verified on target DB | Currently application convention only |
| Concurrency hardening of mark-paid | Code change: `SELECT … FOR UPDATE` or unique guard | Identified risk (§3.9/§8.5) |

---

## 15. Prioritized recommendations

**P0 — before any claim of "payments work"**
1. Decide and document the **money model**: employer→worker direct (record-keeper), SWON-collected escrow, or provider marketplace split. Every other decision depends on this.
2. If money must move in-app: select a provider, integrate checkout/charge, and store provider IDs (`order_id`/`payment_id`/`transfer_id`/`refund_id`).
3. Implement **server-side webhook receipt with signature verification**, idempotent event handling, and provider reconciliation — never trust client success.
4. Collect and verify **worker beneficiary data** before promising payouts.

**P1 — correctness and safety of what exists**
5. Fix the **mark-paid concurrency gap**: lock earning rows (`FOR UPDATE`) or add a constraint preventing two transactions per earning; add a concurrency test.
6. Model **payout failure/PROCESSING** or consciously drop those statuses; today they are dead enum values.
7. Either implement the **payment evidence upload** end-to-end (ticket endpoint + serving) or remove `evidenceUploadTicket`/`evidenceStorageKey`/`evidenceUrl` to avoid a misleading dead path.
8. Enforce (or stop claiming) **append-only audit** at the database layer.

**P2 — commercial and compliance**
9. Implement the **commission/fee model** with snapshotting, then add GST/TDS treatment and receipts/invoices.
10. Build **refund/chargeback/dispute** handling and a provider-aware reconciliation report.
11. Resolve the `PAYMENT_HOLD` sanction inconsistency between the admin sanctions endpoint and the complaint decision path.
12. Add admin reporting/export over payments for finance operations.

---

## Evidence table

| Finding | Status | Evidence: file and line/function | Explanation | Confidence |
|---|---|---|---|---|
| No payment provider integrated | NOT IMPLEMENTED | source-wide search of `Backend/src`, `Mobile App/src`, `Admin/src`, `packages/contracts/src`; 2 unrelated matches (`Admin/src/ui.tsx:71`, `Admin/src/theme.ts:95`) | No Razorpay/Cashfree/PhonePe/Stripe/PayU/Instamojo code, SDK, key or config | High |
| Record-only money model (explicit by design) | IMPLEMENTED AND VERIFIED IN CODE | `Backend/src/payments/payments.service.ts:16`; `packages/contracts/src/payments.ts:12-14` | Header states "NO gateway in V1, no platform fees" | High |
| No payment env vars / merchant keys | NOT IMPLEMENTED | `Backend/.env.example`, `Mobile App/.env.example` (full key lists inspected) | No gateway/merchant/webhook variables | High |
| No money charged to post/hire | IMPLEMENTED AND VERIFIED IN CODE | `jobs.service.ts` create/publish; `applications.service.ts` apply/decide; `matching.service.ts` launch/respond | Only KYC + state gates; no charge check | High |
| Payable computed server-side | IMPLEMENTED AND VERIFIED IN CODE | `payments.domain.ts:39-55` `computeEarningAmount`; called `payments.service.ts:391-394` | DAY/HOUR/TOTAL from DB values + approved attendance | High |
| One earning per (job, worker) | IMPLEMENTED AND VERIFIED IN CODE | `schema.prisma` `Earning` `@@unique([jobId, workerProfileId])` | Per-pair payable | High |
| Earning shell created at hire | IMPLEMENTED AND VERIFIED IN CODE | `applications.service.ts:690-697` | `amountPaise: 0n`, status PENDING | High |
| Earnings finalised at job completion | IMPLEMENTED AND VERIFIED IN CODE | `payments.service.ts:374-410`; triggered `jobs.service.ts:597` | PENDING→ELIGIBLE or CANCELLED (zero work) | High |
| Employer approve locks amount | IMPLEMENTED AND VERIFIED IN CODE | `payments.service.ts:185-232` | ELIGIBLE→APPROVED, `approvedAt`, audit, notify | High |
| Manual payout recording | IMPLEMENTED AND VERIFIED IN CODE | `payments.service.ts:243-367` | Creates `PaymentTransaction(status='PAID')` + links | High |
| Exact reconciliation gate | IMPLEMENTED AND VERIFIED IN CODE | `payments.domain.ts:73-83`; `payments.service.ts:280-285` | `409 AMOUNT_MISMATCH` otherwise | High |
| Idempotency on money writes | IMPLEMENTED AND VERIFIED IN CODE | `common/idempotency.ts`; `payments.service.ts:191-195, 251-255`; `payments.controller.ts:41,47` | Key+route, request hash, stored response | High |
| `PAID` immutable | IMPLEMENTED AND VERIFIED IN CODE | `payments.domain.ts:17-33`; `payments.service.ts:271, 295-297` | Cannot pay an already-paid earning | High |
| **mark-paid concurrency gap (different keys)** | **UNVERIFIED (risk identified)** | `payments.service.ts:288-330` (non-locking `findMany` re-read) vs `applications.service.ts:181-200` (`FOR UPDATE`) | Two concurrent, differently-keyed requests could both pass the status wall → two transactions for one earning | Medium — code-based; needs a concurrency test |
| `PaymentTransaction.status` PROCESSING/FAILED unused | PARTIALLY IMPLEMENTED | only writer `payments.service.ts:298` sets `PAID`; no `paymentTransaction.update*` anywhere | No failure/pending path | High |
| Worker payouts / transfers | NOT IMPLEMENTED | `payments.controller.ts` (4 routes only); no provider call | No disbursement | High |
| Worker bank/UPI storage | NOT IMPLEMENTED | `schema.prisma` `WorkerProfile:59-92` | No beneficiary fields | High |
| Wallet / balance / stored value | NOT IMPLEMENTED | `schema.prisma` (no such model/field) | No custody | High |
| Escrow / safeguarded account | NOT IMPLEMENTED | no model, no code | No fund-holding | High |
| Commission / platform fee | NOT IMPLEMENTED | `payments.domain.ts:5`; `contracts/payments.ts:12-14`; seed config `20260925081400_seed_reference/migration.sql:231-243` | No rate, no key, no code | High |
| GST / TDS | NOT IMPLEMENTED | no matches in payments source; `EmployerProfile.gstin`/`panRef` are profile strings only | No tax lines | High |
| Refunds / chargebacks / reversals | NOT IMPLEMENTED | no endpoint/model; `REFUNDED` only an unused UI colour (`Admin/src/ui.tsx:71`) | No handling | High |
| Webhooks / signature verification | NOT IMPLEMENTED | no webhook route in any controller | N/A — no provider | High |
| Provider reconciliation / settlement | NOT IMPLEMENTED | no code | No counterparty | High |
| Earnings hold/release linked to complaints | IMPLEMENTED AND VERIFIED IN CODE | `complaints.service.ts` hold/release; `payments.domain.ts:23-24`; `admin.service.ts` `releaseHold` | Record-level, no money action | High |
| Payment audit trail | IMPLEMENTED AND VERIFIED IN CODE | `payments.service.ts:212-221, 332-346`; `admin.service.ts` release | `audit_log` rows with before/after | High |
| Audit append-only NOT DB-enforced | NOT IMPLEMENTED | searched `Backend/prisma/migrations/**` for `GRANT`/`REVOKE`; only CHECK constraints found (e.g. `20261005200000_.../migration.sql:26`) | Schema comment claims a grant that does not exist | High |
| Payment evidence upload is a dead path | PARTIALLY IMPLEMENTED | accepted `contracts/payments.ts:65`; stored `payments.service.ts:305`; `evidenceUrl: null` `:362`; only `kyc.controller.ts:46` issues tickets | No producer/serving for payment evidence | High |
| Admin payments oversight + hold release | IMPLEMENTED AND VERIFIED IN CODE | `admin.service.ts` `paymentsOverview`, `releaseHold`; `Admin/src/pages.tsx:769` | Awaiting/held/recent lists | High |
| Admin refund / payout-approval / commission UI | NOT IMPLEMENTED | `Admin/src/pages.tsx` `PaymentsPage` scope; nav `Admin/src/App.tsx:33` | Absent | High |
| Employer/worker payment screens are record-only | IMPLEMENTED AND VERIFIED IN CODE | `employer/payments.tsx` header; `employer/earnings/[publicId].tsx:211`; `earnings.tsx` | No withdraw; manual reference | High |
| `PAYMENT_HOLD` sanction inconsistency | PARTIALLY IMPLEMENTED | `contracts/admin.ts:65` allows it; `admin.service.ts:23,192` rejects it; `complaints.service.ts:416` handles it | Two entry points disagree | Medium |
| Money precision (integer paise, BigInt) | IMPLEMENTED AND VERIFIED IN CODE | `payments.domain.ts:39-55`; `schema.prisma` `Earning.amountPaise BigInt`; `contracts/common.ts` `moneyPaiseSchema` | No float money in the core earning path |
| Attendance-manager incentive bonus writes `adjustmentPaise` | IMPLEMENTED AND VERIFIED IN CODE | `staff.service.ts:405-440` `applyIncentive`; `staff.domain.ts:72-77` `computeIncentivePaise` | Positive worker bonus, idempotent set, blocked post-PAID — not a platform fee | High |
| Money-write authorization | IMPLEMENTED AND VERIFIED IN CODE | `payments.controller.ts:40,46` `@Roles('employer')`; `admin.service.ts` admin-only | Workers cannot initiate money writes | High |

---

## 16. Final conclusion

**1. Can an employer currently pay real money through SWON?**
**No.** There is no charge, checkout, gateway or payment method. An employer can *record* that they paid offline; SWON moves no funds.

**2. Which payment provider is actually integrated?**
**None.** No Razorpay, Cashfree, PhonePe, Paytm, Stripe, PayU, Instamojo or UPI rail exists in code or configuration.

**3. Where does the employer's money go?**
**Outside the platform.** The employer pays the worker directly (bank/UPI/cash) by their own means; SWON stores a reference string.

**4. Who holds the money after the employer pays?**
**Nobody in SWON.** No escrow, no wallet, no balance, no custody. Merchant of record and custody are **UNKNOWN — CONFIRM WITH PROVIDER** (there is no provider).

**5. How is SWON's commission calculated and collected?**
**It is not.** No commission exists — no rate, no base, no config key, no calculation, no collection.

**6. How does a worker receive actual money?**
**Manually, from the employer, off-platform.** SWON has no payout API, no beneficiary data and no transfer mechanism. The worker's app only displays a `PAID` record.

**7. Is payment splitting automated, manual, internal bookkeeping only, or absent?**
**Internal bookkeeping only** — and there is **no split at all** (nothing to split; no fee). Amounts are recorded per (job, worker) and marked settled.

**8. Can the system safely handle duplicate payments, refunds, failed payouts, and webhook retries?**
- Duplicate *payments*: **no real payments** exist. Duplicate *recording* is well mitigated (idempotency + `PAID` wall), with one **unverified concurrency caveat** (`payments.service.ts:288-330`, non-locking re-read).
- Refunds: **not implemented**.
- Failed payouts: **not modelled** (transactions are only ever created as `PAID`).
- Webhook retries: **not applicable** (no webhooks).

**9. What is fully working, what is only recorded in the database, and what is missing?**
- **Fully working (verified in code + tests):** earnings computation from approved attendance, approval with amount locking, manual payout recording with exact reconciliation, idempotency, `PAID` immutability, hold/release, audit rows, admin oversight lists.
- **Only recorded in the database:** the payout itself (reference + amount), i.e. money movement is asserted, not performed.
- **Missing:** gateway, checkout, custody/escrow, commission/fee engine, taxes, worker beneficiary data, payout API, webhooks, refunds/reversals/chargebacks, provider settlement/reconciliation, DB-enforced audit immutability, and a concurrency lock on mark-paid.

**10. Exact blockers before real-money production launch**
1. Business/legal decision on the money model (direct vs escrow vs marketplace split) and merchant of record.
2. Payment provider selection + merchant onboarding + secret management.
3. Charge/collect flow (if SWON collects) with server-verified payment status.
4. Worker beneficiary onboarding, verification and payout rails.
5. Webhook endpoint with signature verification + idempotent event handling + reconciliation.
6. Commission/fee engine with snapshotting, and GST/TDS treatment.
7. Refund/chargeback policy and tooling.
8. Fix the mark-paid concurrency gap before any real settlement volume.
9. Resolve the audit-immutability question (application convention vs DB enforcement).

---

## CURRENT STATE (one screen)

- **Money movement: absent.** No gateway, no custody, no payout, no split, no commission, no tax, no refunds.
- **Money bookkeeping: present and internally sound.** Integer paise, server-computed amounts, locked totals, exact reconciliation, idempotency, `PAID` immutability, audit rows, admin oversight.
- **Employers pay workers offline; SWON records it.**
- **Workers cannot be paid by the app** and no bank/UPI data exists.
- **One material code risk:** non-locking re-read in `mark-paid` (possible duplicate payout records under concurrent, differently-keyed requests) — unverified, needs a test and a lock.

## Next decisions the product owner must make (prioritized)

1. **Money model:** does SWON move money, or only record it? (Direct transfer vs escrow vs provider split.)
2. **Who is merchant of record**, and who bears regulatory responsibility (PA/PG/nodal implications)?
3. **Commission:** rate, base (gross vs wages), who pays it, and how it is collected.
4. **Provider and products** (e.g. payouts + linked accounts), plus merchant onboarding.
5. **Worker payout identity:** what bank/UPI data is collected, how it is verified, who owns failed-transfer liability.
6. **Tax treatment** (GST on fees, TDS on payouts) and who files.
7. **Dispute/refund/chargeback policy.**
8. **Audit immutability requirement:** do you need DB-enforced append-only records?
9. **Concurrency hardening** of mark-paid before any real settlement volume.
