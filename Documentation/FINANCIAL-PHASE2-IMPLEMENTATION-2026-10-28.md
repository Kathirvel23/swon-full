# SWON — Phase 2 Implementation: Double-Entry Ledger, Reconciliation & Admin Visibility

Date: 2026-10-28 · Branch `main` · Base `d9f178e` (Phase 1 uncommitted) · Nothing committed or deployed
Companions: `FINANCIAL-SYSTEM-AUDIT-2026-10-28.md`, `FINANCIAL-PHASE1-SAFETY-2026-10-28.md`

---

## 1. Executive summary

Phase 2 makes SWON's money trail auditable **before** any real payment is enabled:

- a **double-entry ledger** that posts every supported financial event atomically with the
  status change it describes, enforces balance in MySQL itself, and is append-only at the
  database level;
- an **integrity sweep** that finds unbalanced groups, half-written events, duplicate
  groups and domain rows that never reached the books — and never repairs them;
- **historical backfill** that is idempotent, marked `BACKFILL`, and reports what it cannot
  map instead of inventing a posting;
- **settlement import + deterministic matching** against provider statements, with
  `MATCHED / UNMATCHED_INTERNAL / AMOUNT_MISMATCH / FEE_MISMATCH / DUPLICATE_REFERENCE /
  NEEDS_REVIEW`, and an audited human resolution that never changes an amount;
- a **minimal admin surface**: ledger explorer, reconciliation dashboard, payout
  exception list.

Nothing in Phase 2 can initiate a payment, transfer or refund. Phase 1's controls are
untouched: the payout queue, idempotency keys, ambiguity handling and kill switch all
still gate every transfer.

**Verified:** 384/384 unit tests, 138/138 e2e (twice, on a real MySQL 8.4), tsc 0,
oxlint 0, admin `tsc && vite build` clean, migration applied to a populated database,
and four database-level guarantees proven with real SQL (see §9).

---

## 2. Actual capabilities discovered (Phase 0)

| Area | Reality before Phase 2 |
|---|---|
| Money representation | `BigInt` paise everywhere (`job.pay_amount_paise`, `earning.amount_paise`, `payment_transaction.amount_paise`, `payout.amount_paise`). No floats found. |
| Commission | Snapshot per earning at finalisation (`gross_paise`, `commission_rate_bp`, `commission_paise`, `net_payable_paise`, `commission_policy_version`, `priced_at`); deducted from the worker's gross, per the existing rule. **Unchanged.** |
| Collection | `payment_transaction` (kind `COLLECTION`), `payment_earning` allocations, webhook-driven `PAID`, payouts created + queued in the same transaction (Phase 1). |
| Manual settlement | `payments.service.markPaid` → `MANUAL_SETTLEMENT` row, allocations written, earnings `PAID`, **no payout rows** (employer paid off-platform). |
| Refunds | `payment_refund` + `payment_refund_attempt`, full-refund only, refused once a payout is `PAID` (Phase 1). |
| Payouts | `payout`, `payout_attempt`, `payout_job` (Phase 1 queue), `payout_day_total`. |
| Provider fees/tax | Columns exist on `payment_transaction` (`gateway_fee_paise`, `tax_paise`) but are always `0` — no authoritative source. |
| Settlement/UTR | `payment_transaction.reference` holds a manual UTR; **no provider settlement import, batch or reconciliation existed**. |
| Admin UI | React/Vite console with Dashboard, KYC, Users, Jobs, Complaints, Payments oversight, Config, Audit. No ledger or reconciliation views. |
| Scheduling | No scheduler dependency; Phase 1 already uses an in-process interval for payouts and documents cron for anything else. |

Conclusion: the ledger had to be **added**, not refactored, and the only trustworthy
source of amounts is the existing snapshots.

---

## 3. Ledger account model and posting rules

Chart (`src/ledger/ledger.service.ts`):

| Account | Meaning |
|---|---|
| `PLATFORM_CLEARING` | Employer money held by the platform / provider before payout |
| `WORKER_PAYABLE` | What SWON owes workers for confirmed work |
| `PLATFORM_REVENUE` | Commission earned (worker-side deduction, unchanged rule) |
| `EMPLOYER_RECEIVABLE` | Commission still owed to SWON after an off-platform settlement |
| `GATEWAY_FEES` | Provider fee (expense) |
| `TAX_PAYABLE` | Tax charged on the provider fee (bookkeeping only, not a GST position) |
| `REFUND_CLEARING` | Reserved for recovering a refund after a worker was paid — **not posted in Phase 2** |

Posting rules (`src/ledger/ledger-posting.ts`), all integer paise, all balanced:

```
COLLECTION_CONFIRMED     DR PLATFORM_CLEARING   gross
                         CR WORKER_PAYABLE      gross − commission
                         CR PLATFORM_REVENUE    commission

MANUAL_SETTLEMENT        DR EMPLOYER_RECEIVABLE commission
                         CR PLATFORM_REVENUE    commission
                         (skipped when commission = 0 → nothing to record)

PAYOUT_PAID              DR WORKER_PAYABLE      net
                         CR PLATFORM_CLEARING   net

PAYOUT_REVERSED          DR PLATFORM_CLEARING   net
                         CR WORKER_PAYABLE      net

REFUND_SUCCEEDED         DR WORKER_PAYABLE      gross − commission
                         DR PLATFORM_REVENUE    commission
                         CR PLATFORM_CLEARING   gross

SETTLEMENT_FEES_BOOKED   DR GATEWAY_FEES        fee
                         DR TAX_PAYABLE         tax
                         CR PLATFORM_CLEARING   fee + tax
                         (only when the statement carries a fee; never assumed 0)
```

Why `EMPLOYER_RECEIVABLE` for manual settlement only: the employer already paid the
workers directly, so no cash reached SWON — the platform's only claim is its commission.
Gateway collections are prepaid, so no receivable arises there.

Why no `REFUND_CLEARING`: `assertRefundEligible` refuses a refund once any payout is
`PAID`, so Phase 2 never has to model "money already left but must come back".

**Enforcement beyond comments:**
- `ledger_event` stores `debit_paise`, `credit_paise`, `entry_count` with a MySQL CHECK
  (`debit = credit AND debit > 0 AND entry_count >= 2`).
- `ledger_entry` CHECKs `amount_paise > 0` and `direction IN (DEBIT,CREDIT)`.
- A `BEFORE UPDATE` trigger rejects any edit: *"ledger_entry is append-only: post a
  reversing event instead"*.
- `event_key` is unique → duplicate processing of the same business event is a no-op.
- Posting happens inside the caller's transaction, so status and books commit together.

---

## 4. Database migration and historical data

Migration `20261028180000_ledger_and_settlement` — **purely additive** (no ALTER of any
existing table):

- `ledger_event`, `ledger_entry`, `ledger_integrity_run`
- `provider_settlement`, `provider_settlement_item`
- CHECK constraints listed above, unique keys on `event_key`, `(provider,
  provider_settlement_id)`, `(provider, source_file_hash)`, `(batch,
  provider_transaction_id)`, FK from entries/items.

Historical population: `LedgerBackfillService` + `POST /admin/ledger-backfill`.

- Defaults to **dry run**; returns `wouldPost`, `posted`, `alreadyPresent`, `unmappable[]`.
- Idempotent by `event_key`, so re-running posts nothing new.
- Every backfilled event carries `source = 'BACKFILL'`; live postings carry `LIVE`.
  Historical and live rows stay distinguishable forever.
- No historical row is modified, and no provider confirmation is invented.
- Reported as unmappable (left out of the ledger, never guessed): collections with a
  non-positive amount or commission > amount, zero-commission manual settlements,
  non-positive payouts, refunds whose collection totals are invalid.

**When completeness can be asserted:** a backfill run returns `unmappable: []` **and**
`GET /admin/ledger-integrity/latest` reports `status: OK` with zero
`missingLedgerEvents`. Until then the books cover only what the job could map, and the
report says so.

---

## 5. Events covered / not covered

| Event | Status |
|---|---|
| Employer collection confirmed | ✅ posted in the webhook transaction |
| Manual / off-platform settlement | ✅ posted (commission receivable) in the mark-paid transaction |
| Commission allocation | ✅ part of the collection / settlement posting |
| Worker payable creation | ✅ part of the collection posting |
| Payout confirmed | ✅ posted in the queue's PAID transaction (and in reconciliation) |
| Returned transfer (payout reversal) | ✅ `PAYOUT_REVERSED`, reachable only from `PAID`, audited |
| Refund success | ✅ posted in the refund transaction |
| Provider fee + fee tax | ✅ only from an imported statement that carries them |
| **Payout failure (definitive)** | ⛔ **no posting, by design** — the provider moved nothing, so nothing changed. Documented rather than posting a zero-value pair. |
| **Refund failure** | ⛔ no posting (no money moved). |
| **Refund after a paid-out worker** | ⛔ refused by the business rule; `REFUND_CLEARING` reserved. |
| **Earning adjustments (`adjustment_paise`)** | ⛔ not a separate event: the adjusted amount is what gets settled, so the collection posting already reflects it. An explicit adjustment account is a Phase 3 decision. |
| **Output GST / TDS on commission or payouts** | ⛔ not booked — no rate decision, no registration evidence. Booking them would be inventing a liability. |
| **Chargebacks / disputes** | ⛔ unsupported; no provider event exists yet. |
| **Collecting commission owed on a manual settlement** | ⛔ no mechanism to receive it, so the receivable stays open. |

Any supported event that somehow bypasses the ledger is caught by the integrity sweep
(`missingLedgerEvents`), not silently ignored.

---

## 6. Nightly integrity check

`LedgerIntegrityService.run({from, to, dryRun, actorAccountId})`:

- every stored event: balanced, entry count matches, entries sum to the stored totals,
  amounts positive, accounts inside the chart, directions valid;
- duplicate groups for the same `(eventType, referencePublicId)`;
- domain rows with no ledger event: `PAID`/`REFUNDED` collections, `PAID` payouts,
  `SUCCEEDED` refunds (last 500 per type in range);
- writes a `ledger_integrity_run` row (status `OK|ISSUES`, counts, full JSON report)
  unless `dryRun`;
- **never repairs anything** — the service has no write path to `ledger_event` or
  `ledger_entry` at all.

API: `POST /admin/ledger-integrity/check` (dry-run unless `{dryRun:false}`),
`GET /admin/ledger-integrity/latest`, `GET /admin/ledger-integrity/schedule` (states that
scheduling is external).

**Deployment requirement (honest):** the API process does not schedule this. Run it from
cron on the API host:

```cron
15 2 * * * curl -s -X POST https://api.swon.in/api/v1/admin/ledger-integrity/check \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H 'Content-Type: application/json' \
  -d '{"dryRun":false}' >> /var/log/swon/ledger-integrity.log 2>&1
```

Use a dedicated admin service token or an SSH-triggered local call; do not put a personal
admin token in a world-readable crontab. Until that cron exists, the sweep runs only when
someone calls it.

---

## 7. Settlement import format and reconciliation algorithm

CSV (exact header, extra or missing columns rejected):

```
settlement_id,settlement_date,utr,provider_transaction_id,gross_paise,fee_paise,tax_paise,net_paise,currency
stl_2026_10_20,2026-10-20,UTR123,pay_ABC123,100000,1180,212,98608,INR
```

Validation: one settlement id per file, `YYYY-MM-DD` dates, 3-letter currency, **integer
paise only**, `net > 0`, `fee + tax <= gross`, max 5000 rows, no quoted commas. Failures
name the row and column. Rows that contradict themselves (`gross − fee − tax ≠ net`) are
imported but flagged `NEEDS_REVIEW` — never silently corrected.

Import (`SettlementService.importSettlement`):
1. SHA-256 of the payload; the same file for the same provider → returns the existing
   batch with `duplicate: true`, nothing written.
2. Same `settlement_id` with different content → refused as a review case.
3. One transaction: batch + items + (fees only if present) the `SETTLEMENT_FEES_BOOKED`
   ledger event. A failure leaves no partial batch.
4. Matching, strongest identifier first: `provider_transaction_id` →
   `payment_transaction.provider_payment_id` (kind `COLLECTION`).
   - repeated reference in the file → `DUPLICATE_REFERENCE`
   - no internal row → `UNMATCHED_INTERNAL`
   - `gross` differs → `AMOUNT_MISMATCH`
   - internal fee recorded and different → `FEE_MISMATCH`
   - arithmetic note → `NEEDS_REVIEW`
   - otherwise `MATCHED`
5. Amounts are never written back to `payment_transaction`.

Resolution: `POST /admin/reconciliation/items/:id/resolve` with `ACCEPTED|ESCALATED` and a
note (≥5 chars) → stores who/when/why and writes `RECONCILIATION_RESOLVED` to the audit
log. No amount, no provider data, no payout is touched.

Reporting (`GET /admin/reconciliation/summary`) keeps **internal** and **provider** totals
separate, plus matched/unmatched/exception/unresolved counts, internal collections that
never appeared in a statement (`unmatchedInternal`), and the last import.

---

## 8. New APIs and admin UI

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/ledger?reference=&eventType=&account=&from=&to=&limit=&offset=` | ledger explorer (paginated) |
| GET | `/admin/ledger/:publicId` | one event with its entries |
| POST | `/admin/ledger-integrity/check` | run the sweep (dry-run by default) |
| GET | `/admin/ledger-integrity/latest` | last stored result |
| GET | `/admin/ledger-integrity/schedule` | scheduling is external — states it |
| POST | `/admin/ledger-backfill` | historical backfill (dry-run by default) |
| POST | `/admin/reconciliation/imports` | import a statement (`{provider, csv, fileName}`) |
| GET | `/admin/reconciliation/summary?from=&to=` | period report |
| GET | `/admin/reconciliation/items?status=&batch=&limit=&offset=` | imported rows |
| GET | `/admin/reconciliation/items/:publicId` | internal vs provider side by side |
| POST | `/admin/reconciliation/items/:publicId/resolve` | audited human decision |
| POST | `/admin/payments/payouts/:publicId/reverse` | returned transfer (Phase 2 addition, from PAID only) |
| GET | `/admin/payments/payout-jobs` | dead-letter visibility (Phase 1, reused) |

All routes are `@Roles('admin')`; the ledger has no write endpoint at all.

Admin UI: new **Ledger & reconciliation** page (`Admin/src/FinancePhase2.tsx`) with three
tabs — ledger explorer (balanced flag + entry breakdown), settlement reconciliation
(import box, period summary, filterable rows, inline "record decision" requiring a note),
and payout exceptions (queue state, attempts, last error, and **no retry button**). Added
to the existing nav; no redesign of other pages.

---

## 9. Tests and observed results

| Command | Result |
|---|---|
| `npx vitest run` (backend unit) | **384 passed / 384**, 30 files |
| `npx vitest run --config vitest.config.e2e.ts` on MySQL 8.4.9 | **138 passed / 138**, 14 files — run twice, including once on a already-populated database |
| `npx tsc -p tsconfig.json --noEmit` | 0 errors |
| `npx oxlint --type-aware src/ test/` | 0 warnings |
| `npx prisma validate / generate` | OK (client 7.10.0) |
| `npx prisma migrate deploy` (fresh MySQL 8.4.9) | all 16 migrations applied |
| `npm run build` (Admin) | `tsc --noEmit && vite build` clean |

New tests (45): ledger validation/posting/idempotency/zero-event (13), posting rules per
event incl. reversal and refund symmetry (7), integrity sweep incl. missing-event and
dry-run (9), backfill incl. idempotency, dry-run and unmappable (7), CSV parser (6),
settlement import/matching/resolution (8), plus 3 e2e tests covering the live ledger,
import + duplicate import + summary, and admin-only enforcement with a required note.

Database-level proofs (real SQL, scratch MySQL 8.4.9):

| Attempt | Result |
|---|---|
| Insert an unbalanced event | `ERROR 3819 … chk_ledger_event_balanced` |
| Insert a negative entry | `ERROR 3819 … chk_ledger_entry_amount` |
| `UPDATE ledger_entry` | `ERROR 1644 … ledger_entry is append-only` |
| Global trial balance after the e2e runs | debits 1,977,500 = credits 1,977,500 across 23 events |
| Account balances | receivable 17,500 / clearing 40,000 / revenue −57,500 / payable 0 → sums to 0 |

---

## 10. Migration safety and rollback

- Additive only: five new tables, no column added to or removed from an existing table,
  no data rewritten. Phase 1 rows and audit history are untouched.
- Existing code paths keep working if the new tables are empty (posting is the only
  writer; reads degrade to empty lists).
- Backfill is opt-in and dry-run by default; run it against a restored copy first.
- Deployment order: `prisma migrate deploy` → `prisma generate` → build → restart. The
  trigger and CHECKs are created by the migration; verify with
  `SHOW TRIGGERS LIKE 'ledger_entry'`.
- Rollback: `DROP TRIGGER trg_ledger_entry_no_update`, then drop the five tables in FK
  order (`provider_settlement_item`, `provider_settlement`, `ledger_entry`,
  `ledger_event`, `ledger_integrity_run`). Nothing else references them, so the rest of
  the schema is unaffected. **Dropping the ledger destroys the audit record — prefer a
  restore from backup over a rollback once it has been live.**
- The `LEDGER_UNBALANCED` error code was added to `packages/contracts` (500-class), so
  contracts must be rebuilt before the backend (`npm run build` in `packages/contracts`).

---

## 11. Remaining provider / accounting / tax / operational decisions

1. **Fee semantics.** Are provider fees borne by SWON (as posted) or passed to employers?
   If passed on, the collection posting needs a fee leg and an invoice decision.
2. **GST/TDS.** No rates, registration status or treatment of commission vs payouts is
   decided; the ledger books nothing for either. `TAX_PAYABLE` currently carries input tax
   on provider fees only.
3. **Commission-owed collection** on manual settlements: no mechanism exists to receive
   the receivable, so `EMPLOYER_RECEIVABLE` will only grow. Needs a product decision.
4. **Refund after payout.** Currently refused. If it becomes allowed, `REFUND_CLEARING`
   and a recovery flow are required.
5. **Earning adjustments** have no ledger event of their own; decide whether they need
   one before employers can adjust amounts.
6. **Chargebacks/disputes** are unmodelled.
7. **Matching policy** is provider-id only. If a provider statement omits the payment id,
   UTR/amount/date matching must be agreed before it is used — deliberately not
   implemented, because amount similarity is not identity.
8. **Scheduling.** The integrity sweep needs a real cron/systemd timer (§6); the API
   process does not run it.
9. **Retention.** Ledger rows are append-only forever; no archival policy yet.
10. **Provider adapter.** Every settlement model here is provider-neutral; a Razorpay
    adapter still needs its own export mapping and (for payouts) Route approval.

---

## 12. Live money movement

Unchanged from Phase 1 and verified in this pass:

- `PAYMENT_PROVIDER=disabled` in production → `DisabledPaymentGateway.available = false`,
  so the payout queue parks before any call and every money method throws.
- `PAYOUTS_ENABLED` defaults to false; even `true` is forced off while the adapter is
  disabled.
- No Razorpay code, key, endpoint or credential was added; no test or service makes a
  network call to a payment provider.
- Settlement import writes only `provider_settlement` / `provider_settlement_item` and
  optionally a fee ledger event — it cannot transfer, refund or mark anything paid.
- No migration was run against production and nothing was committed or deployed.

---

## 13. Recommended next phase

**Phase 3 — reconciliation operations and adjustment postings**, still with payments off:

1. wire the integrity sweep and settlement import into an operational schedule with
   alerting on `ISSUES`;
2. an explicit adjustment event (`ADJUSTMENT`) so earning adjustments and reviewed
   discrepancies get their own auditable posting instead of being folded into amounts;
3. a monthly close report (per-account movement, clearing balance, open receivables) built
   from the ledger — the point where an accountant can sign something;
4. only after that, and after the Route/aggregator decisions in the Phase 1 audit, the
   real Razorpay adapter behind the existing `PaymentGatewayPort`.
