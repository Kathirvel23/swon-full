# SWON Finance — Phase 11 QA Results

## 1. Baseline (before any change)

| Check | Result |
|---|---|
| `npx vitest run` (unit) | 404/404, 31 files |
| `npx vitest run --config vitest.config.e2e.ts` | 141/141, 14 files |
| `npx tsc -p tsconfig.json --noEmit` | 0 errors |
| `npx oxlint --type-aware src/ test/` | 0 warnings |
| Admin `npm run build` | clean |
| `prisma migrate deploy` on fresh `workbridge_qa` | 17 migrations applied |

## 2. After the fix loop (final)

| Check | Result |
|---|---|
| Unit | **404/404** (31 files) |
| E2E on MySQL 8.4.9 | **148/148** (14 files), run twice consecutively |
| New QA probes | 7, all passing after fixes (3 failed initially — see defects) |
| `tsc --noEmit` | 0 errors |
| `oxlint --type-aware` | 0 warnings |
| Admin build | `tsc --noEmit && vite build` clean |

## 3. Role / endpoint matrix (executed, real HTTP)

Six finance read routes × three unauthenticated/unauthorised actors = 18 assertions:
anonymous → 401, worker → 403, employer → 403, admin → 200. Writes: adjustments POST from a
worker → 403; reconciliation import from an employer → 403 (Phase 2 block).

## 4. Ledger invariants (executed against the live test DB)

- Every `ledger_event` has `debit_paise == credit_paise`.
- `entries.length == entry_count` for every event.
- Entry debits sum to `debit_paise`; credits to `credit_paise`.
- Every entry amount > 0; every account in the chart.
- Duplicate `event_key` cannot post twice (unique key + service check).
- `UPDATE ledger_entry` rejected by trigger (SQL proof, error 1644).
- Unbalanced insert rejected by CHECK (error 3819); negative amount rejected (3819).
- Repeat collection confirmation does not duplicate the ledger event (409 + count assertion).
- Adjustments post only through the typed workflow; no ledger write endpoint exists.

## 5. Concurrency / idempotency

- Two simultaneous adjustment requests with one idempotency key → both 201, **one** row, **zero**
  ledger events (above threshold). Verified by count queries.
- Duplicate webhook/confirm → single payout job and single ledger event (Phase 1/2 suites).
- Concurrent claim on the payout queue → one winner (unit CAS tests).
- Integrity sweep single-flight + stale-lock reclaim (unit tests).
- Period close repeat → idempotent when totals unchanged; refused when they changed.

## 6. Browser testing

**NOT TESTED IN BROWSER.** No browser session was available in this environment. The admin bundle
builds (`tsc --noEmit && vite build`, 41 modules) but navigation, loading/empty/error states, the
approve/reject and close flows, CSV download, and console errors were **not** clicked through.
This remains an outstanding release gate.

## 7. Performance

**NOT MEASURED.** No load test was run; timings observed in functional tests (integrity sweep
sub-second on ~25 events, period report single-digit ms in unit fakes) are **not** capacity
evidence. Production capacity is unknown.

## 8. Security checks performed

- Role separation on every finance route (401/403 matrix above).
- No ledger mutation endpoint; adjustments cannot choose accounts.
- Self-approval refused (unit test); requester/approver recorded.
- Closed periods reject adjustments and re-close with changed totals.
- Secrets: no credential appears in responses, logs or test fixtures; provider references opaque.
- CSV import validates header, integer paise, currency, duplicate references, and rejects the
  whole file — verified no batch is created on a malformed file.
- Not performed: penetration testing, dependency CVE scan, IDOR sweep across every object type,
  rate-limit probing.

## 9. Blocked / not run

| Item | Status | Needs |
|---|---|---|
| Two-person approval end-to-end | PARTIAL (unit only) | a second admin identity in the test env |
| Browser UI flows | NOT TESTED | browser session |
| Load / performance | NOT TESTED | load harness, realistic data volume |
| Backup/restore drill | NOT TESTED | disposable host |
| Alert delivery (email/Slack) | NOT APPLICABLE | channel not configured; DB alert rows verified |
| Provider sandbox | BLOCKED | credentials and provider approval |

## 10. Confirmations

No production system, database or migration was touched. No live provider call was made. No real
money moved. Nothing was committed, pushed or deployed. `PAYMENT_PROVIDER=disabled` and payouts
disabled throughout.

---

# Phase 12 QA gate closure (2026-10-29)

## A. Two-person approval over HTTP — PASS

Second admin identity `+91…0112` added to the E2E `ADMIN_PHONES` whitelist; both admins logged in
through the real OTP flow. Executed (`Phase 12 — two-person adjustment approval over HTTP`):

- A creates a ₹6,000 adjustment (above the ₹5,000 configured threshold) → `PENDING_APPROVAL`,
  **no ledger event**.
- A approves own request → **403**.
- B approves → **200 POSTED**; `approvedByAccountId` is B; ledger event debits = credits =
  600000 paise with exactly `DEBIT PLATFORM_CLEARING` / `CREDIT EMPLOYER_RECEIVABLE`;
  one `ADJUSTMENT_POSTED` audit row.
- B re-approves → **409**, still one event.
- Concurrent approvals by B (two requests in parallel) → **[200, 409]**, exactly one posting.
- Employer/worker approval attempts → **403**, request stays `PENDING_APPROVAL`, no event.

## B. QA-04 regression — PASS

New unit test proves `provenance.ledgerEntries` is an **entry count** (stub returns 5) and not the
number of accounts with movement (2), and asserts the count is sourced from
`ledgerEntry.count({ where: { event: { occurredAt: … } } })`.

## C. Load probe (modest, single client) — PARTIAL

296 ledger events, 1 concurrent client, all figures end-to-end HTTP against the disposable DB:

| Endpoint | Latency |
|---|---|
| `GET /admin/ledger?limit=25` | 11 ms |
| `GET /admin/finance/overview` | 14 ms |
| `GET /admin/reconciliation/items?limit=25` | 7 ms |
| `POST /admin/ledger-integrity/check` (dry run, ~300 events) | 43 ms |

This is **not** a capacity statement: one client, no concurrency, small dataset, local MySQL.

## D. Backup / restore drill (disposable DB) — PASS after fix

`mysqldump --single-transaction --routines --triggers workbridge_qa` → restore into
`workbridge_qa_restore`: **4 seconds**, identical counts (311 events, 652 entries, 35,020,000 paise
debits, 1 period, 10 settlement items, 18 migration rows), trigger present, `UPDATE ledger_entry`
still rejected (error 1644).

The first attempt **failed** — see QA-06: the append-only trigger's dump was not replayable, and
the import aborted leaving a partially restored database. Fixed with migration
`20261029120000_ledger_trigger_roundtrip` (BEGIN…END body) and re-drilled green.

## E. Browser testing — BLOCKED

No browser session was available, and the API + Vite dev server were not served in this
environment. The admin bundle builds, but **no tab was exercised in a browser**. This remains the
single outstanding gate; the UI is NOT VERIFIED.

## Final counts after Phase 12

Unit **405/405** (31 files) · E2E **152/152** (14 files) · `tsc` 0 · `oxlint` 0 · Admin build clean ·
18 migrations applied to a fresh disposable database.
