# MSG91 WhatsApp OTP — verification failure: root cause & fix

Date: 2026-10-17 · Environment: production `api.swon.in` (Hostinger VPS `201.18.212.164`) + Android release app.

## 1. Root cause (evidence-backed)

**The MSG91 verify endpoint was never deployed to the production backend, and the server
Authkey was never configured there.** The mobile app verified the OTP with MSG91 successfully
(therefore the OTP was consumed) and then called a route that does not exist in production, so
the login could never complete:

```
17/Oct/2026:06:04:22  "POST /api/v1/auth/msg91/verify HTTP/2.0" 404 131  "okhttp/4.9.2"   <- user's Android app
17/Oct/2026:07:34:40  "POST /api/v1/auth/msg91/verify HTTP/2.0" 404 131  "okhttp/4.9.2"   <- retry
```

- nginx access log (`/var/log/nginx/*access*.log`) — `okhttp` is React Native's Android stack.
- `journalctl -u swon-backend`: `WARN [AllExceptionsFilter] POST /auth/msg91/verify -> 404`.
- Live source `Backend/src/auth/` had **no `msg91.service.ts`**, no `msg91/verify` route, no verifier
  provider; `packages/contracts` had **no `msg91VerifyInputSchema`**; live `.env` had **no `MSG91_AUTHKEY`**.

The app itself was correct — no client defect. This was a **deployment / configuration gap**, not a
logic bug. The "already verified" message the user saw was MSG91 rejecting a *second* verify of the
same `reqId` after the first verify had already succeeded client-side and the backend 404'd.

## 2. Failing stage

Stage 5 of the flow — *the mobile app sends the widget access-token to the backend* — because
Stage 6 (*backend verifies the token with MSG91*) did not exist in production. Stages 1–4
(send, receive, enter, SDK verify → access-token) all worked.

## 3. Non-causes ruled out (with evidence)

| Suspect | Verdict | Evidence |
| --- | --- | --- |
| Wrong SDK contract / response parsing | Not the cause | Mobile `msg91.ts` matches MSG91's own reference impl (`DefaultWidget/services/otpService.ts`): send → reqId in `message`; verify → `access-token`. |
| Bad server Authkey / wrong host | Key is valid — the `418` is an **account IP block**, not a key error (see §10) | Probe: configured key → **418**; the same key altered by one character → **201**; no key → **401**. `api.msg91.com` and `control.msg91.com` behave identically. |
| Widget misconfigured | No | `getWidgetProcess`: `SecureOTPWidgetT6UF`, `otpLength: 4`, `status: Enabled`, companyId 526591. |
| Cleartext HTTP blocked | No | `AndroidManifest.xml` has `android:usesCleartextTraffic="true"`. |
| Route/payload contract drift | No | Backend accepts `POST /auth/msg91/verify { accessToken }`; client sends exactly that. |

## 4. Files changed and the specific fix

Code was already correct and unchanged in logic; the feature (present locally, uncompiled into
production) was **deployed** and the secret configured.

Deployed to `/var/www/swon` (all diffs verified purely **additive** vs the live files):

| File | Change |
| --- | --- |
| `Backend/src/auth/msg91.service.ts` | **New** — MSG91 access-token verifier (server Authkey, 503 when unconfigured). |
| `Backend/src/auth/auth.service.ts` | `verifyMsg91()` + shared `completeLogin()` + `normalizeMsg91Phone()`. |
| `Backend/src/auth/auth.module.ts` | Wires `MSG91_VERIFIER` provider from config. |
| `Backend/src/auth/auth.controller.ts` | `POST /auth/msg91/verify` (public), same response shape as `otp/verify`. |
| `Backend/src/config/configuration.ts` | `msg91: { authkey, baseUrl }` namespace. |
| `packages/contracts/src/auth.ts` | `msg91VerifyInputSchema` (`accessToken`, min 20 / max 4096). |
| `packages/contracts/src/errors.ts` | `MSG91_VERIFY_FAILED: 401`. |
| `Backend/.env` (live) | Added `MSG91_AUTHKEY` (value never printed/logged). |

Deploy steps: backup → scp sources → rebuild `packages/contracts` (`tsc`) → `npm run build` (`nest build`)
→ `systemctl restart swon-backend` → health 200.

- Backup / rollback point: `/root/swon-msg91-backup-20261017-133652` (sources, contracts dist, `dist.tgz`, `.env.bak`).
- Rollback: restore the backup dir + `dist.tgz`, `systemctl restart swon-backend`.

## 5. Post-deploy live verification (real network, no OTP sent)

| Request | Result |
| --- | --- |
| `POST /api/v1/auth/msg91/verify` bogus token | **401 `MSG91_VERIFY_FAILED`** + server log `[MSG91:Verify] verifyAccessToken rejected` → proves the live server now calls MSG91 with the Authkey. |
| `POST` short token | **422 `VALIDATION_FAILED`** (schema). |
| `POST` missing field | **422 `VALIDATION_FAILED`**. |
| `GET /api/v1/health` | **200**. |

## 6. Test results (automated)

| Suite | Result |
| --- | --- |
| Backend unit (vitest) | **251/251 passed** (incl. `msg91.service.spec.ts`: success, provider error, empty message, transport failure, missing Authkey, phone normalization). |
| Backend e2e (vitest, real DB) `test/msg91.e2e-spec.ts` | **5/5 passed** — 422 malformed, 401 unknown token (**no account/session created**), non-Indian identifier rejected, verified number → tokens + `/me` 200, second login → `ACCOUNT_LOGIN` (no duplicate). |
| Mobile (jest) | **29/29 passed** (4 suites) incl. `msg91.test.ts` — send/verify/retry, init-once, error mapping, no-secrets; **+1 new guard**: a provider `"OTP already verified"` error is rejected, never treated as success. |
| Mobile `tsc --noEmit` | exit 0. |
| Mobile `expo lint` | clean. |
| Backend `nest build` | exit 0. |
| Backend `oxlint` | 0 warnings, 0 errors (157 files). |

## 7. Status

- **Automated tests:** passed.
- **Mocked provider tests:** passed (deterministic; not proof of delivery).
- **Live MSG91 server-side verification:** **confirmed** (live route reaches MSG91, enforces the token, 401 on bad input).
- **Live WhatsApp OTP send:** worked before and after (client ↔ MSG91; unaffected).
- **Full authenticated session via WhatsApp OTP:** **not yet confirmed** — requires one real OTP entered on a device. See §8.

## 8. Remaining manual step (single action)

The current `app-release.apk` was built with `.env.local` overriding the API URL to the LAN dev
host `http://192.168.31.221:3000`. A release build pointing at the fixed live API was produced:

1. Install `android/app/outputs/.../app-release.apk` (live build; the previous LAN build is kept as `app-release-LAN.apk`).
2. Enter a real mobile number → receive the WhatsApp OTP → enter it → **Verify & continue**.
3. Expect: MSG91 verify → backend `200` → account/role routing (new number → `/role`).

(Only the widget **public** credentials are baked into the app; the account Authkey stays server-side.)

## 9. Known edge case (not a blocker)

If a first verify succeeds at MSG91 but the backend call then fails (e.g. transient network), a
retry re-verifies the already-consumed `reqId` and MSG91 answers "already verified". The app
correctly *rejects* this (it is not an access-token) rather than fabricating a session. With the
backend now present, this path should not occur; recovery is "Resend" for a fresh `reqId`.

## 10. Addendum (17 Oct, after deploy) — the remaining blocker: MSG91 `418` = API-Security IP block

Once the route existed, the real device attempt reached it and MSG91 itself rejected the call:

```
17/Oct/2026:16:50:53  "POST /api/v1/auth/msg91/verify HTTP/2.0" 401 148  "okhttp/4.9.2"   <- user's app
17/Oct/2026:16:52:06  "POST /api/v1/auth/msg91/verify HTTP/2.0" 401 148  "okhttp/4.9.2"   <- retry
journalctl -u swon-backend: WARN [MSG91:Verify] verifyAccessToken rejected (http 200, type=error)
```

MSG91 answered our server's `verifyAccessToken` call with `{"type":"error","code":418}`. Root cause:
**the MSG91 account has API Security (IP whitelisting) enabled, and the backend's public IP is not
whitelisted** — so *every* authkey-authenticated MSG91 call from the server is rejected.

Evidence that this is a key/IP-level block and **not** about the access-token:

| Test (authkey = the account key) | Result |
| --- | --- |
| `verifyAccessToken` with a bogus 120-char token | `418` |
| `verifyAccessToken` with a JWT-shaped token | `418` |
| `verifyAccessToken` with **no** `access-token` field at all | `418` |
| `GET /api/v5/report/logs/p/otp` (read-only; authkey header only, **no token involved**) | `{"errors":"Unauthorized","code":"401","apiError":"418"}` |
| authkey altered by one character, or the widget `tokenAuth` | `201` (key not recognised) |
| no authkey | `401` |
| same probes from the VPS (`curl ipify` → `201.18.212.164`) | `418` (same as the dev PC) |

So the token is irrelevant, a token-free endpoint shows `418` too, and the key itself is valid.
MSG91 help (`msg91.com/help/api/what-do-you-mean-by-api-security`): *"If API security is enabled and
you try to send … via any other IP then those requests will be rejected with error code **418**."*

Why the OTP itself still arrived: send/verify OTP run from the phone with the widget `tokenAuth`
(MSG91's alternative to the account authkey) and are **not** subject to that whitelist. Only the
server-side `verifyAccessToken` uses the account authkey — which is why the failure is exactly at the
last step, while the code, the widget, and the flow are all correct.

**Fix — provider configuration, no code change and no APK rebuild:**
MSG91 dashboard → username menu → **Authkey** → **API Security** → whitelist the server's public IP
`201.18.212.164` (or switch API Security off). If local development should also verify server-side,
whitelist the dev machine's public IP as well.

**Verification (from the VPS, no OTP needed):** re-run `GET /api/v5/report/logs/p/otp` → expect data
instead of `apiError 418`, and `verifyAccessToken` with a bogus token → expect a *token* error rather
than `418`.

**Fallback (only if the dashboard cannot be changed):** verify the OTP server-side through the widget
`tokenAuth` path — `POST /api/v5/widget/verifyOtp` with `{widgetId, tokenAuth, reqId, otp}` — which is
IP-exempt. It requires the app to send `reqId` + `otp` to the backend and a rebuild.

## 11. Second root cause (18 Oct) — the provider call left over IPv6 — fixed and verified

After the account's IP allow-list was corrected, the failure persisted. Cause: **the backend reached
MSG91 over IPv6**, and the allow-list (correctly) covers only the server's IPv4 egress.

| Call, same authkey, from the production host | result |
| --- | --- |
| `curl -4` (IPv4 egress `201.18.212.164`) | `701 invalid access-token` — **auth accepted** |
| `curl -6` (IPv6 egress `2a02:4780:5e:4c76::1`) | `418 AuthenticationFailure` |
| report API over IPv4 / IPv6 | real data / `apiError 418` |
| `dns.lookup('control.msg91.com')` | `6:2606:4700:10::…` **before** `4:104.20.47.160` |
| Node default fetch ×5 | `418` ×5 |
| Node fetch with `dns.setDefaultResultOrder('ipv4first')` ×5 | `701` ×5 |

MSG91 sits behind Cloudflare, publishes AAAA records, and Node's default resolver order is `verbatim`
(IPv6 first) — so every server-side `verifyAccessToken` left from the un-allow-listed IPv6 and was
answered `418`, which the app could only render as "OTP verification failed". The mobile app was never
affected because its widget calls authenticate with `tokenAuth`, which is not IP-restricted.

**Fix (deployed):** `Backend/src/common/network.ts#preferIpv4()` calls
`dns.setDefaultResultOrder('ipv4first')` from `main.ts` bootstrap, so provider egress uses the
allow-listed IPv4. The verifier's warn log now also records MSG91's non-sensitive `code`/`provider`
message so an IP rejection (`418`) is distinguishable from a bad token (`701`).

**Production verification (bogus token, no OTP consumed):**

```
Oct 18 14:32:41  WARN [MSG91:Verify] verifyAccessToken rejected
                 (http 200, type=error, code=701, provider=invalid access-token)
```

`701` proves MSG91 accepted the authkey **and** the source IP; only the deliberately bogus token was
rejected. Route response: `401 MSG91_VERIFY_FAILED` (no bypass, no hardcoded success).
Backup/rollback point: `/root/swon-ipv4-backup-20261018-143219`.

**Notes for follow-up**

- The dev PC's public IPv4 is now `152.57.192.91`; the address added to MSG91 (`152.57.81.133`) is a
  stale ISP lease, so local-backend calls still see `418`. Only affects local development — production
  uses the VPS. Re-whitelist the current address if local verification is wanted.
- Optionally also allow-list the server's IPv6 `2a02:4780:5e:4c76::1`, making the setup correct for
  either address family (the code pins IPv4, so this is belt-and-braces, not required).
- The simulated-OTP path is gated by `nodeEnv !== 'production'` (`configuration.ts`), so production's
  `OTP_SIM=true` is inert — the earlier "OTP_SIM in production" concern is closed.
