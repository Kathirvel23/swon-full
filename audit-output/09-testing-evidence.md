# Report 9 — Testing & Evidence

All commands below were executed during **this audit (2026-10-19)** unless marked otherwise. No project files were changed by the test runs (backend e2e uses its configured test database).

## Backend unit tests

```
cd Backend && npm test          # vitest run
```
Result: **19 test files passed · 257 tests passed** (duration ≈ 52s).

| Suite | Tests |
|---|---|
| applications.domain.spec | 42 |
| kyc.domain.spec | 27 |
| payments.domain.spec | 26 |
| jobs.domain.spec | 25 |
| attendance.domain.spec | 25 |
| matching.domain.spec | 20 |
| ratings.domain.spec | 19 |
| staff.domain.spec | 16 |
| complaints.domain.spec | 13 |
| msg91.service.spec | 8 |
| token.service.spec / otp.service.spec | 7 / 7 |
| kyc rate-limit.spec | 5 |
| profiles completeness.spec | 5 |
| notifications channels.spec | 4 |
| work-type.spec | 3 |
| network.spec | 2 |
| matching.service.spec | 2 |
| health.controller.spec | 1 |

Note: `msg91.service.spec` deliberately exercises rejection, provider error codes (418 etc.), and a network failure (`ECONNRESET`) — the `Error`-level lines in the log are **expected test fixtures**, not failures.

## Backend e2e tests

```
cd Backend && npm run test:e2e   # vitest run --config vitest.config.e2e.ts
```
Result: **12 files passed · 124 tests passed** (duration ≈ 204s).

| File | Tests | Notable coverage |
|---|---|---|
| journey.e2e-spec | 16 | Full worker+employer journey incl. QR attendance, earnings, ratings |
| kyc.e2e-spec | 22 | Admin bootstrap, consent/encryption, submit, verify, duplicate ID |
| applications.e2e-spec | 12 | KYC gate, J2 flip, withdraw, conflict guard, release, bulk, roster |
| notifications.e2e-spec | 12 | Outbox/inbox/prefs/push-token |
| jobs.e2e-spec | 11 | Onboarding, feed & badges, cancel |
| staff.e2e-spec | 11 | Event-manager role, marking, incentive |
| attendance.e2e-spec | 9 | Check-in/replay/duration, auto-close/no-show |
| admin.e2e-spec | 9 | Sanctions, job moderation |
| complaints.e2e-spec | 8 | Hold/release, spam cap, status machine, sanction, timeout sweep |
| auth.e2e-spec | 7 | Register→verify→tokens→welcome→audit; onboarding; profiles |
| msg91.e2e-spec | 5 | MSG91 token path |
| app.e2e-spec | 2 | Bootstrap/health |

## Mobile

```
cd "Mobile App" && npx tsc --noEmit   # exit 0
cd "Mobile App" && npm test            # jest
```
Result: **4 suites / 30 tests passed** — `msg91.test.ts`, `msg91-unconfigured.test.ts`, `mapRegion.test.ts`, `session.test.ts`.

## Build / lint / typecheck

| Target | Command | Result |
|---|---|---|
| Backend build | `npm run build` (`nest build`) | ✅ exit 0 |
| Backend lint | `npm run lint` (`oxlint --type-aware src/ test/`) | ✅ **0 warnings, 0 errors** on 160 files |
| Mobile typecheck | `npx tsc --noEmit` | ✅ exit 0 |
| Admin build | `npm run build` (`tsc --noEmit && vite build`) | ✅ exit 0 (index ~268 kB JS / 17 kB CSS) |
| Android release APK | `gradlew :app:assembleRelease` (JDK 21) | ✅ `app-release.apk` (~120 MB, universal ABIs), signed with debug keystore |

## Existing vs audit-run distinction

- **Existing tests:** the suites above are part of the repo (they were not written by this audit).
- **Executed in this audit:** all unit, e2e, mobile, typecheck, lint and build commands listed here were run on 2026-10-19; results are reproduced above.
- **Not run in this audit:** live MSG91 WhatsApp OTP end-to-end (requires a human to receive the OTP and an allow-listed egress IP); iOS build; production deploy; load/performance tests.

## Untested / weakly covered areas

- No automated coverage for the **Admin React UI** (only backend admin endpoints).
- No tests for **mobile screens** beyond session/msg91/mapRegion helpers.
- No tests for `complaints.sweepTimeouts()` scheduling (there is no scheduler).
- No tests for notification **quiet hours** (unimplemented) or real push/SMS delivery.
- No contract tests between `packages/contracts` and mobile beyond TypeScript types.
- No security/penetration tests; no load tests.

## Known failures

None observed in this audit. The only non-zero exits encountered were PowerShell wrapper notices around `npm`, not test/tool failures.
