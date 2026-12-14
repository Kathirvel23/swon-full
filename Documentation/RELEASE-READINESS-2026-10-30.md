# SWON — final pre-publish check (2026-10-30, 23:30–00:45 IST)

**What this file is:** the last gate before a Play upload — every check that could be run from this machine,
the commands behind each claim, and the items only a human with the phone and the Play Console can close.

**Honesty limits:** no Android device or emulator was attached, so **no phone behaviour was verified** — the
mobile column is types, lint, tests and inspection of the built artifact. Nothing was uploaded to Play, and no
Play Console, MSG91 dashboard or Google Cloud credential was used.

**Verdict: READY WITH BLOCKERS for internal testing. NOT READY for a production publish** — four items are
outside what this machine can do (AAB, Play Console forms, Maps key restriction, a phone pass). Details in §4.

---

## 1. P0 found DURING this check — and fixed

**The live API had silently gone back to handing out login codes.**
`POST /auth/otp/request` answered `{"challengeId":…,"devCode":"014442"}` — a public account-takeover hole,
exactly the one closed earlier today.

Cause: `/var/www/swon/Backend/.env` was rewritten at **18:00:02 UTC** (its `NODE_ENV` back to `development`,
`OTP_SIM` back to `true`); journald shows an interactive root session ending at **18:00:20**, and the service
was restarted at **18:27:24** — nothing in this session did either. No cron job or deploy script touches those
keys (`/etc/cron.d/swon-backup` only dumps MySQL).

Fix, made durable rather than repeating the edit: **the `NODE_ENV` line was removed from `.env` entirely**, so the
systemd unit's `Environment=NODE_ENV=production` is the only source of truth and a restored `.env` cannot flip the
environment unless it re-adds that line. `OTP_SIM=false` kept for readability.

Verified after restart, from the public URL:

```
GET  /api/v1/health            → 200
POST /auth/otp/request         → 503 SERVICE_UNAVAILABLE
                                 "SMS login is not configured on this server (MSG91_OTP_TEMPLATE_ID)…"
devCode occurrences in response → 0
process env (from /proc/<MainPID>/environ) → NODE_ENV=production  OTP_SIM=false
```

**Whoever/whatever edited the file at 18:00 UTC must be identified** — if it was the Hostinger AI agent or a
second session, it will happen again. The .env is now resilient to it, but the reason is not known.

---

## 2. What passed (with the command behind it)

### Code quality gates
| Check | Mobile | Backend |
|---|---|---|
| `tsc --noEmit` | 0 errors | 0 errors |
| ESLint | 0 problems (`eslint src`) | oxlint via `npm run lint` |
| Tests | `jest` — 5 suites, **41/41** | `vitest run` — 33 files, **413/413** |
| `console.log` in shipped source | 0 | n/a |
| i18n parity | 609 keys, **0 missing** in hi or ta | n/a |

### The artifact that will be uploaded
`builds/SWON-1.0.0-2026-10-30e.apk` · 71.7 MB · sha256 `271ea939bd9293f3…`

| Fact | Value |
|---|---|
| package / version | `com.swon.app` · versionCode **1** · versionName 1.0.0 |
| SDK | min 24 · target **36** |
| ABIs | arm64-v8a, armeabi-v7a (x86 excluded — fine for phones, not for an emulator) |
| Signature | `CN=SWON, O=SWON, L=Coimbatore` · SHA-1 `a3a8b124…b49f183a` (upload key, not debug) |
| `allowBackup` | false |
| `usesCleartextTraffic` | false |
| Embedded API base | `https://api.swon.in/api/v1` (fails the build closed if not https) |
| OS splash icon | `@drawable/splash_blank` — no Expo chevron before the brand reveal |
| Features in this bundle | zoom-in splash, KYC banner on Me, `sms-otp` autofill + auto-submit, production payment gating |

**Permissions requested** (from `aapt dump permissions`): INTERNET, ACCESS_NETWORK_STATE, ACCESS_WIFI_STATE,
ACCESS_COARSE_LOCATION, ACCESS_FINE_LOCATION, CAMERA, VIBRATE, WAKE_LOCK, FOREGROUND_SERVICE,
RECEIVE_BOOT_COMPLETED, USE_BIOMETRIC, USE_FINGERPRINT, READ/WRITE_EXTERNAL_STORAGE (capped at SDK 32).
No restricted permission is present: **no SMS/call-log read, no background location, no MANAGE_EXTERNAL_STORAGE,
no QUERY_ALL_PACKAGES.** (SMS autofill works through Play Services and needs none of those.)

**Cleartext audit of the JS bundle:** every `http://` string is third-party metadata (w3.org, json-schema.org,
help.dottoro.com, cssdot.ru, css-infos.net, phrogz.net) plus one `localhost` used by the Metro dev loader.
No app endpoint is plain HTTP.

### Live server
```
GET  /api/v1/health              → 200  (db up, 2–8 ms)
GET  /api/v1/me                  → 401  (auth enforced)
POST /auth/otp/request           → 503  (fail-closed, no devCode)
PUT  /kyc/upload/<ticket> 2 MB   → 401  (auth gate — body accepted, no 413)
PUT  /kyc/upload/<ticket> 13 MB  → 413  (nginx 12m limit works)
https://api.swon.in/legal/privacy-policy.html      → 200
https://api.swon.in/legal/account-deletion.html    → 200
https://api.swon.in/legal/terms-of-service.html    → 200
https://admin.swon.in                              → 401 (basic auth)
```
Rate limiting (proven earlier today): 150 requests/min per IP per route, then 429; `/health` exempt.
Database: 20 migrations applied · account 4 · job 5 · application 0 · kyc_submission 2 ·
attendance_record 0 · earning 0 · uploads 3 files · disk 6% used.

---

## 3. Functional notes an owner should know before reviewers see the app

- **The marketplace is empty.** 4 accounts, 5 jobs, zero applications. A reviewer opening the feed sees a thin
  product; consider seeding 10–15 realistic jobs in Coimbatore/Tiruppur before submitting.
- **Payments are off by design** (`PAYMENT_PROVIDER=disabled`): approve-the-day and record-a-UPI-reference still
  work, the checkout screen shows "online payment is not enabled yet", and no fake success can be written.
- **The admin console cannot log in** until `MSG91_OTP_TEMPLATE_ID` is set: it uses the backend OTP path, which now
  correctly refuses to hand out codes. Mobile users are unaffected (they use the MSG91 widget).
- **WhatsApp OTPs cannot be auto-filled** by Android; the keyboard chip reads SMS only. Paste works and now
  auto-submits.

---

## 4. Blockers for a production publish (all outside this machine)

1. **No AAB.** Only the APK is built; Play requires an `.aab`. Build it and bump `versionCode` for every upload.
2. **Play Console content**: data safety form, content rating questionnaire, financial-features declaration,
   App access instructions (test number + how a reviewer gets the code), 6 phone screenshots. Draft answers are in
   `Documentation/PLAY-RELEASE-PACK-2026-10-30.md`.
3. **Google Maps key** still unrestricted — restrict it to `com.swon.app` + the release SHA-1 in Cloud Console.
4. **No phone pass on this build.** The splash pacing, OTP chip, KYC banner and a real KYC photo upload must be
   walked once on the device; nothing in this file substitutes for that.

## 5. Known post-launch gaps (not blockers)
Push notifications, crash reporting, OTA updates, `FlatList` for long feeds, R8/minify (~75 MB APK), off-box copy
of KYC uploads (the nightly timer is same-host only), Razorpay adapter.
