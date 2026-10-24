# Security and Production Blockers

**Scope:** code-verified controls + executed checks. No secrets, tokens, ID numbers or document bytes are reproduced here.

## 1. Critical (P0)

**None identified in the verified scope.**

Authentication, role guards, KYC document access, and money-write authorization were inspected and exercised by the automated suites; no auth bypass or unauthorized financial action was found.

## 2. High (P1)

| ID | Issue | Evidence | Impact | Required action |
|---|---|---|---|---|
| P1-S1 | Release APK signed with the **debug keystore** | `android/app/build.gradle`: `signingConfig signingConfigs.debug` in `release` | Cannot be distributed/updated as a real release; anyone with the debug key could sign a conflicting build | Generate a production keystore, configure signing via secrets, rebuild |
| P1-S2 | Production backend lacks Phase 1 routes | `POST https://api.swon.in/api/v1/payments/orders` → **404** (health → 200) | Payment UI fails in production; users could believe payment is broken | Deploy the current backend and verify routes |
| P1-S3 | Localization not wired across screens | 30 files import `{ en }`; employer has no selector | Stated EN/TA/HI support is not delivered | Complete wiring + selector |
| P1-S4 | 2 failing backend e2e tests | `staff.e2e-spec.ts` T6/T8 (422 vs 201/403) | Release has unresolved red tests; possible staff-attendance regression under time conditions | Fix or formally waive with evidence |

## 3. Medium (P2)

| ID | Issue | Evidence | Required action |
|---|---|---|---|
| P2-S1 | Cleartext HTTP allowed in release | `AndroidManifest.xml`: `android:usesCleartextTraffic="true"` | Remove for production or scope it to a network-security-config for dev hosts |
| P2-S2 | Broad permissions | Manifest: `SYSTEM_ALERT_WINDOW`, `RECORD_AUDIO`, `READ/WRITE_EXTERNAL_STORAGE`, location | Remove unused ones; justify location/photo access in store listing |
| P2-S3 | Dev hub reachable in release | `dev.tsx` had no `__DEV__` guard + fake-token button; `index.tsx` sent admins to `/dev` | **Fixed** (gated on `__DEV__`); rebuild APK |
| P2-S4 | Silent localhost fallback | `env.ts`: `EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1'` | Fail closed in production builds |
| P2-S5 | No Tamil/Hindi font coverage | Only Latin fonts bundled | Add Noto Tamil/Devanagari or verify system fallback |
| P2-S6 | `.env.local` overrides production URL | `.env.local` contains the LAN API base | Keep release builds explicit; verify inlined URL per build |
| P2-S7 | No device smoke test | `adb devices` empty | Attach emulator/device and run the checklist |
| P2-S8 | Admin Phase 1 UI only build-verified | No browser click-through performed | Manual admin pass |

## 4. Verified security controls

| Control | Status | Evidence |
|---|---|---|
| Global JWT auth + `@Roles` | Verified | `common/guards.ts`, controllers |
| KYC documents admin-only + logged | Verified | `admin-kyc.controller`, `DocumentAccessLog` |
| ID number encrypted (AES-256-GCM) + HMAC dedupe | Verified | `kyc/kyc.domain.ts` |
| Upload byte-sniffing, size cap, signed tickets | Verified | `kyc.domain.ts` `docRules`, `kyc.service.ts` |
| Photo endpoint key allow-list (no traversal) | Verified | `files.controller.ts` `PHOTO_KEY_RE` |
| Money writes employer/admin-only | Verified | `payments.controller.ts`, `admin.controller.ts` |
| Idempotency + unique constraints | Verified | `common/idempotency.ts`, schema |
| Webhook HMAC + dedupe | Verified | `mock-gateway.adapter.ts`, `payment_webhook_event` |
| **Production refuses mock payments** | **Executed** | boot throws `PAYMENT_PROVIDER=mock is not allowed in production` |
| Secrets not in mobile env | Verified | only `EXPO_PUBLIC_*` public config; server authkey is env-only |
| OTP not logged raw | Verified | `sms.service.ts` logs masked phone only |

## 5. Payment restrictions (must not be misrepresented)

- No Razorpay/gateway; collection and payouts are **mock**.
- No real money moves; no settlement, escrow, or bank transfer exists.
- Production must not run the mock provider (enforced at boot); Phase 2 is required before any real payment.
- The 5% commission is a **test configuration**, not a commercial decision.
- Worker payout identity is an opaque reference; no bank/UPI onboarding exists.
- Refunds are full-only and only while no payout is PAID.

## 6. Privacy / legal items still outstanding

- Privacy policy and terms approval.
- Data retention/deletion policy for KYC documents (no implemented retention job).
- DPDP consent wording approval (version snapshot exists).
- Worker payout KYC/beneficiary requirements (Phase 2).
- GST/TDS and invoicing decisions.
- Store listing/privacy declarations for location, photos, and audio (if `RECORD_AUDIO` is retained).

## 7. Mandatory pre-launch actions

1. Production keystore + signing configuration.
2. Deploy backend; verify all routes, including payments.
3. Complete localization wiring and employer selector; native-speaker review.
4. Resolve/waive the 2 failing e2e tests.
5. Decide cleartext policy and trim permissions.
6. Add Tamil/Hindi fonts or verify on devices.
7. Make `env.ts` fail closed in production.
8. Attach a device and run the smoke checklist.
9. Complete payment Phase 2 before representing payments as live.
