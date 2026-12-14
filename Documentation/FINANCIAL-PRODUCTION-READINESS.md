# SWON Finance — Production Readiness and Release Gates

Nothing here has been executed against production. Status reflects what was actually verified in
the repository on 2026-10-28.

## A. Test evidence (executed)

| Check | Command | Result |
|---|---|---|
| Backend unit | `npx vitest run` | **404/404**, 31 files |
| MySQL e2e | `npx vitest run --config vitest.config.e2e.ts` | **141/141**, 14 files, twice |
| TypeScript | `npx tsc -p tsconfig.json --noEmit` | 0 errors |
| Lint | `npx oxlint --type-aware src/ test/` | 0 warnings |
| Admin build | `npm run build` (Admin) | tsc + vite clean |
| Migrations (fresh) | `npx prisma migrate deploy` on MySQL 8.4.9 | 17 migrations applied |
| Migrations (populated) | Phase 1 migration replayed on seeded rows | backfilled, no data loss |
| Append-only | `UPDATE ledger_entry` | rejected by trigger (1644) |
| Balance CHECK | unbalanced insert | rejected (3819) |
| Trial balance | e2e data | debits = credits |

## B. Operational readiness checklist

- [x] Integrity sweep is single-flight and records source + duration
- [x] Alerts dedupe, cool down, and resolve on recovery
- [x] Adjustment workflow requires a second admin above the threshold
- [x] Monthly close snapshots and refuses silent re-close
- [ ] **Cron installed** for `POST /admin/ledger-integrity/check` (ops action)
- [ ] Alert delivery beyond the dashboard (email/Slack) — pull-based today
- [x] Incident runbook and secret-rotation steps documented
- [ ] Backup/restore drill on the production host
- [ ] Accountant sign-off on the first month's report

## C. Migration safety

- Phase 3 migration `20261028200000_finance_operations` is additive: two nullable/defaulted
  columns on `ledger_integrity_run` plus four new tables. No historical row is rewritten.
- Apply order: `prisma migrate deploy` → `prisma generate` → `npm run build` (contracts first if
  changed) → restart → `/health`.
- Rollback: drop the four new tables and the two columns. Once ledger postings exist, prefer a
  restore over a rollback — dropping the ledger destroys the audit trail.
- **Rollback is not safe after financial rows have been written.** Report this, do not attempt it.

## D. Go-live gates (all must pass before live money)

1. Approved policies: fees, GST/TDS, receivables, refunds-after-payout (§ policy doc).
2. Provider account + credentials + approved product set (Gateway + Route/RazorpayX).
3. Sandbox verification of collection, webhook replay, payout, refund and ambiguous outcomes.
4. Reconciliation sign-off: one full month imported, exceptions resolved or accepted.
5. Ledger integrity: 14 consecutive clean daily sweeps.
6. Security review: authz matrix, secret handling, dependency audit of the provider SDK.
7. Backup/restore verification on the production host.
8. Named human approval recorded in `Documentation/audit.md`.
9. `PAYOUTS_ENABLED` flipped only after 1–8, with payout caps at their lowest useful value and
   the daily cap raised gradually.

**The build being green does not enable money movement.**

---

# Phase 12 gate update (2026-10-29)

| Gate | Status | Evidence |
|---|---|---|
| Two-person adjustment approval over HTTP | **PASS** | two admin identities, self-approval 403, second admin posts, concurrent approvals → one 200 / one 409 |
| QA-04 provenance regression | **PASS** | unit test with multiple accounts ≠ entry count |
| Backup / restore drill (disposable DB) | **PASS (after fix)** | 4 s restore, 311 events / 652 entries / 35,020,000 paise identical, trigger intact — required QA-06 fix |
| Modest load probe | **PARTIAL** | 7–43 ms at ~300 events, single client; not capacity evidence |
| Browser UI verification | **BLOCKED** | no browser session; admin bundle builds only. **Outstanding gate.** |
| Provider sandbox | **BLOCKED** | no credentials; live calls forbidden |

Regression status: unit 405/405, e2e 152/152, tsc 0, lint 0, admin build clean, 18 migrations on a
fresh disposable database.

**Go-live is still gated on:** the browser pass, a second-admin approval on the real environment,
cron + alert channel, accountant sign-off, and the policy decisions in
`FINANCIAL-POLICY-DECISIONS.md`.
