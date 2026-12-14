# SWON Finance — Phase 12 QA Gate Report

Date: 2026-10-29 · Independent closure of the Phase 11 gaps · Nothing committed, deployed or run
against production.

## 1. Environment

| Item | Value |
|---|---|
| Runtime | Node v26.7.0, Windows, NestJS backend under vitest/tsx |
| Database | Disposable MySQL 8.4.9 on 127.0.0.1:3399 — schemas `workbridge_qa` (tested), `workbridge_qa_restore` (drill), both destroyed afterwards |
| Provider | `PAYMENT_PROVIDER=disabled`; payouts disabled (`PAYOUTS_ENABLED` unset → false), verified in config |
| Repo | HEAD `d9f178e`; all pre-existing changes preserved; no commit, push or deploy |
| Browser | none available in this session |

## 2. Gate results

| Task | Gate | Status | Evidence |
|---|---|---|---|
| A | Browser testing, six finance tabs | **BLOCKED / NOT TESTED** | no browser session; API + Vite not served. Build alone is not browser evidence |
| B | Two-person approval over HTTP | **PASS** | see §3 |
| C | QA-04 provenance regression | **PASS** | see §4 |
| D | Modest load probe | **PARTIAL** | see §5 — functional evidence, not capacity |
| E | Backup / restore drill | **PASS after fix** | see §6 (first attempt failed → QA-06) |
| F | Full regression | **PASS** | see §7 |

## 3. Two-person approval (real HTTP, two admin identities)

Both admins authenticated via the normal OTP flow; the second number was added to the E2E
`ADMIN_PHONES` whitelist (test configuration only).

- requester creates ₹6,000 (> ₹5,000 threshold) → `PENDING_APPROVAL`, zero ledger events
- self-approval → 403
- other admin approves → `POSTED`; event balances at 600000 paise with
  `DEBIT PLATFORM_CLEARING` / `CREDIT EMPLOYER_RECEIVABLE`; `ADJUSTMENT_POSTED` audit row present
- re-approve → 409, single event
- **concurrent** approvals → [200, 409], single posting
- employer/worker approval → 403, request unchanged and unposted

## 4. QA-04 regression

Unit test asserts `provenance.ledgerEntries` equals the **5** entries returned by the ledger entry
count and **not** the 2 accounts with period movement, and asserts the count call is scoped to the
period's `occurredAt` window.

## 5. Load probe (modest, single client, 296 events)

| Endpoint | Latency |
|---|---|
| Ledger list (limit 25) | 11 ms |
| Finance overview | 14 ms |
| Reconciliation items (limit 25) | 7 ms |
| Integrity sweep (dry run) | 43 ms |

No concurrency, small dataset, local MySQL. **No production capacity is claimed.**

## 6. Backup / restore drill

`mysqldump --single-transaction --routines --triggers` → restore into a separate schema.

- **First attempt: FAILED** — the append-only trigger's dump could not be replayed
  (`ERROR 1064`), and the import aborted leaving a partially restored database. Raised as **QA-06
  (P1): backups were not restorable.**
- **Fix:** migration `20261029120000_ledger_trigger_roundtrip` recreates the trigger with a
  `BEGIN … END` body (same rule, same message).
- **Re-drill:** restore completed in **4 s**; 311 events, 652 entries, 35,020,000 paise total
  debits, 1 closed period, 10 settlement items and 18 migration rows identical; trigger present and
  still rejecting `UPDATE ledger_entry` (error 1644).

The drill ran on the disposable database only. The VPS is production and was not used.

## 7. Regression (final)

| Check | Result |
|---|---|
| Unit | **405/405**, 31 files |
| E2E (MySQL 8.4.9) | **152/152**, 14 files |
| `tsc --noEmit` | 0 errors |
| `oxlint --type-aware` | 0 warnings |
| Admin build | `tsc --noEmit && vite build` clean |
| Migrations | 18 applied to a fresh disposable database |

## 8. Defects in this phase

| ID | Sev | Title | Status |
|---|---|---|---|
| QA-05 | P2 | Concurrent approvals both returned 200 | Fixed (compare-and-set) + regression |
| QA-06 | P1 | Backup not restorable due to trigger definition | Fixed (trigger round-trip migration) + drill |
| QA-07 | P3 (test) | Load seeding collided with close + duplicate checks | Fixed in test data |

No P0 open. One P1 was found and closed.

## 9. Security notes

Role matrix re-verified over HTTP (401/403/403/200 across six finance routes plus write paths).
Approval separation enforced server-side (requester ≠ approver) and now race-safe. No secrets in
responses, fixtures or reports. No new dependency added. No provider call made anywhere.

## 10. Not tested / blocked

- **Browser UI (all six tabs)** — BLOCKED, no browser session. This is the only functional gate
  still open.
- **Two-person approval on the real environment** — the HTTP proof used a disposable DB; the
  production admin roster still needs a second authorized admin.
- **Backup drill on the VPS** — deliberately not run (production host); the operator checklist in
  `FINANCIAL-OPERATIONS-RUNBOOK.md` §8 is the substitute.
- **Provider sandbox** — no credentials, and live calls are forbidden in this phase.
- **Alert delivery to a human** — no channel configured; DB rows and logs only.

## 11. Confirmations

No production system, database, credential or migration was touched. No live provider call. No real
money moved. Nothing was committed, pushed or deployed. Provider and payouts stayed disabled
throughout.

## 12. Recommendation

**CONDITIONAL PASS.**

The financial backend is verified: ledger invariants, two-person approval (including a real
concurrency race), idempotency, authorization, migration on a fresh database, and a backup that
restores with identical balances and an intact append-only guard. Two real defects were found and
fixed, one of them (QA-06) material to disaster recovery.

It is **not** production-ready until:
1. the six admin tabs are exercised in a browser (the outstanding gate);
2. a second authorized admin exists in the real environment and approves one adjustment;
3. cron + an alert channel are configured and a week of clean sweeps is collected;
4. the accountant signs off on one closed month;
5. the policy decisions in `FINANCIAL-POLICY-DECISIONS.md` are approved.
