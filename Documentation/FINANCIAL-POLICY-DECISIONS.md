# SWON Finance — Policy Decisions Required

Every item below is a **business / accountant / legal** decision. Code either implements the
safe default or refuses the operation; nothing here is guessed.

## 1. Who bears payment-provider fees

- **Current:** fees are booked to `GATEWAY_FEES` only from an imported settlement statement.
  Collections assume the employer paid the gross wage; workers receive gross − commission.
- **Options:** SWON absorbs the fee (current posting), or the fee is charged to the employer
  (needs a separate line on the collection and an invoice), or deducted from the worker's net
  (changes the wage rule — not recommended).
- **Implication:** if the employer bears it, the collection posting needs a fee leg and the
  amount charged must include MDR; refunds must not refund a non-refundable fee blindly.
- **Needs:** owner + accountant. **Test once decided:** collection posting with fee leg,
  refund with non-refundable fee, settlement reconciliation fee mismatch.

## 2. GST / TDS

- **Current:** nothing is booked. `TAX_PAYABLE` only ever holds input tax on provider fees from
  a statement. No rate, no registration assumption, no invoice.
- **Options:** register and charge GST on commission (18% typical — **not assumed**); TDS under
  194C/194J on payouts; both; neither at current scale.
- **Implication:** rates, place of supply, invoice numbering, and who remits are all decisions.
  Booking them early would create a liability the business may not owe.
- **Needs:** CA opinion. **Test once decided:** tax legs, invoice generation, period tax report.

## 3. Commission owed on manual settlements

- **Current:** `EMPLOYER_RECEIVABLE` accumulates and there is no way to collect it through the
  platform. The only permitted adjustment (`EMPLOYER_RECEIVABLE_COLLECTED`) records cash when it
  actually arrives.
- **Options:** collect via the gateway (new collection type), net against future postings,
  write off after N days (needs a bad-debt policy and an approved adjustment type).
- **Needs:** owner decision. **Test once decided:** collection-of-receivable flow or write-off.

## 4. Refunds after a worker has been paid

- **Current:** refused (`assertRefundEligible`). `REFUND_CLEARING` is reserved but unused.
- **Options:** keep prohibited (simplest, recommended until volume justifies otherwise), or
  recover from the platform's own funds with a recovery flow and a new posting.
- **Needs:** owner + accountant. **Test once decided:** refund of a paid collection, recovery
  posting, worker notification.

## 5. Chargebacks and disputes

- **Current:** unmodelled. A chargeback would appear only as an unmatched provider row.
- **Options:** treat as a reversed collection with a dispute case, or as a receivable from the
  employer. Both need a posting design and a provider webhook mapping.
- **Needs:** provider contract terms. **Test once decided:** chargeback posting + settlement match.

## 6. Matching when the provider reference is missing

- **Current:** matching is by `provider_transaction_id` only. Amount/date similarity is
  **never** used as identity (non-negotiable rule 5).
- **Options:** UTR matching, or a manual match workflow with an audited operator decision.
- **Needs:** provider statement inspection. **Test once decided:** manual match + evidence.

## 7. Adjustment approval and materiality

- **Current:** threshold `ADJUSTMENT_APPROVAL_THRESHOLD_PAISE` (default ₹5,000); requester may
  auto-post below it; at/above it a **different** admin must approve. Hard cap
  `ADJUSTMENT_MAX_PAISE` (default ₹1,00,000).
- **Needs:** owner sign-off on the numbers. **Test:** threshold boundary, self-approval refusal.

## 8. Retention

- **Current:** ledger and audit rows are append-only and never pruned. Periods snapshot forever.
- **Options:** statutory minimum (typically 8 years for books), archival to cold storage.
- **Needs:** CA/legal. **Test once decided:** archival job leaves balances reproducible.

## 9. Provider-specific mapping

- **Current:** a provider-neutral CSV format. No Razorpay mapping exists.
- **Needs:** official statement schema + API docs. **Test once decided:** mapping fixtures.
