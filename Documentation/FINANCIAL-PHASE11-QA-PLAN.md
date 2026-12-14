# SWON Finance — Phase 11 QA Plan

Date: 2026-10-28 · Independent verification of Phases 1–10 · Nothing committed or deployed.

## Environment

| Item | Value |
|---|---|
| Runtime | Node v26.7.0, Windows, backend via NestJS/tsx |
| Database | Disposable MySQL 8.4.9 on 127.0.0.1:3399, schema `workbridge_qa` (created and dropped for this run) |
| Provider | `PAYMENT_PROVIDER=disabled` (effective runtime config, verified in `configuration.ts`); `PAYOUTS_ENABLED` unset → false |
| Admin UI | Vite build only; no browser session available in this CLI run |
| Repo state | 49 changed/untracked files pre-existing; preserved, nothing reverted, nothing committed |

## Method

1. Baseline: capture git state, run the four suites, record failures.
2. Black-box API probes added to the finance E2E harness (`test/payments-phase1.e2e-spec.ts`,
   `Phase 11 QA — independent probes`) because it already owns realistic fixtures: employer,
   worker, admin, a confirmed collection, payouts, refunds and imported settlements.
3. Assertions were written against the **correct** behaviour, not the implementation, so a
   mismatch exposes a defect rather than confirming the code.
4. Fix only reproducible, safe defects; rerun targeted probes, then the full unit and E2E suites,
   then tsc/lint/build.

## Matrix covered

| Actor | Finance endpoints | Expectation |
|---|---|---|
| Anonymous | ledger, overview, periods, adjustments, reconciliation items, ops-alerts | 401 |
| Worker | same six | 403 |
| Employer | same six | 403 |
| Admin | all six + writes | 200/201 |
| Second admin | approval above threshold | **not exercised end-to-end** (single admin identity in the E2E env); covered by unit tests |

## Invariants under test

Every event balances; entries sum to stored totals; amounts are positive integers; accounts are in
the chart; status changes and postings share a transaction; repeats are no-ops; closed periods are
immutable; reconciliation never rewrites internal amounts; ambiguous payouts never auto-retry.

## Gates

PASS requires: regression suites green, new probes green, no P0/P1 open, migrations apply to a
fresh DB, type/lint/build clean, provider-disabled verified, no production access. Browser testing
is an explicit outstanding gate if not performed.
