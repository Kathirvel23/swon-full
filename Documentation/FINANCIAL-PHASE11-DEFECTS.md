# SWON Finance — Phase 11 Defects

| ID | Sev | Title | Status |
|---|---|---|---|
| QA-01 | P2 | Invalid date filter silently ignored on finance reads | **Fixed** |
| QA-02 | P2 | Finance overview applied the date range to some totals but not payouts | **Fixed** |
| QA-03 | P2 | Monthly report reported a fabricated `0` for unmatched collections | **Fixed** |
| QA-04 | P3 | Report provenance counted accounts, labelled them entries | **Fixed** |

---

## QA-01 — Invalid date filter ignored (P2)

- **Repro:** `GET /api/v1/admin/ledger?from=not-a-date` as admin.
- **Expected:** 422 — a filter typo must not widen a financial report.
- **Actual:** 200 with unfiltered events.
- **Root cause:** `parseDate()` in `src/finance/finance.controller.ts` returned `undefined` for an
  unparseable date, so the filter vanished.
- **Impact:** a mistyped report silently covers all time — misleading figures handed to an
  accountant. No data mutated.
- **Fix:** `parseDate` now throws `ApiError('VALIDATION_FAILED', …)`.
- **Regression:** E2E probe "rejects a malformed date filter instead of silently ignoring it".
- **Retest:** PASS.

## QA-02 — Overview range applied inconsistently (P2)

- **Repro:** `GET /api/v1/admin/finance/overview?from=2030-01-01`.
- **Expected:** no collections and **no paid payouts** in a range with no transactions.
- **Actual:** `collections.count = 0` but `payouts.totalPaise = 380000` (all-time) while
  `payouts.byStatus` was range-filtered.
- **Root cause:** the total aggregate omitted the `paidAt` range that the grouped query applied.
- **Impact:** a period report could show payouts that did not happen in that period.
- **Fix:** the aggregate now receives the same range.
- **Regression:** E2E probe "applies the overview date range to every figure it reports".
- **Retest:** PASS.

## QA-03 — Fabricated zero in the monthly report (P2)

- **Repro:** `GET /api/v1/admin/periods/2026-10` with collections present and settlement imports
  that left unmatched rows.
- **Expected:** a computed count of collections missing from any statement.
- **Actual:** `exceptions.unmatchedInternalCollections = 0`, hardcoded.
- **Root cause:** placeholder left in `FinancialPeriodService.report()`.
- **Impact:** a financial report claiming zero unmatched collections when some exist — exactly the
  class of error reconciliation exists to prevent.
- **Fix:** counts PAID/REFUNDED collections in the period whose `provider_payment_id` is absent
  from imported settlement items.
- **Regression:** E2E probe "reports the real count of collections missing from any statement".
- **Retest:** PASS.

## QA-04 — Provenance mislabelled (P3)

- **Repro:** period report `provenance.ledgerEntries`.
- **Expected:** the number of ledger entries in the period.
- **Actual:** the number of accounts with movement (≤ 7).
- **Impact:** provenance understated the record count; no financial total affected.
- **Fix:** real `ledgerEntry.count()` for the period.
- **Regression:** covered by the period report unit tests (totals/CSV); no dedicated probe —
  noted as a coverage gap.

---

## Observations (not defects, not fixed)

1. **Two-person approval is unit-tested only.** The E2E environment has one admin identity, so the
   approve-by-a-different-admin path is proven in `finance-operations.spec.ts` but not over HTTP.
2. **Alert delivery is pull-based.** `ops_alert` rows and ERROR logs exist; no email/Slack channel
   is configured, so "notification" means "visible in the console".
3. **Statement upload is a JSON CSV string.** The API body limit constrains very large statements
   (thousands of rows). Not measured; a multipart upload would be the production shape.
4. **No browser verification** — the largest outstanding gate.

---

# Phase 12 findings

| ID | Sev | Title | Status |
|---|---|---|---|
| QA-05 | P2 | Two concurrent approvals both succeeded (no compare-and-set) | **Fixed** |
| QA-06 | P1 | `mysqldump` output was not restorable — backup drill failed | **Fixed** |
| QA-07 | P3 (test) | Perf seeding collided with a closed period and duplicate-event checks | **Fixed (test)** |

## QA-05 — Concurrent approvals both returned 200

- **Repro:** create an above-threshold adjustment, fire two `approve` calls in parallel as admin B.
- **Expected:** one 200, one 409, exactly one ledger event.
- **Actual:** both 200; the second write could overwrite `ledger_event_public_id`.
- **Root cause:** `approve()` read the row, then wrote unconditionally; the ledger deduped the
  posting but the state machine did not.
- **Fix:** compare-and-set `updateMany({ where: { id, status: 'PENDING_APPROVAL' } })`; loser → 409.
- **Regression:** E2E "settles a concurrent approval race with exactly one posting".
- **Retest:** PASS.

## QA-06 — Backup was not restorable (P1)

- **Repro:** `mysqldump --triggers workbridge_qa > dump.sql` then `mysql workbridge_qa_restore < dump.sql`.
- **Expected:** clean restore of schema, data, triggers.
- **Actual:** `ERROR 1064 … near ' */'` at the trigger definition; import aborted mid-schema, so
  `ledger_event` did not exist in the restored database — a **silently partial backup**.
- **Root cause:** the trigger body was a bare `SIGNAL …;` statement; mysqldump emits it inside a
  versioned comment whose inner semicolon terminates the statement early on replay.
- **Impact:** backups (the last line of defence for the ledger) could not be restored. No live data
  was affected; this was found in a drill.
- **Fix:** migration `20261029120000_ledger_trigger_roundtrip` recreates the trigger with a
  `BEGIN … END` body. Rule and error message unchanged.
- **Regression:** the drill itself (documented in the runbook) — restore now completes in 4 s with
  identical counts and the trigger still rejecting updates.
- **Retest:** PASS.

## QA-07 — Test-data collision (P3, test only)

The load probe seeded events into the month a close test had already closed, and reused references
across runs, producing `DUPLICATE_EVENT` integrity findings. Fixed by seeding into an untouched
month (2025-06) with per-run unique references. No product behaviour involved.
