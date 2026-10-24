# SWON — Final Release Readiness Report

**Date:** 2026-10-20
**Scope:** repository, backend, mobile, admin, localization, release configuration, Android APK
**Mode:** read-only inspection + safe in-scope fixes + test execution + APK build attempt
**Payment integration:** mock only (Razorpay not implemented — by instruction)

---

## 1. Executive summary

The backend and admin are in good shape: **276 unit tests, 131/133 e2e, lint clean, production build clean**. The mobile app type-checks, its Jest suite passes (41/41), and a release APK build was attempted with the **production API URL** pinned.

However, this release is **not ready for live deployment**. The decisive issue is that the claimed **English/Tamil/Hindi localization is only partially wired**: the runtime provider, persistence, device detection, 589-key parity and the worker language selector exist, but **30 of 37 screens/components still import English directly**, and the employer experience has **no language selector**. Switching language therefore changes only the auth screens and the worker profile.

Additional blockers: the **production backend does not expose the Phase 1 payment routes (verified 404)**, the release APK is **signed with the debug keystore**, and **2 backend e2e tests fail** (pre-existing, time-dependent).

## 2. Overall release verdict

> **NOT READY — BLOCKERS FOUND**

Payment integration is **not live** and is not represented as live anywhere in this report.

## 3. Repository state and scope inspected

| Area | Path | State |
|---|---|---|
| Mobile | `Mobile App/` | 35 routes (excluding layouts), Expo SDK 57 / RN 0.86.3 |
| Backend | `Backend/` | NestJS, Prisma, MySQL |
| Admin | `Admin/` | Vite + React |
| Contracts | `packages/contracts/` | Zod schemas |
| DB | `Backend/prisma/` | 15 migrations (12 pre-existing + 3 Phase 1) |
| Localization | `Mobile App/src/i18n/` | `strings.ts` (en), `ta.ts`, `hi.ts`, `index.tsx` |

**Preservation:** 200 modified + 107 untracked entries already existed before this audit. No reset/clean/checkout was performed; only the two fixes in §12 were made.

## 4. Feature inventory and test coverage

Full matrix: `FUNCTIONALITY_TEST_MATRIX.md`. Summary:

- **Authentication** — implemented; phone OTP flow, MSG91 widget path, rotating sessions, role gating. Unit/e2e covered.
- **Worker** — profile, skills, availability, discovery, apply (KYC gate), applications, Quick Match, attendance, earnings, ratings, complaints, inbox.
- **Employer** — org profile, job lifecycle, queue/hiring, crew, attendance approval, earnings, mock collection/payouts, Quick Match, candidates.
- **Admin** — KYC queue, users/sanctions, job moderation, complaints, payments oversight, commission config, audit, metrics.
- **Payments** — Phase 1 mock collection/payout/refund implemented; **no live provider**.
- **Localization** — infrastructure complete; **screen wiring incomplete** (P1).

## 5. Worker workflow results

| Workflow | Result | Evidence |
|---|---|---|
| Registration / OTP / role / profile | PASS (automated) | `auth.e2e-spec`, `journey.e2e-spec` |
| KYC gate before applying | PASS (automated) | `applications.e2e-spec` KYC gate |
| Job discovery / filters / detail | PASS (automated + code) | `journey.e2e-spec` feed/distance |
| Apply / withdraw / offers | PASS (automated) | `applications.e2e-spec`, `journey.e2e-spec` |
| Attendance check-in/out | PASS (automated) | `attendance.e2e-spec`, `journey.e2e-spec` |
| Earnings ledger / payout visibility | PASS (automated) | `payments-phase1.e2e-spec`; new payouts screen |
| Localization on worker screens | **PARTIAL / FAIL** | only `worker/profile` uses `useT`; 30 screens use `en` |
| Manual UI on device | **BLOCKED** | no emulator/device attached |

## 6. Employer workflow results

| Workflow | Result | Evidence |
|---|---|---|
| Org onboarding / profile | PASS (automated) | `auth.e2e-spec` |
| Job create/publish/cancel/complete | PASS (automated) | `jobs.e2e-spec`, `journey.e2e-spec` |
| Queue / hire / release / bulk | PASS (automated) | `applications.e2e-spec` |
| Attendance approve/correct/complete | PASS (automated) | `attendance.e2e-spec` |
| Earnings finalization + commission snapshot | PASS (automated) | `payments-phase1.e2e-spec` |
| Mock collection / payout / refund | PASS (automated) | `payments-phase1.e2e-spec` 9/9 |
| Employer language switch | **FAIL** | no language selector in employer screens |
| Manual UI on device | **BLOCKED** | no emulator/device attached |

## 7. Admin/backend results

- Admin production build: **PASS**.
- Backend build: **PASS**; lint **0/0**.
- Admin auth: role `admin` enforced server-side; console re-checks `/me`.
- KYC queue / document access logging / decisions: code-verified; e2e covered.
- Commission config: validated + audited (`PLATFORM_CONFIG_UPDATED`); new typed admin card builds.
- Phase 1 payment oversight: orders/payouts/refund/retry/fail endpoints + UI; e2e covered.
- **Admin UI was not clicked in a browser during this audit** (build-level verification only).

## 8. Localization coverage and UI findings

See `LOCALIZATION_AND_VISUAL_QA.md`. Key facts:

- 589 keys in each of `en`, `ta`, `hi`; parity test enforces missing/extra/kind — **PASS**.
- `LocaleProvider` mounted; persistence via SecureStore; device detection + English fallback — **PASS** (unit-tested).
- **7 files** use `useT()`; **30 files** still import `{ en }` directly → switching language does not translate them.
- **Employer has no language selector** (only `worker/profile.tsx`).
- Hardcoded UI text remains in key screens (attendance 10, earnings 19, applications 6, event-attendance 5, quickhire 9 approximate occurrences).
- No Tamil/Hindi font assets: Manrope/Bricolage are Latin-only; glyph rendering relies on Android system fallback — **UNVERIFIED** (no device).
- No screenshots captured (no device/emulator).

## 9. Security/privacy findings

See `SECURITY_AND_PRODUCTION_BLOCKERS.md`. Verified in code:

- KYC document bytes only via admin route; `DocumentAccessLog` VIEW row; `files/:key` restricted to photo UUIDs.
- ID numbers AES-256-GCM encrypted; HMAC dedupe; masked in responses.
- Uploads byte-sniffed, size-capped, ticket-bound.
- Money writes employer/admin-only; mock payment cannot set PAID without the signed event.
- **Production mock-payment guard verified by execution**: boot throws `PAYMENT_PROVIDER=mock is not allowed in production`.
- `dev.tsx` (dev hub with a fake-token button) was reachable in release via `workbridge:///dev` — **fixed** by gating on `__DEV__`.
- Release manifest enables **cleartext traffic** and includes `SYSTEM_ALERT_WINDOW` / `RECORD_AUDIO` / storage permissions — review required.
- `.env.local` (LAN URL) overrides production; release build pinned `EXPO_PUBLIC_API_URL` explicitly.

## 10. Database/API results

- Migrations applied to `workbridge_dev` and `workbridge_test`; status clean.
- Phase 1 e2e exercises transactions, idempotency, duplicate webhooks, refund guards, authorization.
- **Production API:** `GET /api/v1/health` → **200**; `POST /api/v1/payments/orders` → **404** (Phase 1 routes not deployed).

## 11. Android release configuration findings

- Package: `com.anonymous.workbridge`; versionName `1.0.0`; versionCode `1`.
- Release **signed with the debug keystore** (`signingConfig signingConfigs.debug`).
- `usesCleartextTraffic="true"` in the main manifest.
- `minifyEnabled` follows `enableMinifyInReleaseBuilds` (not set → off).
- Expo SDK 57 / RN 0.86.3; `expo-build-properties` present for cleartext config.
- Release bundle pinned to `https://api.swon.in/api/v1` (verified after build — see `APK_BUILD_REPORT.md`).

## 12. Payment limitations and remaining payment blockers

- No Razorpay/gateway; **mock only** (by instruction).
- Production backend returns 404 for Phase 1 routes → payment UI cannot work there.
- Webhook signing uses canonical JSON (Phase 2 must use raw-body verification).
- Worker payout identity is an opaque mock reference; no bank/UPI onboarding.
- Final commercial rate, GST/TDS, fee bearer, refund/chargeback policy remain undecided.
- **Never represent the mock flow as real money movement.**

## 13. Tests and exact results

| Check | Command | Result |
|---|---|---|
| Backend unit | `cd Backend && npm test` | **276/276 passed** (20 files) |
| Backend e2e | `cd Backend && npm run test:e2e` | **131/133 passed**, 2 failed (staff T6/T8, pre-existing) |
| Backend lint | `npm run lint` | **0 warnings / 0 errors** |
| Backend build | `npm run build` | **PASS** |
| Mobile Jest | `cd "Mobile App" && npm test` | **41/41 passed** (5 suites) |
| Mobile types | `npx tsc --noEmit` | **PASS** |
| Mobile lint | `npm run lint` | 0 errors; 1 BOM warning (fixed) |
| Admin build | `cd Admin && npm run build` | **PASS** |
| Localization parity | `locale.test.ts` | **PASS** (en/ta/hi key parity) |

## 14. Known failures and blockers

| ID | Severity | Issue | Status |
|---|---|---|---|
| P1-1 | High | Localization wired on 7 files only; 30 import English; employer has no selector | Open |
| P1-2 | High | Production backend lacks Phase 1 payment routes (404 verified) | Open (deploy) |
| P1-3 | High | Release APK signed with debug keystore | Open |
| P1-4 | High | 2 backend e2e failures (staff T6/T8, time-dependent) | Open (pre-existing) |
| P2-1 | Medium | Dev hub reachable in release | **Fixed** (gated on `__DEV__`, pending rebuild) |
| P2-2 | Medium | Cleartext traffic enabled in release manifest | Open (decision) |
| P2-3 | Medium | Extra permissions (`SYSTEM_ALERT_WINDOW`, `RECORD_AUDIO`, storage) need justification | Open |
| P2-4 | Medium | No Tamil/Hindi glyph coverage in bundled fonts (system fallback unverified) | Open |
| P2-5 | Medium | Hardcoded English strings remain in key screens | Open |
| P2-6 | Medium | `env.ts` silently falls back to localhost if `EXPO_PUBLIC_API_URL` is missing | Open |
| P2-7 | Medium | No device/emulator available → install + smoke test not performed | Blocked |
| P3-1 | Low | versionCode 1; release strategy unconfirmed | Open |
| P3-2 | Low | `design-kit` route also present in release | Open |

## 15. APK build and installation results

See `APK_BUILD_REPORT.md` (filled from the actual build). No emulator/device was attached, so installation and smoke testing could not be performed.

## 16. Manual actions required before live deployment

1. Complete localization wiring (30 files) and add an employer language selector; human-review Tamil/Hindi copy.
2. Deploy the current backend to production (Phase 1 routes) and verify health/routes.
3. Create a production keystore and a signing strategy; bump versionCode.
4. Resolve or formally waive the 2 failing staff e2e tests.
5. Decide on cleartext traffic and trim unjustified permissions.
6. Add Tamil/Hindi-capable fonts (Noto Sans Tamil/Devanagari) or verify system fallback on devices.
7. Fix `env.ts` to fail closed when the API URL is missing.
8. Run the APK on a physical device/emulator for a smoke test (login, language switch, one worker and one employer flow).
9. Complete payment Phase 2 (provider, custody, payouts, reconciliation) — explicitly out of scope here.

---

## Release verdict (exact)

**NOT READY — BLOCKERS FOUND**
