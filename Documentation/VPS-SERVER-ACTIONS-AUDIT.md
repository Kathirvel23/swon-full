# SWON — Server / console actions audit (work that cannot be done from the dev machine)

**Created:** 2026-10-23 · **Audience:** the owner (you) or whoever holds the server, MSG91, Google Cloud, GitHub and Play Console logins.
**Why this file exists:** everything in here needs a credential, a console, or a physical phone that the coding agent does not have. Nothing in this file has been done. Each item says exactly what to run or click, and how to know it worked.
**Companion file:** `Documentation/RELEASE-FIX-AUDIT-2026-10-23.md` (what was fixed in the code today, with evidence).
**Update 2026-10-25:** **items 1 and 2 are DONE.** The API is serving again — the crash-loop came from an incomplete copy of the code on the box (a source file missing, an old shared `packages/contracts`, a half-written `dist`), not from the boot guard §1 predicted. Health is 200 from outside and `POST /auth/msg91/verify` reaches MSG91 (`code=701`). **Item 3 stays open:** the server still runs `NODE_ENV=development` + `OTP_SIM=true`, so the live API hands out a login code for *any* phone number — flip both only AFTER the admin console stops signing in with that `devCode`. Evidence: `audit.md` → 2026-10-25.

Order matters. Items 1 → 3 unblock "the app works at all"; 4 → 9 unblock the store upload; 10 is the store itself.

---

## 0. Priority board

| # | Item | Blocks | Who | Est. time |
|---|---|---|---|---|
| 1 | Restart + verify the production API (502) | everything | server access | 10 min |
| 2 | Deploy the current backend (new routes + the boot fix) | login, payments UI | server access | 20 min |
| 3 | Server `.env` checklist | login, KYC, admin | server access | 10 min |
| 4 | MSG91: authkey + whitelist the new package/SHA-1 + DLT | real logins | MSG91 dashboard | 30 min |
| 5 | HTTPS/nginx confirmation for `api.swon.in` | all mobile traffic | server access | 10 min |
| 6 | Database backups + apply the 3 new migrations | money data | server access | 20 min |
| 7 | Host the privacy policy + account-deletion pages | Play submission | hosting | 15 min |
| 8 | Google Maps key: rotate + restrict to `com.swon.app` + SHA-1 | maps, billing | Google Cloud | 15 min |
| 9 | GitHub: make the repo private + purge the ID images from history | legal/privacy | GitHub | 45 min |
| 10 | Play Console: account, signing, data safety, screenshots, closed test | publishing | owner | 2–3 h |

---

## 1. P0 — the production API is down (502 on every request)

**Observed from the dev machine (2026-10-23, 3 attempts):** `https://api.swon.in/api/v1/health` → **502**, `https://api.swon.in/` → **502**. DNS resolves to `201.18.212.164` (the Hostinger VPS). A 502 means nginx is up but nothing is answering behind it.

**Root cause found in the code today (high confidence):** with `NODE_ENV=production` and `PAYMENT_PROVIDER` unset, the API's configuration validation threw `PAYMENT_PROVIDER=mock is not allowed in production` **during boot**, so the process could never start — a crash-loop, which is exactly what nginx reports as 502. This is the same failure shape as the October 3 outage (then it was an empty `KYC_ID_SECRET`). **The code side is fixed** (production now defaults to `disabled`, see fix audit F-01) — but the server must be running the fixed build.

**Do this:**

```bash
ssh root@201.18.212.164
systemctl status swon-backend --no-pager        # expect: active (running) — if it says failed/activating, the crash-loop is confirmed
journalctl -u swon-backend -n 120 --no-pager    # look for the LAST error before each restart
grep -E '^(NODE_ENV|PAYMENT_PROVIDER|PAYMENT_WEBHOOK_SECRET)=' /path/to/backend/.env
```

- If the journal shows `PAYMENT_PROVIDER=mock is not allowed in production` → proceed to item 2 (deploy the fixed code). Do **not** work around it by setting `NODE_ENV=development` on the server.
- If it shows a different error (port in use, Prisma connect, missing secret), fix that first and note it here.
- Then: `systemctl restart swon-backend && sleep 5 && curl -s localhost:3000/api/v1/health`

**Verified when:** `curl -s https://api.swon.in/api/v1/health` returns HTTP 200 with `"status":"ok"` **from your laptop, not from the server**, and stays 200 after a `systemctl restart`.

---

## 2. Deploy the current backend (it is behind — and now it must be redeployed)

The production backend predates the MSG91 login route and the payment routes. Evidence from the last release audit: `POST /api/v1/payments/orders` returned **404** on production while it works locally.

```bash
ssh root@201.18.212.164
cd /path/to/swon/Backend            # wherever the repo lives on the server
git pull                            # or: git fetch && git checkout <release commit>
npm ci                              # install exact lockfile versions
npx prisma generate
npx prisma migrate deploy           # applies the 3 new migrations — see item 6 first
npm run build                       # nest build → dist/
systemctl restart swon-backend
```

**Verify (all from the server, then repeat #1 and #3 from your laptop):**

```bash
curl -s -o /dev/null -w '%{http_code}\n' localhost:3000/api/v1/health          # 200
curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:3000/api/v1/auth/msg91/verify   # 503 (no authkey yet) or 401 — NOT 404
curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:3000/api/v1/payments/orders     # 503 PAYMENT_DISABLED is EXPECTED and correct
```

`503` on the payment routes is the **new, correct** behaviour: payments move no money until a real provider is configured, and the API no longer refuses to boot because of it. The mobile app hides that flow in production builds (fix F-02), so hosts never see a dead button.

---

## 3. Server `.env` checklist

The server's `.env` is the only place these live. Confirm each one (names only — never paste values into chat, tickets or the repo):

| Variable | Required value on the production server | Why |
|---|---|---|
| `NODE_ENV` | `production` | Turns off simulated OTP and dev shortcuts |
| `PORT` | `3000` | nginx proxies to it |
| `CORS_ORIGINS` | the web origins you actually use (e.g. `https://swon.in,https://admin.swon.in`) | Admin console / web |
| `DATABASE_URL` | the production MySQL user + database | Data |
| `JWT_ACCESS_SECRET` | ≥32 random chars (`openssl rand -hex 32`) | Sessions — **was the Oct 3 outage cause when empty** |
| `KYC_ID_SECRET` | ≥32 random chars, **different** from the JWT secret | Encrypts ID numbers |
| `ATTENDANCE_TOKEN_SECRET` | random, dedicated | QR attendance tokens |
| `ADMIN_PHONES` | your admin number(s), comma separated | Grants the admin role |
| `OTP_SIM` | `false` (or omit — production forces it off) | Real OTPs only in production |
| `MSG91_AUTHKEY` | the MSG91 server authkey | Server-side OTP verification |
| `PAYMENT_PROVIDER` | **leave unset** or `disabled` | Payments off until Phase 2; `mock` is refused in production |
| `PAYMENT_WEBHOOK_SECRET` | omit while payments are disabled | Only needed with the mock adapter |
| `UPLOAD_DIR` | a path on a persistent volume, backed up | KYC documents and profile photos |

**Verified when:** the API boots with no config error in the journal, and a real OTP login works (item 4).

---

## 4. MSG91 — real logins + the new app identity

1. **Server authkey:** put the MSG91 authkey into the server `.env` as `MSG91_AUTHKEY` and restart. Without it, `POST /auth/msg91/verify` answers 503 and **nobody can log in from a store build**.
2. **Whitelist the new Android app identity.** The app's package changed from `com.anonymous.workbridge` to **`com.swon.app`** (fixed today, see F-03). In the MSG91 dashboard, wherever the mobile app is registered, update:
   - Package name: `com.swon.app`
   - Release certificate SHA-1: `A3:A8:B1:24:A4:AE:7D:BC:41:08:3D:E8:3E:41:77:9D:B4:9F:18:3A` (the new upload key, created today at `C:/Users/kathi/swon-signing/`)
   - Also add the **Play App Signing** SHA-1 after you upload (Google re-signs the app; Play Console → Release → Setup → App signing shows it). Missing this is the classic "OTP works in testing, fails in production" trap.
3. **Widget settings to confirm:** widget `SecureOTPWidgetT6UF` exists, *Mobile Integration = ON*, OTP length **4**, captcha **OFF**, India-only, send channel = WhatsApp (12) with the SMS retry channel, resend 10 s / 2 retries, expiry 15 min.
4. **DLT / WhatsApp template:** the template used for OTP must be approved for your sender/business; otherwise production sends fail with a provider error even though the code is correct.
5. **End-to-end proof:** install the store build on a real phone and receive a code. That single test proves items 1–4 at once.

---

## 5. HTTPS / nginx

- `api.swon.in` must answer on **443** with a valid certificate (Let's Encrypt via certbot is the current setup) and must **not** rely on plain HTTP: the release app only talks HTTPS (cleartext is now disabled in the release manifest — fix F-05).
- Check: `curl -sI https://api.swon.in/api/v1/health | head -3` → `HTTP/2 200`. And: `echo | openssl s_client -connect api.swon.in:443 -servername api.swon.in 2>/dev/null | openssl x509 -noout -dates` → `notAfter` in the future.
- Renewal: confirm the certbot timer is active (`systemctl list-timers | grep certbot`) so the app does not break in 90 days.

---

## 6. Database — backups and the pending migrations

1. **Back up before deploying** (the deploy applies 3 new migrations):
   ```bash
   mysqldump --single-transaction --routines --triggers swon_prod > /root/backups/swon_$(date +%Y%m%d_%H%M).sql
   ```
2. **Restore drill** (do it once, on a scratch database) — a backup that has never been restored is not a backup.
3. **Cadence:** a daily automated dump with 30-day retention is the minimum. "Nobody ever set it up" is the most common cause of an unrecoverable launch.
4. **Migrations to be applied** by `prisma migrate deploy`: `20261018170000_worker_work_type`, `20261020000000_payment_phase1`, `20261020001000_payment_policy_seed_fix`, `20261020002000_payment_status_check`. All are additive (new tables + nullable columns) — no data rewrite. Locally they are applied and `prisma migrate status` is clean.
5. **Disk/upload retention:** decide how long KYC images stay on disk and make the backup include `UPLOAD_DIR`.

**Verified when:** `npx prisma migrate status` on the server says "Database schema is up to date!" and a test restore succeeds.

---

## 7. Host the two legal pages (Play will not publish without them)

Two finished, self-contained files:

- `Documentation/legal/privacy-policy.html`
- `Documentation/legal/account-deletion.html`

Upload both to your web root and make them reachable over HTTPS, e.g.:

- `https://swon.in/privacy-policy.html`
- `https://swon.in/account-deletion.html`

Suggested nginx snippet (`server_name swon.in`):

```nginx
location = /privacy-policy.html  { root /var/www/swon-legal; }
location = /account-deletion.html { root /var/www/swon-legal; }
```

**Before publishing, fill the `_OWNER TO FILL_` placeholders** in both files (§12 of the policy: legal entity name, registered address, support email, Grievance Officer). Then paste both URLs into the Play Console (store listing → privacy policy; data safety → account deletion URL).

---

## 8. Google Maps key — rotate and restrict

The key is currently a client-side value in the app env. Two actions in Google Cloud Console:

1. **Restrict** the Android key: *Application restriction = Android apps*, package `com.swon.app`, SHA-1 `A3:A8:B1:24:A4:AE:7D:BC:41:08:3D:E8:3E:41:77:9D:B4:9F:18:3A`, **plus** the Play App Signing SHA-1 after upload.
2. **Rotate** the web key and restrict it by HTTP referrer, since it is inlined into a web bundle.
3. Enable only *Maps SDK for Android* (and Maps JavaScript API if the web preview is kept) — an unrestricted key on a live app is a billing incident waiting to happen.
4. Billing: the free monthly credit covers demo scale; confirm the billing account is active or the map shows the "development purposes only" watermark.

---

## 9. GitHub — the repository is public and contains identity documents

**Verified from the dev machine:** `https://github.com/Kathirvel23/swon-full` reports `"private": false`, last pushed 2026-10-22, and the git history contains **109 identity-document images** (`Backend/uploads/*.png`). Anyone can download them today. This is the most serious item in either audit file.

1. **Make it private now** (GitHub → Settings → General → Danger zone → Change visibility). This stops new exposure immediately.
2. **Purge the images from history** (local, then force-push):
   ```bash
   pip install git-filter-repo
   git filter-repo --path Backend/uploads/ --invert-paths
   git push --force --all && git push --force --tags
   ```
   Coordinate with anyone who has a clone: their copies still contain the images.
3. **Rotate any secret that was ever committed.** From the dev machine today: the tracked `Mobile App/.env` held only the API URL and the app-env label, and `Backend/.env` was never tracked — so no server secret appears to have leaked. Verify the same way on the server (`git log --all --name-only | grep -i '\.env$'`).
4. **Going forward:** `Mobile App/.env` is now untracked and ignored (fix F-12), and release keys live outside the repo (`C:/Users/kathi/swon-signing/`).
5. Decide the long-term answer — private repo, or public with a scrubbed history.

---

## 10. Play Console — the publishing steps themselves

1. **Account:** Google Play Console, one-time $25, in the operating entity's name (needs the business details from §7).
2. **Back up the upload key.** `C:/Users/kathi/swon-signing/swon-release.keystore` + `CREDENTIALS-BACKUP.txt` (password inside). Copy both into a password manager and an offline backup. Lose it and you can never update the app; the file is deliberately **outside** the repository.
3. **Enrol in Play App Signing** (the default for new apps) and add the Play SHA-1 to MSG91 and Google Cloud (§4, §8).
4. **Upload the bundle** `Mobile App/android/app/build/outputs/bundle/release/app-release.aab`.
5. **Fill the store forms** using `Documentation/PLAY-STORE-LISTING.md`: listing text, data safety, content rating, target audience, ads declaration, app-access test accounts.
6. **Screenshots (still missing — the only asset gap).** Install the release build on a phone and capture at least 4: worker home, exploration/map, job detail, earnings or attendance. This needs a device, which is why it is listed here. Minimum 2 required by Play.
7. **Closed testing first.** Upload to *Internal testing*, install via the Play link on your own phone, run the smoke list (below), then promote to production.
8. **Review window:** expect 1–7 days for a first submission, longer if the reviewer cannot log in (that is why §5 of the listing doc asks for test accounts with usable numbers).

---

## 11. On-device smoke list (10 minutes, after install)

1. Sign in with a real number → OTP arrives → role select.
2. Worker: nearby work loads, open one opportunity, apply.
3. Host: post an opportunity, open the queue, hire the worker.
4. Worker: check in with the QR, check out. Host: approve the day, complete the job.
5. Worker: earnings shows the amount. Host: payments shows the breakdown **and no mock-checkout button** (production build).
6. Settings → language → Tamil → every screen re-renders (2-line tab labels).
7. Settings → Danger zone → delete a throwaway account → you are returned to the login screen.
8. Kill and reopen: session persists, no crash, no error banner. Rotate the device to landscape on two screens (portrait-locked build should ignore it).

---

## 12. Not in this file, and why

- **Emulator/device screenshots**: needs a device or emulator run; the build machine has ~7 GB RAM and no emulator attached. Owner action (§10.6).
- **Play Console / MSG91 / Google Cloud / GitHub / Hostinger logins**: no credentials available to the agent by design.
- **`PAYMENT_PROVIDER` real adapter (Razorpay)**: Phase 2 by decision; not part of this release.
- **Rotating server secrets**: only needed if §9.3 finds a committed secret — it did not.

---

_Last updated: 2026-10-23._
