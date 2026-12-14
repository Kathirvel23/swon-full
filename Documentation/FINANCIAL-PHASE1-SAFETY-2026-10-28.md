# SWON — Phase 1: Critical Financial Safety Implementation

Date: 2026-10-28 · Branch `main` · Base commit `d9f178e` (all changes below are uncommitted)
Companion to `FINANCIAL-SYSTEM-AUDIT-2026-10-28.md`.

---

## 1. Verdict

The four P0 risks from the audit are closed in code, in the database and in tests.
Money still cannot move: the production adapter is `disabled`, `PAYOUTS_ENABLED`
defaults to `false`, and no live collection, transfer or refund path was added.

| # | Risk before | Fix now | Verified by |
|---|---|---|---|
| **P0-1** | `CreatePayoutInput` had no idempotency key; a timeout followed by `retryPayout` could issue a second transfer. The mock answered instantly, so no test could see it. | A stable key per submission, persisted in the same INSERT; provider-facing key written **before** the call; an ambiguous call sets `reconcileRequired` and the queue refuses to resend until reconciled. | `payout-queue.spec.ts` (timeout, thrown call, reconcile-to-PAID, reconcile-absent), real-MySQL unique index proof, e2e payout flow |
| **P0-2** | `refundCollection` called the provider **first**, wrote the refund row afterwards; no key, no attempt log; a crash lost the record of money already returned. | Intent row (PENDING, unique key) committed before the provider call; attempt ledger; ambiguous → `reconcileRequired`, repeat requests idempotent. | `refund-safety.spec.ts` (ordering, duplicate, ambiguous, concurrent insert), e2e refund tests |
| **P0-3** | Payouts executed inside the webhook request (`for (const p of payouts) await processPayout(...)`), so a slow transfer held the webhook open and a crash lost the work. | `payout_job` outbox written in the webhook's own transaction; a conditional-claim processor executes it; bounded retries with backoff; DEAD terminal state; restart recovery. | `payout-queue.spec.ts` (concurrent claim, recovery, exhaustion), e2e `tick()` flow, SQL CAS proof |
| **P0-4** | No kill switch, no payout ceilings, no queue visibility. | Env master switch (default off) + admin pause that can only stop, per-payout and per-day caps enforced under a row lock, dead-letter list and audit trail. | `payout-policy.spec.ts`, `payout-queue.spec.ts` (limits, switch), `refund-safety.spec.ts` (production defaults) |

---

## 2. Phase 0 — what the audit claim mapped to, before changes

| Audit claim | Actual code | Still true? |
|---|---|---|
| Payouts execute inside webhook processing | `phase1-payments.service.ts` → `applyWebhookEvent`, payment-PAID branch: loop of `await this.processPayout(p.id, sim)` after the transaction | Yes — replaced |
| No provider idempotency key | `payment-gateway.port.ts` `CreatePayoutInput` / `RefundInput` had no key field; `payout` table had no key column | Yes — fixed |
| Refund recorded after the provider call | `refundCollection`: `gateway.refund(...)` then `paymentRefund.create(...)` | Yes — inverted |
| Commission math and earning lifecycle | `commission.ts` (basis points, integer half-up), `jobs.service.ts` attendance gate, `STATE_MACHINES.md` §M4 | Unchanged, deliberately |
| Payments disabled in production | `PAYMENT_PROVIDER=disabled` → `DisabledPaymentGateway` throws 503 | Unchanged |

Also found while verifying (pre-existing, not touched): the Prisma model
`ComplaintEvent.id` is declared `@unique` but no migration creates that index —
the only schema drift in the project, unrelated to payments.

---

## 3. Design decisions worth knowing

**3.1 Key per submission, not per payout forever.**
Attempt 1 uses `po_<payoutPublicId>`. A retry after a *definitive* decline gets
`po_<payoutPublicId>_a<n>`. Reason: a provider replays its cached answer for a key
it has already answered, so reusing the key after a hard failure would make every
retry a guaranteed no-op. Each attempt's key is written to the payout row before
the call, so a crash mid-attempt re-reads exactly the key it sent.

**3.2 `reconcileRequired` is the "maybe money moved" flag.**
It is set to `true` immediately before the provider call and cleared only by a
definitive PAID/FAILED answer (or reconciliation). A crash therefore leaves the
payout visibly ambiguous rather than silently retryable. This is what makes
restart recovery safe: recovery never adopts a `PROCESSING` payout.

**3.3 The admin switch can only subtract.**
Effective gate = `PAYOUTS_ENABLED` (env, default false) **and** not paused **and**
adapter available. An admin can pause at any moment; resuming returns to whatever
the deployment allows, never above it. `PAYOUTS_ENABLED=true` with
`PAYMENT_PROVIDER=disabled` is silently forced off in configuration.

**3.4 Limits are reservations, not budgets.**
`payout_day_total` is incremented under `SELECT … FOR UPDATE` before the transfer.
A failed transfer does not release its reservation — the daily cap is a safety
ceiling, and over-reserving is the safe direction.

**3.5 Refund repeats are idempotent, not conflicts.**
A second identical refund request returns the existing result with 201 instead of
409. The e2e test that asserted 409 was updated, and now also asserts exactly one
refund row exists.

---

## 4. Files changed

| Path | Why |
|---|---|
| `Backend/src/payments/payout-policy.ts` *(new)* | Pure decisions: keys, backoff, limits, gate |
| `Backend/src/payments/payout-queue.service.ts` *(new)* | Outbox enqueue, atomic claim, executor, recovery, reconciliation, dead-letter list |
| `Backend/src/payments/payment-gateway.port.ts` | `idempotencyKey` on collection/payout/refund inputs; `available`; optional `lookupPayout` |
| `Backend/src/payments/adapters/mock-gateway.adapter.ts` | Simulates provider-side key dedupe (success + failure cached, timeout deliberately not), `lookupPayout`, refund key map |
| `Backend/src/payments/adapters/disabled-gateway.adapter.ts` | `available = false` so the queue parks instead of burning attempts |
| `Backend/src/payments/phase1-payments.service.ts` | Webhook records work instead of paying; `processPayout` removed; refund rewritten durable-first; retry reconciles then queues |
| `Backend/src/payments/payments.module.ts` | Registers/exports `PayoutQueueService` |
| `Backend/src/config/configuration.ts` | Payout switch, caps, worker settings, fail-closed validation |
| `Backend/src/admin/admin.controller.ts` | `GET payments/payout-jobs`, `POST payments/payouts/pause`, `POST payments/payouts/:id/reconcile` (all `@Roles('admin')`) |
| `Backend/src/admin/admin.service.ts` | Queue listing, stop-only pause with audit, reconciliation |
| `Backend/prisma/schema.prisma` | `payout.idempotency_key/reconcile_required/last_checked_at`; refund key/attempts/flags; `payout_job`, `payment_refund_attempt`, `payout_day_total` |
| `Backend/prisma/migrations/20261028120000_payout_refund_safety/` *(new)* | Additive migration + backfill |
| `Backend/.env.example` | Documents `PAYOUTS_ENABLED`, caps, worker settings |
| `Backend/src/payments/__tests__/payout-policy.spec.ts` *(new)* | 14 policy tests |
| `Backend/src/payments/__tests__/payout-queue.spec.ts` *(new)* | 17 queue tests (fake Prisma with unique/CAS semantics) |
| `Backend/src/payments/__tests__/refund-safety.spec.ts` *(new)* | 8 refund/webhook-isolation/production-default tests |
| `Backend/test/payments-phase1.e2e-spec.ts` | Asserts the async contract: webhook → `PENDING` + job, then `tick()` → `PAID` |
| `Backend/vitest.config.e2e.ts` | `E2E_DATABASE_URL` override; payout flags for e2e (worker off, driven by `tick()`) |
| `Backend/src/admin/__tests__/admin.service.spec.ts`, `payment-provider-config.spec.ts` | Constructors/calls updated for the new requirement |

No mobile or admin-UI change was needed for enforcement; the admin UI can call the
three endpoints when you want the buttons.

---

## 5. Database changes

Migration: `20261028120000_payout_refund_safety` — additive only, no drops, no
renames, historical rows preserved.

- `payout`: `+ idempotency_key` (backfilled `CONCAT('po_', public_id)`, then NOT NULL, UNIQUE), `+ reconcile_required` (default false), `+ last_checked_at`.
- `payment_refund`: `+ idempotency_key` (backfilled `CONCAT('rf_', payment_transaction_id)`, NOT NULL, UNIQUE), `+ reconcile_required`, `+ attempts`, `+ last_error`.
- `payment_refund_attempt` (new): attempt ledger, unique `(refund_id, attempt_no)`, CHECK on status.
- `payout_job` (new): unique `payout_id`, index `(status, next_attempt_at)`, CHECK on status, FK to `payout`.
- `payout_day_total` (new): PK `day` (IST `YYYY-MM-DD`), `total_paise`.

Deploy:

```bash
cd /var/www/swon/Backend
npx prisma migrate deploy      # additive; safe to run while serving
npx prisma generate && npm run build
systemctl restart swon-backend
curl -s https://api.swon.in/api/v1/health   # expect db:"up"
```

Rollback: the migration adds only nullable-then-defaulted columns and new tables.
Reverting code alone is safe (old code ignores the new columns); `DROP TABLE
payout_job, payout_day_total, payment_refund_attempt` plus dropping the two
columns is only needed if you want the schema exactly as before.

Pre-flight on a copy first:
`mysqldump … swon_production > /root/backups/pre-payout-safety.sql`, restore into
`swon_payout_check`, run `migrate deploy` there, compare row counts.

---

## 6. How the processor runs (and what deployment must do)

- `PayoutQueueService.onModuleInit` recovers stale locks, then polls every
  `PAYOUT_WORKER_INTERVAL_MS` (5 s) inside the API process. It is the only code
  that calls `gateway.createPayout`.
- Claim is a conditional update (`PENDING → PROCESSING`); verified on real MySQL:
  worker A got `ROW_COUNT()=1`, worker B got `0`.
- Restart: locks older than 10 minutes are released; payouts in
  `PENDING`/`FAILED` with no job are adopted; `PROCESSING` payouts are never
  adopted (a transfer may exist).
- Retries: 5 attempts, 30 s → 60 s → 120 s → 240 s (cap 15 min). Exhaustion →
  `payout_job.status = 'DEAD'` with `last_error`, visible at
  `GET /api/v1/admin/payments/payout-jobs`.
- **Deployment requirement:** the API process must be running for queue work to
  progress, and exactly the API instance count you run will each poll (claiming is
  safe under any number of instances). This is one process today. If the API is
  ever scaled to zero or you want payouts to survive API downtime, run a second
  service from the same build with `PAYOUT_WORKER_ENABLED=true` and drive
  `tick()` from cron/systemd-timer, or move to a real queue. A table alone does
  not execute anything — this paragraph is the honest caveat.

---

## 7. Test results (executed, observed)

| Command | Result |
|---|---|
| `npx vitest run` (unit) | **330 passed / 330**, 26 files |
| `npx vitest run --config vitest.config.e2e.ts` (MySQL 8.4, scratch schema) | **134 passed / 135**, 14 files — single failure `applications.e2e-spec.ts` "hired worker withdraws…" (expected ≥2 shortfall notifications, got 1); the same file **passes 12/12 when run alone**, so it is a state-dependent flake in an unrelated suite |
| `npx tsc -p tsconfig.json --noEmit` | **0 errors** |
| `npx oxlint --type-aware src/ test/` | **0 warnings** |
| `npx prisma validate` / `format` / `generate` | OK (client 7.10.0) |
| `npx prisma migrate deploy` against a throwaway MySQL 8.4.9 | all 15 migrations applied, including the new one |
| Real-SQL duplicate-key proof | second row with the same key → `ERROR 1062 … 'payout_idempotency_key_key'` |
| Real-SQL claim proof | `workerA_claimed=1`, `workerB_claimed=0`, final lock `workerA` |

New tests map to the required cases: same payout twice · concurrent claim · timeout
before/after acceptance · retry key reuse · same refund twice · concurrent refund ·
duplicate webhook enqueue · webhook never pays inline · crash recovery · retry
exhaustion · kill switch while queued · amount + daily limits · unauthenticated
admin controls (Roles guard) · production stays off.

Not run: mobile/admin builds (no change), and the full e2e suite against
`workbridge_test` on 3307 because that MySQL instance is not running on this
machine; the suite ran against an equivalent fresh schema on a throwaway
MySQL 8.4.9 instead.

---

## 8. Safety confirmation

- `PAYMENT_PROVIDER=disabled` is untouched; `DisabledPaymentGateway` still throws
  on every money call and now also reports `available = false`.
- `PAYOUTS_ENABLED` defaults to `false`; even `true` is forced off while the
  adapter is `disabled` — asserted in `refund-safety.spec.ts`.
- No Razorpay code, key, endpoint or credential was added. No network call is made
  by any test: the only adapters used are the mock and an in-test stub.
- No production database was touched. The migration was executed only on a
  throwaway MySQL 8.4.9 instance on port 3399 created for this task, and on a
  scratch schema created for the e2e run (both removed afterwards).
- Nothing was committed or pushed.

---

## 9. Remaining blockers (unchanged by this phase)

1. **No real adapter, no payout destination.** `recipient_ref` is still an opaque
   mock string; a real provider needs a verified beneficiary per worker
   (bank/UPI or Route linked account).
2. **Route / RazorpayX approval** is a business step, not code.
3. **Regulatory question:** holding employer money before paying workers may make
   SWON a payment aggregator. Needs a decision before Phase 2 goes live.
4. **Ambiguity needs a human when the provider cannot be queried.**
   `lookupPayout` is optional; the `disabled`/mock adapters implement it, a future
   adapter must too or every ambiguous payout becomes a manual reconciliation.
5. **No settlement import or reconciliation report yet** — Phase A of the audit
   still lists it; the daily total table is a ceiling, not a ledger.
6. **Pre-existing:** `ComplaintEvent.id @unique` drift; `NODE_ENV=development` and
   `OTP_SIM=true` on production; public GitHub repo with KYC history.

## 10. Recommended next task

**Phase A remainder — the audit trail behind these controls:** double-entry
`ledger_entry` with a nightly balance check, settlement import + reconciliation
endpoint, and an admin reconciliation view for DEAD jobs. That makes the P0
controls auditable rather than merely safe. Razorpay integration stays blocked
until the account, Route approval and the money-holding decision exist.

---

# 11. Verification pass (second review, 2026-10-28)

Independent re-read of the shipped code, migrations and tests, plus repeated runs.
Three defects were found and fixed; one test defect was corrected. Decision: **PASS**
with the residual risks in §11.7.

## 11.1 Findings

| Sev | Finding | Where | Resolution |
|---|---|---|---|
| **High** | `PayoutQueueService.requeue()` reset **any** job to `PENDING`, including one a worker was actively holding. Between a claim and the payout being marked `PROCESSING`, an admin retry could free the job and let a second worker send a second transfer. | `payout-queue.service.ts` | `requeue()` now only resets `PENDING`, `DEAD` or *stale* `PROCESSING` jobs (lock older than 10 min) and returns `false` when the job is in flight; `retryPayout` reports `STATE_INVALID` instead of pretending to queue. Regression tests: 3. |
| **High** | An ambiguous **refund** had no resolution path — `reconcileRequired` blocked every retry and nothing could clear it. Money could be refunded at the provider while the order stayed `PAID` forever (or a stuck record needed SQL). | `phase1-payments.service.ts` | Added `reconcileRefund()` + optional `lookupRefund()` on the port, mock implementation, and `POST /admin/payments/orders/:publicId/refund/reconcile`. It never refunds again: it either applies the provider-confirmed success or clears the flag when the provider has no record. Regression tests: 2. |
| **Medium** | Concurrent refund requests could both pass the "existing refund" branch and collide on `(refundId, attemptNo)`, producing a 500 instead of a clean conflict. | same | The next attempt is now claimed with a CAS (`attempts = <observed>`), so exactly one caller proceeds; the loser gets `STATE_INVALID`. Regression test: 1. |
| **Medium** | After a job went `DEAD`, an admin re-queue left the retry budget exhausted: the very next failure buried it again. | `retryOrBury()` | The budget is now counted on the job (which `requeue` resets) while `attemptNo` stays monotonic for keys/attempt rows. Regression test: 1. |
| **Low** | The refund response reported zeroed allocations (`gross/commission/net = 0`), which predates Phase 1 but is misleading on a financial payload. | `refundCollection()` | Allocations now come from `payment_earning`; covered by a regression test. |
| **Low** | `applications.e2e-spec.ts` asserted a **global** `JOB_SHORTFALL >= 2`; the outbox dedupes `(eventKey, contextType, contextPublicId, recipient)`, so the second shortfall for the same job is suppressed by design. The test only passed on rows left by earlier runs. | test | Scoped to the job, asserts exactly one notification + one outbox row. Passes on a pristine schema. |
| Info | `NOT NULL` idempotency columns mean old code cannot insert a refund during a rolling deploy. Refunds are disabled in production, so the window is harmless; migrate then restart. | migration | Documented in §5. |

## 11.2 Entry points traced

- Payout execution: `PayoutQueueService.tick → claim → executeOne → gateway.createPayout`. No other caller exists (`grep createPayout` returns the port, the two adapters and the queue).
- Payout requeue: admin `retryPayout` (reconcile → enqueue → requeue) and recovery adoption in `recoverStale`. Both go through the same `executeOne` guards.
- Refunds: admin `refundCollection` only; `reconcileRefund` observes, never refunds.
- Webhooks: `POST /payments/webhook/:provider → applyWebhookEvent`, which records payouts + `payout_job` rows inside its transaction and never calls the adapter.

## 11.3 Evidence — no duplicate transfer or refund

| Case | Proof |
|---|---|
| Same payout processed twice | `executeOne` returns `DONE` on replay; gateway called once (`payout-queue.spec.ts`) |
| Two concurrent workers | CAS claim → one winner; SQL: `workerA_claimed=1`, `workerB_claimed=0` |
| Crash before the provider call | Payout is still `PENDING`, no key consumed, job re-claimed |
| Crash **after** submit | `reconcileRequired=true` persisted before the call → recovery never adopts `PROCESSING`; `executeOne` refuses without a transfer |
| Timeout, provider has it | `reconcile()` → `PAID`, no second call |
| Timeout, provider has nothing | `reconcile()` → clears flag only; a transfer still needs a deliberate retry |
| Refund timeout | refund row `PENDING` + `reconcileRequired`, every further request refused until reconciled |
| Refund retry after definitive refusal | new key `rf_<txn>_a<n>` (provider would replay a cached refusal otherwise) |
| Concurrent refund requests | CAS on `attempts`; unique `(refund_id, attempt_no)`; unique `transaction_id` |
| Duplicate webhook | `payment_webhook_event` claim + unique `payout_job.payout_id`; e2e re-enqueue returns `0` |
| Daily cap under concurrency | Two MySQL sessions: A held `FOR UPDATE` 3 s; B blocked ~2.3 s, read A's committed 100000 (not 0), final total 300000 |
| IST day | `todayIst()` adds +330 min to the epoch and reads UTC, so the server timezone cannot shift the day |
| Provider disabled | `available=false` → queue parks before any call; `DisabledPaymentGateway` throws on every money method; production config forces `payoutsEnabled=false` even when asked |
| Admin pause | `gate` requires env AND not-paused AND available; a resume returns to the env value |

## 11.4 Migration compatibility (executed, not reasoned)

Built a database at the pre-Phase-1 schema, inserted historical rows
(`2` payouts incl. one `PAID`, `2` refunds incl. one `SUCCEEDED`), then deployed the
Phase 1 migration on top:

- `po_legacyPayoutAAA`, `po_legacyPayoutBBB`, `rf_3`, `rf_4` backfilled; statuses preserved.
- `idempotency_key` is `NOT NULL` afterwards; `reconcile_required=0`, `attempts=0` defaults applied.
- 3 new tables created; no row removed.

Uniqueness conflicts are impossible by construction: keys derive from `public_id`
(unique) and `payment_transaction_id` (unique).

## 11.5 Tests run

| Command | Result |
|---|---|
| `npx vitest run` (unit) | **339 passed / 339**, 26 files |
| `npx vitest run --config vitest.config.e2e.ts` (full, MySQL 8.4.9) | **135/135**, 14 files — **8 consecutive runs**, all green |
| `applications.e2e-spec.ts` alone, **pristine schema** | **12/12** (this is the run that failed before the fix) |
| `npx tsc --noEmit` | 0 errors |
| `npx oxlint --type-aware src/ test/` | 0 warnings |
| Migration replay on populated schema | applied, see §11.4 |

## 11.6 E2E failure — explanation

`hired worker withdraws (A7)` counted **all** `JOB_SHORTFALL` notifications in the
database and expected ≥ 2. Only one can ever exist per job: `DispatcherService`
writes to `notification_outbox` under `dedupeKey =
JOB_SHORTFALL:JOB:<jobPublicId>:<recipientAccountId>`, so the release and the later
withdraw of the same job collapse to a single row. The suite therefore passed only
when an earlier run had left a shortfall row for *another* job — exactly what
"passes alone, fails in the full suite" looked like. Reproduced on an empty
database (got 1, expected ≥ 2), then scoped the assertion to the job and added the
outbox check. The assertion is stronger, not weaker: it now proves the event was
emitted for this job and deduped, independent of leftover state.

## 11.7 Residual risks (need provider support or a human)

1. **Provider lookup lag** — "no record" is trusted. A provider that eventually
   processes a timed-out request could still move money; only its own idempotency
   guarantee prevents a duplicate. Real adapters must implement `lookupPayout` /
   `lookupRefund`; without them the queue parks and a human decides.
2. **Ambiguity without lookup** — `reconcile()` returns `UNSUPPORTED`; the only
   exit is admin `failPayout` (which asserts no money moved) or `fail` + manual
   provider check. No automated resolution.
3. **Reservations never released** — a failed transfer keeps its daily-cap
   reservation (deliberately conservative).
4. **Notification dedupe** suppresses repeat shortfall alerts for the same job;
   product decision, unchanged.
5. **Rolling deploy** — migrate before restarting; old code cannot insert refunds
   once the columns are `NOT NULL` (refunds are disabled in production).
6. **Single-process processor** — work progresses only while the API runs; a
   dedicated worker is a deployment task, not code.

## 11.8 Decision

**PASS.** Every required safety case is covered by an executed test or a real-SQL
proof; the three defects found in this pass were fixed with regression tests; the
flaky E2E test is explained and deterministic on a pristine database. The residual
risks above are provider-contract or human-process items, not code defects.
