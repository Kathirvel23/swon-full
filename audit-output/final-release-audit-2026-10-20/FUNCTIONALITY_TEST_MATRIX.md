# Functionality Test Matrix

**Legend:** PASS = executed and observed · PARTIAL = some paths verified · FAIL = defect found · BLOCKED = environment prevents testing · NOT TESTED = not exercised.

| # | Feature | Role | Screen / route | Backend | DB | Expected | Test performed | Result | Evidence | Severity | Correction / blocker |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Phone OTP registration | Shared | `(auth)/login`, `(auth)/otp` | `POST /auth/otp/request|verify` | `otp_challenge`, `account`, `session` | Account created on first verify | e2e `auth.e2e-spec`, `journey.e2e-spec` | PASS | 276 unit + 131 e2e | — | — |
| 2 | MSG91 widget verify | Shared | `(auth)/otp` | `POST /auth/msg91/verify` | `account`, `session` | Server verifies access token | e2e `msg91.e2e-spec` | PASS | 5 tests | — | Live provider delivery not tested |
| 3 | OTP wrong/expired/limit | Shared | `(auth)/otp` | same | `otp_challenge` | Catalog errors | unit `otp.service.spec` | PASS | 7 tests | — | — |
| 4 | Role selection + onboarding | Shared | `(auth)/role`, `(auth)/profile` | `POST /me/onboarding` | `worker_profile`/`employer_profile` | One role per account | e2e `auth.e2e-spec` | PASS | — | — | — |
| 5 | Session restore + refresh | Shared | `src/store/session.ts` | `POST /auth/refresh` | `session` | Tokens in SecureStore, silent refresh | Jest `session.test` | PASS | 41 mobile tests | — | — |
| 6 | Logout / revoke | Shared | profile screens | `POST /auth/logout` | `session` | Revoke current/all | e2e `auth.e2e-spec` | PASS | — | — | — |
| 7 | Role-gated navigation | Shared | `worker/_layout`, `employer/_layout` | guards | — | Cross-role access blocked | code inspection | PASS | `useRoleGuard` | — | — |
| 8 | Language switch | Shared | `worker/profile` | — | SecureStore `wb.locale` | All visible text changes | Jest `locale.test`, code inspection | **FAIL** | 30 files still import `en`; employer has no selector | P1 | Wire `useT` across screens |
| 9 | Localization parity | Shared | `i18n/*` | — | — | en/ta/hi same keys/kinds | Jest `locale.test` | PASS | 589 keys each | — | Human copy review pending |
| 10 | Worker profile edit | Worker | `worker/profile` | `PATCH /me`, `PUT /me/skills|availability`, `POST /me/photo` | `worker_profile` | Persisted | e2e `auth.e2e-spec` | PASS | — | — | — |
| 11 | Job discovery/filter/sort | Worker | `jobs` | `GET /jobs` | `job`, `area`, `job_skill` | Filtered, paginated | e2e `journey.e2e-spec` | PASS | — | — | — |
| 12 | Job detail + address gating | Worker | `job/[publicId]` | `GET /jobs/:id` | `job` | Address hidden pre-hire | e2e journey | PASS | — | — | — |
| 13 | Apply + KYC gate | Worker | `job/[publicId]` | `POST /applications` | `application` | VERIFIED required | e2e `applications.e2e-spec` | PASS | — | — | — |
| 14 | Withdraw | Worker | `applications` | `POST /applications/:id/withdraw` | `application`, `crew_member` | State rules | e2e applications | PASS | — | — | — |
| 15 | Quick Match offer accept/decline | Worker | `offers` | `GET/POST /quick-match*` | `quick_match_offer` | Timed offer, atomic accept | e2e journey | PASS | — | — | — |
| 16 | Attendance check-in/out | Worker | `attendance` | `GET /attendance/today`, `POST /attendance/check` | `attendance_record` | Window + replay guards | e2e attendance | PASS | — | — | — |
| 17 | Earnings ledger | Worker | `earnings` | `GET /earnings` | `earning` | Amounts from snapshots | e2e journey | PASS | — | — | — |
| 18 | Payout history (Phase 1) | Worker | `payouts` | `GET /payments/payouts` | `payout` | Confirmed states only | e2e `payments-phase1` | PASS (API) | 9/9 | — | UI not device-tested |
| 19 | Complaints | Both | `complaints` | `/complaints*` | `complaint`, `complaint_event` | Create/reply/track | e2e complaints | PASS | — | — | — |
| 20 | Inbox / notifications | Both | `inbox` | `/notifications*` | `notification` | Unread-first | e2e notifications | PASS | — | — | — |
| 21 | Employer job create/publish | Employer | `employer/post` | `POST /jobs`, publish | `job`, `job_work_day` | Validation + KYC | e2e jobs | PASS | — | — | — |
| 22 | Job cancel/complete/delete | Employer | `employer/jobs` | respective endpoints | `job`, `earning` | State machine | e2e jobs | PASS | — | — | — |
| 23 | Queue + hire/release/bulk | Employer | `employer/queue/[id]` | `/applications*` | `application`, `crew_member` | Race-safe | e2e applications | PASS | — | — | — |
| 24 | Candidate matching | Employer | `employer/candidates/[id]` | `GET /matching/jobs/:id/candidates` | `match_log` | Scored + logged | e2e journey | PASS | — | — | — |
| 25 | Quick Match launch | Employer | `employer/quickmatch/[id]` | `POST /quick-match` | `quick_match_offer` | Waves, 30-min window | e2e journey | PASS | — | — | — |
| 26 | Attendance approval/correction | Employer | `employer/attendance/[id]` | `/attendance/approve|correct` | `attendance_record` | Locked after approval | e2e attendance | PASS | — | — | — |
| 27 | Earnings finalize + commission | Employer | `employer/earnings/[id]` | `POST /jobs/:id/complete`, `/earnings/approve` | `earning` | Snapshot at finalize | e2e payments-phase1 | PASS | 9/9 | — | — |
| 28 | Mock collection | Employer | `employer/pay/[publicId]` | `POST /payments/orders` | `payment_transaction`, `payment_earning` | Server amount, idempotent | e2e payments-phase1 | PASS (API) | — | — | Sales UI not device-tested |
| 29 | Mock payout/refund | Both | `payouts`, admin | `/payments/*`, `/admin/payments/*` | `payout`, `payment_refund` | Safe transitions | e2e payments-phase1 | PASS | — | — | — |
| 30 | Admin auth/role | Admin | Admin login | `/auth/otp/*`, `/me` | `account` | admin only | e2e `admin.e2e-spec`, kyc | PASS | — | — | — |
| 31 | KYC queue/decision | Admin | KYC queue | `/admin/kyc*` | `kyc_submission`, `document_access_log` | Audited decisions | e2e `kyc.e2e-spec` | PASS | 22 tests | — | UI not clicked |
| 32 | Sanctions/reinstate | Admin | Users | `/admin/accounts*` | `sanction` | Session kill | e2e admin | PASS | — | — | — |
| 33 | Job moderation | Admin | Jobs | `/admin/jobs*` | `job.hidden_at` | Hidden from feed | e2e admin | PASS | — | — | — |
| 34 | Commission config | Admin | Config page | `PUT /admin/config/PAYMENT_COMMISSION_POLICY` | `platform_config` | Validated + audited | e2e payments-phase1 | PASS (API) | 9/9 | — | UI build-only |
| 35 | Payment oversight/refund/retry | Admin | Payments | `/admin/payments/*` | `payout`, `payment_refund` | No false PAID | e2e payments-phase1 | PASS (API) | — | — | UI build-only |
| 36 | Dev hub exposure | — | `dev` | — | — | Not in release | code inspection | **FAIL → FIXED** | gated on `__DEV__` | P2 | Rebuild APK |
| 37 | Release API target | — | `config/env.ts` | — | — | production URL | APK bundle inspection | See APK report | — | — | — |
| 38 | Device smoke test | — | all | — | — | install + launch | not run | **BLOCKED** | no adb device attached | P2 | Attach emulator |
