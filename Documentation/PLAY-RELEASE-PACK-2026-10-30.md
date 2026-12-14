# SWON — Play release pack (2026-10-30)

**What this file is:** everything that changed on the production server and in the repository during the
release-hardening pass on 2026-10-30, what was verified by running commands, the exact answers to paste into
Play Console, and the steps only a human with console/device access can finish.

**Honesty limits:** no Android device or emulator was attached, so **no phone behaviour was verified**. The
mobile claims are `tsc --noEmit`, `eslint` and `jest` results. Server claims are live HTTP responses and
`systemctl`/`journalctl` output read over SSH. Nothing was committed to git.

---

## 1. What was fixed (verified)

| # | Problem | Fix | Evidence |
|---|---|---|---|
| 1 | Production JWT signing secret was the public `.env.example` placeholder; attendance + webhook secrets were `change-me`/empty | All three rotated to 64-hex random values, `.env` backed up first, service restarted | old token → `401`; `/health` → `200` |
| 2 | Production API ran `NODE_ENV=development` + `OTP_SIM=true`, so `/auth/otp/request` returned the 6-digit code for **any** phone number | `NODE_ENV=production`, `OTP_SIM=false`, `PAYMENT_PROVIDER=disabled`, `PAYMENT_MOCK_ENABLED=false` | `POST /auth/otp/request {"phone":"+919876543210"}` → **503** `SERVICE_UNAVAILABLE`, response contains no `devCode` |
| 3 | Backend OTP path had no real SMS vendor (sim adapter only) | New `Msg91SmsAdapter` behind the existing `SmsPort`; selected automatically whenever `otp.sim` is false; fails closed with an actionable 503 when `MSG91_OTP_TEMPLATE_ID` is unset | 3 new unit tests pass; live 503 message names the missing env var; `sms_log` rows now carry `providerRef='msg91'` and real `SENT`/`FAILED` |
| 4 | No privacy policy / account-deletion URL reachable (Play blocks the upload) | Hosted `/legal/*` on `api.swon.in` from nginx, plus `/privacy`, `/delete-account`, `/terms` redirects; new Terms of Service page written | `https://api.swon.in/legal/privacy-policy.html` → 200 (title `SWON — Privacy Policy`); same for `account-deletion.html` and `terms-of-service.html` |
| 5 | No rate limiting on any public endpoint | `@nestjs/throttler` global guard: 150 req/min per IP per route; `trust proxy 1` so nginx-forwarded IPs are used; `/health` exempt | 165 sequential requests to `/api/v1/config` → **150 × 200, 15 × 429** |
| 6 | App had `allowBackup=true` while holding KYC documents | `android:allowBackup="false"` | manifest line; takes effect in the next build |
| 7 | KYC photos existed only on one VPS disk with no copy | `/root/backup-uploads.sh` + `swon-uploads-backup.timer` (daily 02:30 UTC, 14-day retention, 600 perms) | timer active, `systemctl list-timers` shows next run; first archive written |
| 8 | Deep link could reach the mock-gateway checkout in a production build | `employer/pay/[publicId].tsx` now renders an "online payment is not enabled yet" card in production and never queries the checkout; new `payments.notLiveTitle` copy added in en/hi/ta | `tsc --noEmit` 0 errors, `eslint` 0 problems, `jest` 41/41 pass (locale parity included) |

Backups kept on the server: `/var/www/swon/Backend/.env.bak-20261030-152953` (before rotation),
`.env.bak-20261030-153947` (before production mode), `dist.old-*` (previous builds),
`/etc/nginx/sites-enabled/swon-api.bak-*` (before the legal routes).

---

## 2. Open items (need you)

### 2.1 Blocks the admin console login
`MSG91_OTP_TEMPLATE_ID` is empty, so `/auth/otp/request` now answers 503 (by design — it must never hand out a
code). The **admin console signs in through that endpoint**, so console login is down until the template id is
set, while the mobile app is unaffected (it uses the MSG91 widget and the backend re-verifies at
`/auth/msg91/verify`).

Get the DLT-approved OTP template id from the MSG91 dashboard → OTP → Templates, then:
`MSG91_OTP_TEMPLATE_ID=<id>` in `/var/www/swon/Backend/.env` and `systemctl restart swon-backend`.

Emergency rollback if anything else misbehaves:
`cp /var/www/swon/Backend/.env.bak-20261030-153947 /var/www/swon/Backend/.env && systemctl restart swon-backend`
(this restores development mode and the sim OTP — only use it to unblock yourself, never with real users on the app).

### 2.2 Google Maps key
The key is embedded in the APK manifest. Restrict it in Google Cloud Console → APIs & Services → Credentials →
the key → **Application restrictions: Android apps** → package `com.swon.app` + the release SHA-1
(`a3a8b124…b49f183a` for the SWON upload key). Without this, anyone can use your key and your quota is billed to you.
One copy of the key also sits in `Documentation/MyOpportunities-Map-Mockup.html` — delete or redact it.

### 2.3 Payments
Production is `disabled`: every collection/payout route answers a retryable 503 and the payout queue parks work
instead of retrying. **Record-only flows still work** (`earnings/approve`, `earnings/mark-paid` never touch the
gateway), so hosts can approve the day and record a UPI/bank reference — the worker sees Paid.
Razorpay is Phase 6 and is blocked on the merchant account, not on code.

---

## 3. Play Console — paste-ready answers

### 3.1 App access
- Login required: **yes** — phone number + OTP.
- Instructions: "Enter any Indian mobile number you control, tap Continue, then type the 6-digit code you receive by SMS. New numbers choose a role (Worker or Host) on first sign-in. If you cannot receive Indian SMS, use the review account: `<phone>` / code delivered to `<your phone>`."

### 3.2 Data safety — what the app actually collects

| Play category | Collected | Shared | Purpose | Required? |
|---|---|---|---|---|
| Personal info → Phone number | yes | with MSG91 (OTP delivery) | account, login | required |
| Personal info → Name | yes | no | profile, hiring | required for hiring |
| Personal info → Other info (government ID number, masked to last 4) | yes | no | identity verification | required to be verified |
| Photos and videos → Photos | yes | no | ID documents + selfie for verification | required to be verified |
| Location → Approximate / precise | yes (only if granted) | with Google Maps (map display) | distance to jobs, map pins | optional |
| Financial info → User payment info / earnings | yes | with the payment provider once enabled | wages, payouts, records | required for payout |
| App activity → In-app actions | yes | no | attendance, applications, ratings | required |
| Device or other IDs | no | — | — | — |
| Contacts / SMS / call logs / files | **no** | — | — | — |

- Data encrypted in transit: **yes** (HTTPS only; `usesCleartextTraffic=false`).
- Data deletion: **yes** — in-app (Profile → Settings → Delete my account) and at `https://api.swon.in/delete-account`.
- Ads: none. No third-party analytics SDK in the bundle.

### 3.3 Financial features
Declare: the app facilitates **payment for real-world work** (wages). It does not lend, does not issue credit and
does not sell digital goods, so Play Billing is not applicable. Online collection is currently disabled in-app.

### 3.4 Content rating / audience
Everyone 18+ (work marketplace). No ads, no user-to-user chat, no gambling, no violence.

### 3.5 Store listing
- Privacy policy URL: `https://api.swon.in/legal/privacy-policy.html`
- Account deletion URL: `https://api.swon.in/legal/account-deletion.html`
- Terms: `https://api.swon.in/legal/terms-of-service.html`
- Short description (≤80 chars): `Find daily work near you in Coimbatore and Tiruppur. Get paid on time.`
- Full description: see `Documentation/store-listing-full-description.txt`
- Screenshots: **still needed** — 6 phone screenshots (login, job feed, job detail, attendance, earnings, host dashboard). Take them from the release build so they match the shipped UI.

---

## 4. Post-launch backlog (not blockers)

1. Push notifications (`expo-notifications`) — job accepted, shift reminder, payment released. Backend already has a
   notifications module; this needs the device-token endpoint wired to a sender.
2. Crash reporting (Sentry or equivalent) — today a field crash is invisible.
3. OTA updates (`expo-updates`) — without it every fix costs a Play review.
4. `FlatList` for the job feed and applications list (currently `map()` inside `ScrollView`).
5. R8/minify + resource shrinking (APK ~75 MB today) — needs one device smoke test.
6. Off-box copy of KYC uploads (object storage or a second host). The nightly timer only protects against
   accidental deletion on the same machine.
7. Razorpay adapter + webhook + reconciliation (Phase 6, ~3-4 days once the merchant account is approved).
