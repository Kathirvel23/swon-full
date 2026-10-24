# SWON — Remaining Issues

**Project:** SWON (WorkBridge)
**Status:** Living document — created 2026-10-11
**Last Updated:** 2026-10-11
**Superseded in part by:** `RELEASE-FIX-AUDIT-2026-10-23.md` (closed: #9 strays/env, #19 Verify states, #22 hardcoded English sweep, #24 deep links untouched, plus the Play-Store blockers — self-serve deletion, privacy policy, package id, release signing, permissions/cleartext) and `VPS-SERVER-ACTIONS-AUDIT.md` (the server/console half). Items below that remain open are P2/P3 by design; the store blocks nothing in that list except the ones named above.

**Scope:** everything NOT resolved by the 2026-10-11 audit pass (that pass fixed all its P0/P1 findings — see `audit.md` 2026-10-11). Severity: P0 critical · P1 high · P2 medium · P3 low. "SUSPECTED" = identified by code reading, not reproduced.

## 1. Backend (P2/P3 backlog)

| # | Sev | Issue | Evidence | Next action |
|---|---|---|---|---|
| 1 | P2 | No security headers (helmet) and no global body-size limit | no helmet dep; only per-route multer caps | Add helmet + express json body cap in bootstrap |
| 2 | P2 | Rate limits are in-memory (per-instance, reset on restart) | auth.service.ts bucket | Move to Redis/DB if multi-instance ever runs |
| 3 | P2 | JwtAuthGuard does pure JWT verify — revoked sessions (sanction/complaint) stay valid up to access TTL (15 min) | common/guards.ts:28-55 vs doc-comment | Session-sid liveness check (perf trade-off) |
| 4 | P2 | Refresh rotation is revoke-then-create without a transaction — concurrent refreshes can both mint live sessions | token.service.ts:134-145 | Wrap in transaction/lock |
| 5 | P2 | N+1 query patterns in jobs feed (per-row viewerContext/kycStatusOf) and ratings list | jobs.service.ts:706-711; ratings.service.ts:274-289 | Batch loaders |
| 6 | P2 | Matching/availability scans cap at 500 workerProfile rows; DISTANCE queue sort capped in-memory | matching.service.ts:250,381,616; applications.service.ts:467 | Pagination/windowing before scale |
| 7 | P2 | Attendance sweep does unbounded full-table scans each run; errors swallowed | attendance.service.ts:474-497 | Indexed status+time window |
| 8 | P2 | Admin tokens in localStorage (XSS exposure); admin phone ships in the JS bundle | Admin/src/api.ts, App.tsx | httpOnly-cookie migration (backend+frontend) |
| 9 | P2 | Upload retention/backups undefined; `admin_phone.txt` + `q.sql` remain on disk (untracked) | Backend/ working tree | Owner policy + delete local strays |
| 10 | P2 | Tamil runtime not wired (`ta.ts` complete + parity 1:1 but never imported) — owner-gated on wording approval | mobile i18n | Locale store + switcher after approval |
| 11 | P3 | Sweep jobs are in-process singletons (attendance/quick-match/expire) — duplicates if multi-instance | attendance.service.ts:81 etc. | Leader lock or external scheduler |
| 12 | P3 | OTP attempt counter increment non-atomic (SUSPECTED) | otp.service.ts:94-96 | Atomic update |
| 13 | P3 | Attendance QR nonce never enforced single-use; QR secret falls back to JWT secret (SUSPECTED) | attendance.service.ts:37-41 | Dedicated secret + nonce consume |
| 14 | P3 | `withdraw` computes `wasHired` pre-tx from stale status | applications.service.ts:361 vs :366 | Recompute inside tx |
| 15 | P3 | Queue APPLIED_AT sort ternary has identical branches (sort no-op) | applications.service.ts:465 | Fix branch or drop |
| 16 | P3 | Attendance check/correct + admin endpoints still use raw @Body (scoped out this pass) | attendance.controller.ts | Migrate to @ZodBody like payments |

## 2. Mobile (P2/P3 backlog)

| # | Sev | Issue | Next action |
|---|---|---|---|
| 17 | P2 | Quick Match accept/decline disables ALL cards while one mutation is pending | Per-card pending key |
| 18 | P2 | N+1 `useQueries` per crew job on host home/payments/workers | Batch into one query |
| 19 | P2 | Verify (KYC) screen lacks loading skeleton + query-error UI; upload progress is a bare spinner | Apply feedback.tsx states |
| 20 | P2 | Host home formation silently picks the first crew job | Add crew selector |
| 21 | P2 | Alert()-based confirmations (payments approve, attendance) on web map to window.confirm | Native Alert/Dialog component |
| 22 | P3 | Hardcoded English marketing strings remain outside the polished screens | Sweep → i18n keys |
| 23 | P3 | Quickmatch detail relies on `data!` assertions kept in sync by a disabled button | Typed optional flow |
| 24 | P3 | Deep links/universal links not configured | Decide scheme + intent filters |
| 25 | P3 | Android device verification pass pending (keyboard fix, guards, apply/decide) | Owner device session |

## 3. Admin (P3)

- HealthTile now polls (fixed); remaining: error-copy inconsistency (bare `e.message` vs `code: message`) — cosmetic.
- `Admin/dist/**` is committed; regenerate-and-commit on release, or ignore it (owner choice).

## 4. Repo/ops (owner decisions)

| Item | Detail |
|---|---|
| **Git history purge** | KYC identity photos were committed historically (109 files untracked this session, but they remain in past commits + any fork/mirror). Needs history rewrite (`git filter-repo`) + force-push + remote purge decision. |
| README CI claim | README + older audit entries reference `.github/workflows/ci.yml` which does not exist — add CI or fix the docs. |
| `.env.staging.example` | Documents vars the code does not read (`EXPO_PUBLIC_ENV`, `EXPO_PUBLIC_OTP_SIM_MODE`) — reconcile. |
| History hash links | audit.md cites commits (79c6db9, b1dfea8) absent from the squashed 7-commit history. |
| Backend `deploy` script | `nest deploy` is non-standard/likely broken — replace with the real runbook or remove. |
| SMS vendor + DLT | Production login hard-blocker (deployment-readiness.md §2). |
| Map provider | Jobs-screen provider decision + key handling (demo key must never ship). |

## 5. Verification gaps (honest)

- No Android device/emulator run this session → all mobile fixes are statically verified.
- Backend e2e suite not re-run (needs local MySQL); unit/domain suites cover changed logic.
- Production click-throughs not performed (no authorized test accounts in this pass).
