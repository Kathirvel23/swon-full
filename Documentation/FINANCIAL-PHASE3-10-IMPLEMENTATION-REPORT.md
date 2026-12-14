# SWON Finance — Phases 3–10 Implementation Report

Date: 2026-10-28 · Branch `main` · Base `d9f178e` · **Nothing committed, deployed or migrated in production.**

## 1. What was delivered

| Phase | Delivered | Evidence |
|---|---|---|
| 3.1 | Single-flight run lock, sweep provenance (`source`, `duration_ms`), cron contract, overlap-safe API | lock unit tests; `ops_run_lock` unique PK |
| 3.2 | `ops_alert` with dedupe/cooldown/recovery; sweep raises and resolves `INTEGRITY_*` codes | alert unit tests (raise, cooldown, re-open, prefix-scoped resolve) |
| 3.3 | Typed adjustment workflow: request → approve/reject → post → reverse; two-person rule; closed-period guard; idempotent; no ledger editor | 8 unit tests + e2e (post, replay, 403, reversed legs) |
| 3.4 | IST month report (opening/movement/closing per account), trial balance, exceptions, DRAFT/REVIEWED/CLOSED, CSV | 6 unit tests + e2e close/idempotent/CSV |
| 4 | `FINANCIAL-POLICY-DECISIONS.md` — 9 decisions with options and approvals | document |
| 5 | Provider boundary unchanged and documented; mock/disabled capabilities; no live code | `FINANCIAL-PROVIDER-INTEGRATION.md` |
| 6–7 | Collection/payout lifecycles preserved and re-verified; returned-transfer reversal; no blind retry | Phase 1/2 suites + e2e |
| 8 | Finance routes admin-only; append-only trigger; no secrets in logs/payloads; idempotency tested | e2e 403s; SQL trigger proof |
| 9 | Readiness gates + runbook | `FINANCIAL-PRODUCTION-READINESS.md`, `FINANCIAL-OPERATIONS-RUNBOOK.md` |
| 10 | `/admin/finance/overview`, period reports, CSV export, dashboard tabs (Overview, Ledger, Reconciliation, Monthly close, Adjustments, Payout exceptions) | admin build clean; e2e summary |

## 2. Files changed (this phase)

Backend new: `src/finance/financial-period.service.ts`, `src/finance/ops-alert.service.ts`,
`src/finance/ops-run-lock.service.ts`, `src/ledger/adjustment.service.ts`, `src/ops/ops.module.ts`,
`src/finance/__tests__/finance-operations.spec.ts`,
`prisma/migrations/20261028200000_finance_operations/`.

Backend modified: `prisma/schema.prisma` (OpsRunLock, OpsAlert, FinancialAdjustment,
FinancialPeriod, run provenance), `src/ledger/ledger-integrity.service.ts` (lock, alerts,
source, duration), `src/ledger/ledger.module.ts`, `src/finance/finance.module.ts`,
`src/finance/finance.controller.ts` (periods, adjustments, alerts, overview, CSV),
`src/config/configuration.ts` (finance thresholds), `.env.example`,
`test/payments-phase1.e2e-spec.ts` (3 Phase 3 e2e tests).

Admin: `src/FinanceOps.tsx` (new), `src/FinancePhase2.tsx` (tabs), `src/App.tsx` (unchanged nav),
`dist/` rebuilt.

## 3. Migrations

`20261028200000_finance_operations` — additive: `ALTER ledger_integrity_run ADD source, duration_ms`;
new `ops_run_lock`, `ops_alert`, `financial_adjustment`, `financial_period` with CHECK constraints
(balanced status sets, positive adjustment amount). Applied cleanly on a disposable MySQL 8.4.9.

## 4. Test results (executed)

- Backend unit: **404/404** (31 files) — includes 20 new finance-operations tests
- E2E (MySQL 8.4.9): **141/141**, 14 files, **two consecutive runs**
- `tsc --noEmit`: 0 errors · `oxlint --type-aware`: 0 warnings
- Admin: `tsc --noEmit && vite build` clean
- Fresh-database migrations: 17 applied

## 5. Security and accounting controls verified

- Every finance route is `@Roles('admin')`; employer/worker tokens receive 403 (e2e).
- Ledger entries cannot be updated (trigger, error 1644) and unbalanced events cannot exist (CHECK 3819).
- Adjustment accounts are chosen by the server from a fixed type map — the API has no
  debit/credit inputs.
- Self-approval is refused; the approver is recorded; posting and audit share one transaction.
- Closed periods block adjustments and refuse re-close with different totals.
- No secret is logged or returned; provider references remain opaque.
- No outbound payment-provider call exists in any test or runtime path while the provider is disabled.

## 6. Blocked (needs humans, credentials or provider access)

1. Cron installation and alert delivery channel.
2. Razorpay account, keys, Route/RazorpayX approval, statement schema.
3. Nine policy decisions (fees, GST/TDS, receivables, post-payout refunds, chargebacks, matching
   policy, adjustment materiality sign-off, retention, provider mapping).
4. Backup/restore drill and accountant sign-off on the first month.
5. Live sandbox verification — impossible without credentials; not claimed.

## 7. Not executed

- No production migration, deployment or restart.
- No provider sandbox call (no credentials; forbidden in this phase).
- No load test of the sweep at production data volume.
- Admin UI not clicked through in a browser (build verified; no browser session here).

## 8. Deployment steps (when authorised)

```
cd /var/www/swon/Backend
npx prisma migrate deploy        # additive
npx prisma generate && npm run build
systemctl restart swon-backend
curl -s https://api.swon.in/api/v1/health
# then, once: POST /admin/ledger-backfill (dry run → real)
# then install the cron from the runbook
```

Rollback limitation: reversible only **before** financial postings exist. After that, restore
from backup — dropping ledger tables destroys the audit trail.

## 9. Confirmation

- No live external payment service was contacted.
- No production database was accessed or mutated.
- No deployment occurred and nothing was committed.
- Real-money collection, payout and refund remain disabled: the provider is `disabled`, payouts
  default off, and the enabled flag is forced off while the adapter is unavailable.
