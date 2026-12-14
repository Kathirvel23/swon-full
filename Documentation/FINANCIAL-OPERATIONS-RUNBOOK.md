# SWON Finance — Operations Runbook

## 1. Ledger integrity sweep

Run daily (cron on the API host). It is single-flight: a second run while one is active returns
`skipped: true, reason: ALREADY_RUNNING`.

```cron
15 2 * * * curl -s -X POST https://api.swon.in/api/v1/admin/ledger-integrity/check \
  -H "Authorization: Bearer $SWON_OPS_TOKEN" -H 'Content-Type: application/json' \
  -d '{"dryRun":false}' >> /var/log/swon/ledger-integrity.log 2>&1
```

- Keep `SWON_OPS_TOKEN` in a root-only env file (0600), not in the crontab line itself.
- Result rows land in `ledger_integrity_run` with `source=CRON` and `duration_ms`.
- `GET /admin/ledger-integrity/latest` shows the last run; `/admin/ops-alerts` shows incidents.

## 2. Alerts

One OPEN row per problem code; repeats increment `occurrences` without re-paging; a clean run
resolves the codes it owns (`INTEGRITY_*` only).

| Code | Meaning | First action |
|---|---|---|
| `INTEGRITY_UNBALANCED_EVENT` | stored debits ≠ credits | Stop adjustments; inspect the event; prepare a reversing event |
| `INTEGRITY_ENTRIES_DO_NOT_SUM` | entries ≠ event totals | Possible partial write — check the transaction log |
| `INTEGRITY_MISSING_PAYOUT_EVENT` | paid payout with no ledger event | Run `POST /admin/ledger-backfill` (dry run first) |
| `INTEGRITY_DUPLICATE_EVENT` | two events for one reference | Identify which is authoritative; reverse the other |

**Never** repair by editing: post a reversing event or use a permitted adjustment.

## 3. Adjustments

1. `POST /admin/adjustments` with a permitted type, amount (paise), reference, reason and an
   idempotency key.
2. Below threshold → posted immediately by the requester (audited).
3. At/above threshold → `PENDING_APPROVAL`; a **different** admin calls
   `POST /admin/adjustments/:id/approve`.
4. Mistakes → `POST /admin/adjustments/:id/reverse` (compensating event, never an edit).
5. Closed months refuse new adjustments: open the next period instead.

## 4. Monthly close

1. `GET /admin/periods/YYYY-MM` → review trial balance, exceptions and integrity.
2. `POST /admin/periods/YYYY-MM/review` → marks REVIEWED.
3. `GET /admin/periods/YYYY-MM/export.csv` → send to the accountant.
4. `POST /admin/periods/YYYY-MM/close` → snapshot. Re-close with different totals is refused.

## 5. Payout exceptions

`GET /admin/payments/payout-jobs` lists queued/retrying/DEAD work. A payout with
`reconcile_required` must be resolved with `POST /admin/payments/payouts/:id/reconcile`
(asks the provider) — there is intentionally **no retry button** that could double-pay.

## 6. Incident: ledger discrepancy

1. Take a backup (`deploy.sh --backup-only` on the host; see the DR runbook).
2. Freeze operations: `POST /admin/payments/payouts/pause {paused:true, reason}`.
3. Export the affected month and the integrity report.
4. Identify the business event; post the correct reversing/adjustment event.
5. Re-run the sweep with `{dryRun:true}` until clean, then `{dryRun:false}`.
6. Record the incident in `Documentation/audit.md`; resume payouts deliberately.

## 7. Secret rotation

`JWT_ACCESS_SECRET`, `KYC_ID_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `MSG91_AUTHKEY`: rotate one at a
time, restart, verify `/health` and a login. Webhook secret rotation invalidates in-flight
callbacks — rotate during a quiet window and keep the old secret only as long as the provider
retries.

## 8. Backup / restore

Nightly dump to `/root/backups` (30-day retention) plus the deploy script's pre-change dump.
Restore drill: restore into a scratch schema, run `prisma migrate status`, run the integrity
sweep and the period report against it, compare totals with the live snapshot.

## 9. Scheduler health

If no sweep ran in 26 hours, treat it as an incident: the books may be drifting unnoticed.
Check cron, the token, and `ops_run_lock` for a stale lock (auto-reclaimed after 30 minutes).
