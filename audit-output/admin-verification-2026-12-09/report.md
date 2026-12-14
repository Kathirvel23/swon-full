# Admin console — functional verification (9 Dec 2026)

Environment: production `https://admin.swon.in` against `api.swon.in`, demo data only
(`demo_*` rows, phones `+9190000001xx`). Every action below was performed through the
real UI in a browser and the resulting HTTP call + database state were checked.

Verdict: the write paths work. Two real defects found (one audit gap, one encoding bug),
plus three smaller things listed under "Minor".

---

## Passed

| # | Check | Evidence |
|---|-------|----------|
| 1 | Dashboard counters reflect data | 3 accounts · 1 worker · 1 employer · 1 live job · 2 cases · 1 KYC waiting · 1 approved-unpaid · 1 on hold |
| 2 | KYC queue opens a submission | masked Aadhaar `XXXXXXX46102`, 3 document previews rendered (blob images loaded) |
| 3 | KYC approve | `POST /admin/kyc/:id/decide` → 200, toast "Submission verified", queue emptied |
| 4 | KYC reject guarded | Approve/Reject stay disabled until "I viewed the documents" is ticked; reason <5 chars keeps Reject disabled |
| 5 | Job hide | reason <5 chars → API 400 `VALIDATION_FAILED`; with reason → confirm modal → `POST /admin/jobs/:id/hide` 200; counters moved live 1→0, hidden 0→1 |
| 6 | Job restore | `POST /admin/jobs/:id/restore` 200; counters back to live 1, hidden 0 |
| 7 | Complaint decision guarded | note <5 chars keeps "Apply decision" disabled |
| 8 | Complaint decision | `POST /admin/complaints/:id/decision` 201 → case leaves the OPEN filter, appears under UNDER REVIEW (2 cases) |
| 9 | Sanction SUSPEND | reason <10 chars keeps Apply disabled; confirm modal; `POST /admin/accounts/:id/sanction` → status `SUSPENDED` + `ACCOUNT_SANCTIONED` in the account's audit strip |
| 10 | Reinstate | `POST …/reinstate` 201 → `ACTIVE` |
| 11 | Delete guard | dialog on the admin row states "Admin accounts cannot be deleted" and demands the phone number typed to confirm; no delete button available |
| 12 | Release hold | reason enforced; `POST /admin/payments/earnings/:id/release-hold` 200 → earning `APPROVED`, "On hold" 1→0, "Approved, awaiting payment" 1→2 |
| 13 | Payout retry | `POST /admin/payments/payouts/:id/retry` 201 `{retried:true}` (requeue resets attempts to 0 by design) |
| 14 | Payout forced fail | reason required; `POST …/fail` → status `FAILED`, reason shown in the row |
| 15 | Config write | OTP_COOLDOWN_SEC saved → version bumped, `PLATFORM_CONFIG_UPDATED` audit row with before/after JSON; reverted to 60 afterwards |
| 16 | Config guard | match weights summing to 105 → Save disabled (client-side guard before any request) |
| 17 | Audit view | 33 rows, action filter `JOB_HIDDEN` → 2 rows, before/after JSON links |
| 18 | Command palette | Ctrl K → type "kyc" → Enter navigates to the KYC queue |
| 19 | Sign out | button works, but see Minor 3 |

## Defects found

1. **Complaint decisions are not written to the audit log.** The Complaints page says
   "every move is audited", and after a real decision (`POST …/decision` 201) the case
   got its timeline event but `audit_log` contains **zero** `COMPLAINT_*` rows
   (action list after the run: ACCOUNT_LOGIN, JOB_HIDDEN, JOB_RESTORED, PAYOUT_QUEUED,
   ACCOUNT_REGISTERED, KYC_DECIDED, ACCOUNT_SANCTIONED, HOLD_RELEASED,
   PAYOUT_FORCED_FAILED, PLATFORM_CONFIG_UPDATED). Cause: `complaints.service.ts decide()`
   writes `complaint_event` only, no `auditLog.create`. Severity: medium — it is the one
   admin action that changes a case outcome and it does not appear in the audit trail.

2. **Rupee sign renders as `â‚¹` in the Payments tables and payout dialogs.**
   "Collections (Phase 1)" and "Payouts (Phase 1)" cells show `â‚¹720`, `â‚¹36`, `â‚¹684`
   and the "Mark this payout as failed?" dialog shows `â€”`. The headline tiles on the same
   page show `₹900` correctly, so a handful of strings in `PaymentsPhase1.tsx` are
   double-encoded (UTF-8 read as Latin-1). Cosmetic but plainly visible.

## Minor

3. **Sign out does not stick.** Clicking it drops the session and the console immediately
   signs back in (silent sign-in is unconditional). Expected while the login is removed;
   must be reworked when the login is restored.
4. **Config save bumps the version even when the value is unchanged** (45 over 45 → v2).
   Harmless but it makes the version meaningless as a change counter.
5. **Dashboard "Accounts by role" donut is misleading**: legend reads "2 Workers · 1 Employers"
   while the counter above says 1 worker, because `/admin/stats` carries no admin count and
   the chart labels the remainder as workers.

## Not tested (and why)

- Refund on a collection — would alter the only paid order; left for a second order.
- Settlement import / monthly close — needs a statement file and moves money state.
- Adjustments — material amounts require a second admin; only one admin exists.
- Role change approval — approving flips the demo worker to employer, which would break the
  rest of the demo set; the queue has one PENDING request ready for you.
- Hirer verification (MSME) — queue has one SUBMITTED row ready; approving marks the demo
  employer verified.
- Announcements send — irreversible broadcast, deliberately not fired.
- Session revocation on suspend — the demo worker had 0 live sessions, so nothing to revoke.

## State left behind

- Demo rows reset to a clean, testable baseline: KYC `SUBMITTED`, complaint `demo_cmp_pay`
  `OPEN`, `demo_cmp_hold` `UNDER_REVIEW`, earning `demo_earn_hold` `ON_HOLD`,
  `demo_earn_pay` `APPROVED`, payout `demo_payout_1` `PENDING`, job restored (not hidden),
  accounts `ACTIVE`, OTP_COOLDOWN_SEC back at 60 (version 3).
- My test actions remain in `audit_log` as evidence (33 rows) — deleting them would defeat
  the append-only design.
- Dumps: `/root/backups/pre_demo_20261209_195536.sql.gz`,
  `/root/backups/pre_money_20261209_195600.sql.gz`.
