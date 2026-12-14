# SWON — Financial system audit & Razorpay readiness (2026-10-28)

**What this file is:** a read-only audit of every place SWON collects, calculates, stores, displays or moves money, followed by the architecture needed for a real payment provider. It is written to be checked: every claim carries a file path, a table name or a command result.

**What was NOT done:** no money was moved, no payment provider was contacted, no database rows were written, no code was changed. There is no Razorpay account, key, or approval in this repository. Nothing here claims PCI/compliance status — that requires a provider relationship and legal review, not a repository.

**Companion documents:** `Database/STATE_MACHINES.md` (M4 = earning/payment, authoritative), `audit-output/SWON-PAYMENT-AUDIT.md` and `audit-output/SWON-PAYMENT-PHASE1-DISCOVERY.md` (earlier discovery), `Documentation/RELEASE-FIX-AUDIT-2026-10-23.md` F-01/F-02 (payments intentionally disabled in production).

---

## 1. Inventory — every feature that touches money

| # | Feature | Implementation | Tables | Entry points | Status |
|---|---|---|---|---|---|
| 1 | Job pricing (pay type + amount) | `Job.payType` ∈ HOUR/DAY/TOTAL, `payAmountPaise` > 0, server-validated | `job` | `POST /jobs` | **IMPLEMENTED** |
| 2 | Platform commission | basis points, integer half-up, snapshotted per earning | `earning.commission*`, `platform_config` | `payments/commission.ts` | **IMPLEMENTED** |
| 3 | Earning lifecycle | PENDING→ELIGIBLE→APPROVED→PROCESSING→PAID / ON_HOLD / CANCELLED | `earning` | `Database/STATE_MACHINES.md` M4 | **IMPLEMENTED** |
| 4 | Attendance → earning trigger | job completion requires all attendance resolved, then earnings become ELIGIBLE with locked amount | `attendance_record`, `earning` | `jobs.service.ts complete()` | **IMPLEMENTED** |
| 5 | Employer approval | batch approve, ownership-checked, idempotent, amount locked | `earning`, `audit_log` | `POST /earnings/approve` | **IMPLEMENTED** |
| 6 | Manual (offline) settlement | employer records a UTR; reconciliation against locked amounts; commission split recorded; **no payout rows** | `payment_transaction`, `payment_earning` | `POST /earnings/mark-paid` | **IMPLEMENTED** — records, does not move money |
| 7 | Gateway collection | provider order → signed webhook → allocations → payouts | `payment_transaction`, `payment_webhook_event` | `POST /payments/orders` | **MOCKED** (production: disabled → 503) |
| 8 | Webhook ingestion | HMAC verify + unique(provider,eventId) claim before apply | `payment_webhook_event` | `POST /payments/webhook/:provider` | **IMPLEMENTED** (mock scheme) |
| 9 | Worker payouts | PENDING→PROCESSING→PAID/FAILED/REVERSED + attempt log | `payout`, `payout_attempt` | `processPayout()` | **MOCKED** — no real transfer |
| 10 | Refunds | full-only, admin-initiated, reverses unpaid payouts, returns earnings to APPROVED | `payment_refund`, `payment_transaction` | `POST /admin/payments/orders/:id/refund` | **MOCKED** |
| 11 | Complaint-linked holds | earnings ON_HOLD while a complaint targets them | `earning.holdComplaintId` | admin release-hold | **IMPLEMENTED** |
| 12 | Admin financial console | overview (awaiting, held, collections, payouts, refunds, allocations), commission editor, refund, retry/fail payout | — | `Admin/src/PaymentsPhase1.tsx`, `Admin/src/CommissionCard.tsx` | **IMPLEMENTED** |
| 13 | Worker money views | earnings list + payouts list | `earning`, `payout` | `GET /earnings`, `GET /payments/payouts` | **IMPLEMENTED** |
| 14 | Employer money views | job earnings + checkout screen gated by `paymentsLive` | — | `employer/earnings/[publicId].tsx`, `employer/pay/[publicId].tsx` | **IMPLEMENTED** |
| 15 | Real provider adapter | — | — | `payments/adapters/` = mock + disabled only | **MISSING** |
| 16 | Worker payout destination (bank/UPI, KYC) | `recipientRef` opaque string | `worker_profile.recipient_ref` | — | **MISSING** |
| 17 | Gateway fee + tax | columns exist, always 0 | `payment_transaction.gatewayFeePaise/taxPaise` | — | **INCOMPLETE** |
| 18 | Invoices / GST / TDS | — | — | — | **MISSING** |
| 19 | Settlement reconciliation | admin sums only, no provider statement import | — | — | **INCOMPLETE** |
| 20 | Partial refunds, chargebacks/disputes | — | — | — | **MISSING** |
| 21 | Payout batching / queue / backoff | one payout per earning, inline in the webhook call, manual retry only | — | — | **INCOMPLETE** |
| 22 | Immutable ledger | status fields only; `audit_log` is append-only but not a ledger | `audit_log` | — | **MISSING** |

**Commission model in force:** employer pays the agreed gross; the platform commission is **deducted from the worker's wage** — `net = gross − round_half_up(gross × rateBp / 10000)`. Source: `Backend/src/payments/commission.ts` lines 1-20. `rateBp` is validated 0…10000 and snapshotted onto the earning, so a later rate change cannot re-price old work.

---

## 2. The workflow as it actually runs today

```
employer posts job (payAmountPaise)         job
        │
worker hired → earning shell PENDING        earning          applications.service.ts:690
        │
attendance per work day → APPROVED          attendance_record attendance.service.ts
        │
employer completes job                      job=COMPLETED     jobs.service.ts complete()
   └─ all attendance resolved (else 409)
   └─ earnings PENDING → ELIGIBLE, amount locked
        │
employer approves                           earning=APPROVED  payments.service.ts approve()
   └─ amount locked, audit row, worker notified
        │
   ┌────┴─────────────────────────────┐
   │ V1 LIVE (money already moved     │  PHASE 1 GATEWAY (disabled in prod)
   │ outside the platform)            │
   ▼                                  ▼
POST /earnings/mark-paid          POST /payments/orders
  reference ≥6 chars                provider order CREATED
  total must equal locked amounts   webhook PAYMENT_PAID (signature verified,
  commission snapshot written        event claimed unique)
  txn MANUAL_SETTLEMENT=PAID        txn PAID → earnings PROCESSING
  NO payout rows                    payouts PENDING → processPayout() inline
  worker sees "Paid"                → PAID / FAILED, attempt logged
                                    worker earning PAID
```

**Money is currently moved by the employer off-platform.** The platform records, splits and displays it; it never holds or transfers funds. Production runs `PAYMENT_PROVIDER=disabled` (`config/configuration.ts:78-89`), so every collection/payout/refund call returns **503 SERVICE_UNAVAILABLE** by design (`adapters/disabled-gateway.adapter.ts`). The mobile checkout is gated behind `paymentsLive` and otherwise shows "recording only" (`employer/earnings/[publicId].tsx:219-229`).

---

## 3. Critical gaps

### P0 — must be closed before any real money moves

**P0-1 · A payout can be sent twice.** `processPayout()` writes `PROCESSING` + an attempt row, then calls `gateway.createPayout()`. `CreatePayoutInput` (`payment-gateway.port.ts:58-65`) carries **no provider idempotency key** — only `payoutPublicId` inside a description string. If the process dies, or the provider times out after moving money, an admin retry (`retryPayout`) creates a **second transfer**. The mock adapter returns instantly and deterministically, so no test can catch this.

**P0-2 · A refund can be sent twice.** `RefundInput` has no idempotency key either, and `payment_refund` is written *after* the provider call (`phase1-payments.service.ts:665-700`). A timeout + retry equals a double refund.

**P0-3 · Payouts execute inside the webhook request.** `applyWebhookEvent` loops `await this.processPayout(p.id)` (line 488). A slow provider transfer holds the webhook open; Razorpay retries webhooks on timeout, and while dedupe makes the replay a no-op the *first* attempt may still be mid-flight — no queue, no backoff, no dead-letter.

**P0-4 · No real adapter, no destination onboarding.** `adapters/` contains mock + disabled only. `worker_profile.recipient_ref` is an opaque mock string; there is no bank/UPI account, no beneficiary verification, no linked-account status.

### P1 — required for a correct launch

| # | Gap | Evidence |
|---|---|---|
| P1-1 | **Gateway fee and tax are always zero** — the platform would silently absorb Razorpay's MDR, and no GST is computed or invoiced | `payment_transaction.gatewayFeePaise`, `taxPaise` default 0 and never written |
| P1-2 | **No reconciliation against the provider** — admin shows internal sums; nothing imports a settlement statement or matches UTRs | `admin.service.ts paymentsOverview()` = aggregates only |
| P1-3 | **Refunds are all-or-nothing per transaction**, cannot refund fees or part of an amount, and cannot refund a settled payout | `payment_refund.transactionId` is `@unique`; `assertRefundEligible` |
| P1-4 | **No dispute/chargeback model** — complaints exist (`complaint.type=PAYMENT`) but no linkage to a provider dispute or a reversal path | `complaint` vs `payment_*` have no relation |
| P1-5 | **No employer invoice/receipt** | grep: no invoice model |
| P1-6 | **Commission history has no table** — only the current value + audit log, so "what rate applied on 3 Oct" needs log archaeology | `platform_config` is single-row-per-key |
| P1-7 | **No immutable ledger** — balances are derived from mutable status columns; a compensating entry (`P9`) is an `adjustmentPaise` field, not a ledger row | `earning.adjustmentPaise` |

### P2 — operational maturity

- No payout batching (one transfer per earning → cost per worker per job).
- No automatic retry/backoff for FAILED payouts (admin-only).
- Commission is global only — no per-employer, per-category or per-job override.
- `payment_transaction.reference` (UTR) is not unique → the same UTR can be recorded twice on different transactions.
- No kill switch / daily cap on payouts.
- No SMS/email receipt for money events beyond in-app notifications.

---

## 4. Proposed financial state machine and fund flow

### 4.1 States (extends M4, keeps every existing state)

```
EARNING     PENDING → ELIGIBLE → APPROVED → [FUNDED] → PROCESSING → PAID
                     ↘ ON_HOLD ↗            ↘ CANCELLED
COLLECTION  CREATED → PENDING → PAID → REFUNDED
                        ↘ FAILED / EXPIRED / CANCELLED
PAYOUT      PENDING → QUEUED → PROCESSING → PAID
                        ↘ FAILED → (retry, max N) → FAILED_FINAL
PAYOUT      PAID → REVERSED            (only via a refund/chargeback path)
REFUND      PENDING → SUCCEEDED / FAILED
DISPUTE     OPEN → UNDER_REVIEW → WON / LOST → (LOST ⇒ REFUND/REVERSAL)
```

`FUNDED` is the state the current model lacks: an earning is only payable once a **collection is confirmed PAID** (or an admin records an approved off-platform settlement). Today `APPROVED` is enough for manual settlement, which is correct for V1 but must not be enough once the platform holds the money.

### 4.2 Fund flow (proposed)

```
EMPLOYER ──Razorpay Order (gross)──▶ PROVIDER ──net of MDR, T+2──▶ PLATFORM ACCOUNT
                                                                     │
                                          ┌──────────────────────────┤
                                          ▼                          ▼
                                   PLATFORM COMMISSION          WORKER PAYOUT
                                   (invoice + GST)              (Route transfer /
                                                                RazorpayX payout)
```

**The platform must never hold worker money without a licensed arrangement.** Whether the balance between collection and payout sits with Razorpay (Route escrow/nodal) or with SWON is a **legal/compliance decision**, not an engineering one — see §7.

### 4.3 Ledger design (double-entry, append-only)

```
ledger_entry
  id, public_id
  entry_group_id      -- one business event = N balanced lines
  account             -- EMPLOYER_RECEIVABLE | PLATFORM_CLEARING | PLATFORM_REVENUE
                      -- | WORKER_PAYABLE | GATEWAY_FEES | TAX_PAYABLE | REFUND_CLEARING
  direction           -- DEBIT | CREDIT
  amount_paise        -- BIGINT, > 0
  currency
  ref_type            -- COLLECTION | PAYOUT | REFUND | ADJUSTMENT | FEE | TAX | DISPUTE
  ref_public_id
  occurred_at, created_at
  UNIQUE (entry_group_id, account, direction)   -- one line per account per event
```

Invariant enforced by a nightly check **and** a test: for every `entry_group_id`, `Σ DEBIT = Σ CREDIT`. Every existing money mutation (collection PAID, manual settlement, payout PAID/FAILED/REVERSED, refund) writes one balanced group inside the same transaction that changes the status column.

---

## 5. Required database changes

| Change | Why | Risk |
|---|---|---|
| `ledger_entry` (+ indexes on `ref_type, ref_public_id`) | auditable double-entry | additive |
| `worker_payout_account` (worker_id, provider_account_id, type BANK/UPI, masked ref, verification_status, verified_at) — replaces the opaque `recipient_ref` | Route/X requires a verified beneficiary | additive; `recipient_ref` stays for back-compat |
| `payout.idempotency_key` (unique) + `refund.idempotency_key` (unique) | P0-1 / P0-2 | additive |
| `payment_outbox` (payout_id, status, attempts, next_attempt_at, last_error) | P0-3: move transfers out of the request | additive |
| `provider_settlement` (provider, settlement_id unique, gross, fee, tax, net, utr, settled_at) + `provider_settlement_item` (settlement_id, transaction_id) | P1-2 reconciliation | additive |
| `commission_policy_history` (rate_bp, effective_from, created_by) | P1-6 | additive, backfill from `platform_config` |
| `dispute` (provider_dispute_id unique, transaction_id, amount, status, evidence_due_at) | P1-4 | additive |
| `invoice` / `credit_note` (+ GST fields, numbering) | P1-5 + tax | additive, numbering must be gap-free |
| `payment_transaction.reference` → unique per provider | P2 UTR double-record | needs a dedupe pass first |

**No destructive change is proposed.** `recipient_ref` and `adjustmentPaise` stay; they are superseded, not dropped.

---

## 6. Required API surface

Existing (keep): `POST /payments/orders`, `GET /payments/orders/:id`, `POST /payments/webhook/:provider`, `POST /earnings/approve`, `POST /earnings/mark-paid`, `GET /payments/payouts`, admin refund/retry/fail/release-hold.

New:

| Method | Path | Purpose |
|---|---|---|
| POST | `/payments/webhook/razorpay` | provider callback (signature `X-Razorpay-Signature`, raw body) |
| GET | `/employer/payments/orders/:id/receipt` | PDF receipt |
| GET | `/employer/invoices` · `/employer/invoices/:id` | GST invoice |
| POST | `/worker/payout-account` · `GET /worker/payout-account` | create/verify beneficiary |
| POST | `/admin/payouts/batch` | queue a batch |
| POST | `/admin/payouts/:id/retry` (exists) · `/admin/payouts/:id/cancel` | manual control |
| POST | `/admin/settlements/import` | upload provider statement (CSV/JSON) |
| GET | `/admin/reconciliation?date=` | matched / unmatched / variance |
| POST | `/admin/refunds` (partial) | partial refund by amount |
| GET | `/admin/ledger/entries?ref=` | inspect one event's balanced lines |
| POST | `/admin/payments/kill-switch` | disable payouts instantly |

---

## 7. Razorpay readiness

### 7.1 What the standard Payment Gateway covers — and what it cannot

| Need | Razorpay product | Status |
|---|---|---|
| Collect from employer (cards, UPI, netbanking) | **Payment Gateway** — Orders API + Checkout + webhooks | standard, requires KYC + activation |
| Refund a collection | Payment Gateway refunds API | standard |
| Pay a worker's bank/UPI | **Route** (marketplace linked accounts + transfers) **or** **RazorpayX Payouts** | **requires separate approval/onboarding** — not part of Gateway |
| Split one payment between workers + platform | Route transfers | requires marketplace approval |
| Hold funds until job completion | Route `on_hold` transfers | **do not assume** — availability depends on account approval |

**A standard Payment Gateway account alone cannot pay workers.** That is the single commercial fact this audit must make explicit.

### 7.2 Integration boundary (already correct)

The engine depends only on `PaymentGatewayPort` (`payment-gateway.port.ts`). A Razorpay adapter implements the same five methods and nothing else changes. Two additions are required to the port itself — this is a contract change, not a provider detail:

```ts
CreatePayoutInput.idempotencyKey: string   // provider-side dedupe (P0-1)
RefundInput.idempotencyKey: string         // provider-side dedupe (P0-2)
CreateCollectionInput.idempotencyKey: string // order create dedupe
```

### 7.3 Secrets

- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` — **backend only**, read from `.env`, never in the mobile bundle (`EXPO_PUBLIC_*` would inline them — the app needs only the publishable `key_id` returned per-order).
- Existing pattern to follow: `PAYMENT_WEBHOOK_SECRET` is already validated at boot (`configuration.ts:91-95`).
- Webhook verification must use the **raw request body** (signature is computed over bytes, not re-serialised JSON).

### 7.4 Approvals and business decisions still required

| # | Decision | Why it blocks |
|---|---|---|
| 1 | Razorpay account KYC + activation | nothing can be collected |
| 2 | **Route marketplace approval** *or* **RazorpayX current-account onboarding** | workers cannot be paid |
| 3 | Who bears the MDR (~2% cards, lower UPI): platform, employer, or worker | changes the commission maths and the invoice |
| 4 | GST treatment on commission (18%) + invoicing entity details | invoice table + tax fields |
| 5 | TDS applicability on worker payouts (194C/194J?) | payout net amount — needs a CA, not an engineer |
| 6 | Refund window + partial-refund policy | refund API + admin UI |
| 7 | Payout timing: per job completion, daily, or weekly batch | queue design + cash-flow |
| 8 | Whether SWON ever holds funds, or Razorpay settles directly to workers | **regulatory** — payment-aggregator rules apply if SWON holds money |
| 9 | Settlement cadence accepted (Gateway is typically T+2) | collects before paying workers ⇒ float requirement |
| 10 | Dispute/chargeback policy (who loses the money) | ledger + complaint integration |

Nothing in this list can be resolved from the repository.

---

## 8. Test cases required before go-live

**Security / authorisation**
1. Webhook without signature → 401, no state change.
2. Webhook with a valid signature over a *different* body → 401.
3. Replayed event (same `eventId`) → `{duplicate: true}`, exactly one state change.
4. Amount mismatch (provider amount ≠ order amount) → rejected, order unchanged.
5. Worker cannot approve, mark paid, refund, retry, or read another worker's payout.
6. Employer cannot touch another employer's earnings (404 not 403 — no existence leak).
7. `EXPO_PUBLIC_*` never contains a secret (build-time grep in CI).

**Idempotency (the P0s)**
8. Same `Idempotency-Key` twice on `mark-paid` → one transaction, same response.
9. Same key, different body → 409/conflict, no second write.
10. Payout retried after a provider timeout → provider receives **one** transfer (assert on the fake provider's call count).
11. Refund retried after timeout → one refund.
12. Concurrent webhook + admin retry → one payout attempt wins, the other becomes a no-op.

**Reconciliation**
13. `Σ net + Σ commission = Σ gross` for every collection (existing invariant, extended to the ledger).
14. Every `entry_group_id` balances (Σ debit = Σ credit), checked nightly and in tests.
15. Provider settlement import: matched / amount variance / missing in provider / missing internally → four distinct report buckets.
16. Refund reverses exactly the collected amount and no more.

**Refund / dispute**
17. Refund with a PAID payout present → refused (or requires a reversal path).
18. Partial refund → remaining balance refundable later; ledger balanced each time.
19. Chargeback → funds held, worker payout blocked, admin alerted.
20. Refund of a manual settlement (no provider payment id) → refused with a clear error.

**Payout**
21. Payout for an earning that is not APPROVED → blocked.
22. Payout for an earning whose collection is not PAID → blocked (new `FUNDED` wall).
23. Payout while a complaint holds the earning → blocked.
24. Beneficiary not verified → blocked with an actionable error.
25. Batch payout of 50 earnings → 50 payouts, one settlement report line each, no duplicates on rerun.
26. Kill switch on → every payout call refused, queue preserved.

---

## 9. Phased plan

### Phase A — safe to build now, no provider account needed

1. Extend the port with `idempotencyKey` on collection/payout/refund; persist it (unique columns) and pass it to adapters.
2. Move payout execution out of the webhook into `payment_outbox` + a worker with attempts/backoff/dead-letter.
3. Add `ledger_entry` + write balanced groups inside the existing money transactions; add the nightly invariant check.
4. Add `FUNDED` gating: payouts require a PAID collection.
5. Reconciliation: `provider_settlement` import + `GET /admin/reconciliation` + a discrepancy report.
6. Commission policy history table + admin editor for effective-dated rates.
7. Employer invoice/receipt PDFs + GST fields (still zero-rated until the tax decision).
8. All test cases in §8 that can run against the mock adapter.
9. Kill switch + daily payout cap.

Everything above is additive, reversible and testable against the mock adapter — no real money, no provider approval.

### Phase B — provider-dependent (starts only after §7.4 items 1–2 are approved)

1. `RazorpayGatewayAdapter` (Orders, signature verification on the raw body, refunds) behind a feature flag per environment.
2. Webhook path `POST /payments/webhook/razorpay`, signature `X-Razorpay-Signature`, plus a sandbox test key set.
3. Route/RazorpayX payout adapter: beneficiary creation, transfer, status polling, webhook reconciliation.
4. Sandbox end-to-end: collect → confirm → payout → reconcile, with the §8 suite green.

### Phase C — go-live

1. Small-value live pilot with one friendly employer and 2–3 workers.
2. Daily reconciliation review for the first two weeks.
3. Payout limits raised only after two clean weeks.

---

## 10. Bottom line

The **accounting core is genuinely well built**: integer paise everywhere, commission snapshotted and never recomputed, explicit status walls, ownership checks, idempotency on every money-mutating API, a webhook that claims its event before applying it, refunds that reverse payouts, and a mock adapter that made all of this testable without a provider.

What is missing is not bookkeeping — it is **money movement**: a real adapter, a verified payout destination, a queue that cannot double-pay, a ledger that proves itself, and reconciliation against a provider statement. Two of those gaps (double payout, double refund) are P0 precisely because the mock adapter can never reveal them.

**No code or data was changed by this audit.** Money movement stays off until §7.4 items 1–2 exist and Phase A is merged and reviewed.
