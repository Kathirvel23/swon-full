# SWON Finance — Phases 3–10 Execution Record

Date: 2026-10-28 · Branch `main` · Nothing committed, deployed, or run against production.

## Dependency map

```
Phase 1 (safety)  ── payout queue, idempotency, kill switch
      │
Phase 2 (books)   ── ledger, integrity, settlement import, reconciliation
      │
      ├── Phase 3.1 lock + provenance ──► Phase 3.2 alerts ──► Phase 3.4 close
      ├── Phase 3.3 adjustments ───────► (needs closed-period guard from 3.4)
      ├── Phase 5 provider adapter ────► Phase 6 collection lifecycle (blocked on credentials)
      ├── Phase 7 payout lifecycle ────► blocked on provider + bank onboarding
      ├── Phase 8 security ────────────► Phase 9 readiness gates
      └── Phase 10 analytics ──────────► reads ledger + domain tables only
```

## Status by phase

| Phase | Status | What exists | What is blocked |
|---|---|---|---|
| 3.1 scheduled integrity | **Implemented** | single-flight lock (`ops_run_lock`), `source`/`durationMs` on runs, cron instructions, overlap-safe API | No in-process scheduler; cron must be installed by ops |
| 3.2 alerting | **Implemented** | `ops_alert` with dedupe, cooldown, recovery, severity; admin list + dashboard | Delivery is pull-based (dashboard/log). Email/SMS gateway not assumed |
| 3.3 adjustments | **Implemented (one type)** | request → approve/reject → post → reverse; fixed account mapping; two-person rule; closed-period guard | Other treatments need accountant approval (see policy doc) |
| 3.4 monthly close | **Implemented** | IST month report, trial balance, exceptions, snapshot on close, CSV, DRAFT/REVIEWED/CLOSED | Accountant sign-off process is human |
| 4 policy | **Documented** | `FINANCIAL-POLICY-DECISIONS.md` with options and required approvals | Decisions are business/tax/legal, not code |
| 5 provider adapter | **Boundary only** | `PaymentGatewayPort` + mock (dedupe-simulating) + disabled; capability flags; no live code | Razorpay account, credentials, approved product set |
| 6 collection lifecycle | **Existing + verified** | create → webhook → ledger → payouts queued; duplicate/replay protection; refund with durable intent | Polling/verification against a real provider |
| 7 payout lifecycle | **Existing + hardened** | queue, CAS claim, ambiguity → reconcile, returned-transfer reversal, dead-letter visibility, no blind retry | Provider acceptance vs completion, bank/UPI beneficiary onboarding |
| 8 security | **Audited + tested** | admin-only finance routes, append-only ledger trigger, secret-free logs, idempotency, authz e2e | External pen test, dependency audit of provider SDKs (none added) |
| 9 readiness | **Documented** | `FINANCIAL-PRODUCTION-READINESS.md` gates and checklists | Live sandbox verification, backup drill on the real host |
| 10 analytics | **Implemented** | `/admin/finance/overview`, period reports, CSV, dashboard tabs | No forecasting (out of scope by instruction) |

## Safe defaults kept

- `PAYMENT_PROVIDER=disabled` → adapter unavailable → payout queue parks before any call.
- `PAYOUTS_ENABLED` defaults false and is forced off while the provider is disabled.
- Adjustments are capped and typed; no free-form ledger write endpoint exists anywhere.
- Closing a period refuses an unbalanced trial balance and refuses to re-close changed figures.
