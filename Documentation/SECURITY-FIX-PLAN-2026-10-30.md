# SWON VPS — security fix plan (2026-10-30)

Audited: srv2108937 / 201.18.204.161 · Ubuntu 26.04 · nginx 1.28.3 · MySQL 8.4.11
Evidence for every finding came from the live box or from outside it.

## Phase 1 — safe now, no downtime, no lockout risk (I can do this, ~10 min)

| # | Fix | Why | Risk | Rollback |
|---|---|---|---|---|
| 1.1 | Add security headers to the api + admin vhosts: `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and a conservative CSP for the admin SPA | Blocks clickjacking, MIME sniffing, downgrade attacks | A too-strict CSP can break the admin console → ship report-only first, then enforce | remove the `add_header` lines, `nginx -t && systemctl reload nginx` |
| 1.2 | Raise TLS floor to 1.2 (drop 1.1) | 1.1 is deprecated and weak | None for modern clients | restore `ssl_protocols` line |
| 1.3 | `server_tokens off` | Stops nginx advertising its version on error pages | None | set back to `on` |
| 1.4 | `chmod 600` on `/root/migration/*.tar.gz`, `/root/backups/env-*`, `/root/backups/*.sql.gz` | Those hold .env, private TLS keys and dumps | None | `chmod 644` |
| 1.5 | Install + enable fail2ban with `sshd` and `nginx-http-auth` jails | Kills the password-guessing attack on SSH and the admin login | A wrong jail can ban your own IP → whitelist your IP first | `systemctl stop fail2ban; apt remove fail2ban` |

Verify after Phase 1: `curl -sI https://api.swon.in/api/v1/health` shows the new headers;
`openssl s_client -tls1_1` is refused; `fail2ban-client status` lists both jails; the app still logs in.

## Phase 2 — SSH hardening (needs YOUR public key first, ~10 min)

Order matters: adding the key is what makes the lockdown safe.

| # | Step | Detail |
|---|---|---|
| 2.1 | Add your own key | paste `~/.ssh/id_ed25519.pub`; append to `/root/.ssh/authorized_keys` |
| 2.2 | Prove it | open a SECOND terminal, log in with the key only — keep the first session open |
| 2.3 | Disable password auth | `PasswordAuthentication no`, `PermitRootLogin prohibit-password`, `KbdInteractiveAuthentication no` in `/etc/ssh/sshd_config.d/99-swon.conf` |
| 2.4 | Apply and prove | `sshd -t && systemctl reload ssh`; new session with key must work, password must be refused |
| 2.5 | Remove my key | if you prefer, delete my line from `authorized_keys` when we are done |

Never run 2.3 before 2.2 succeeds. If something goes wrong, log in from the Hostinger console.

## Phase 3 — the critical one: dev OTP on a public API (needs a decision)

While `NODE_ENV=development`, `POST /api/v1/auth/otp/request` returns the code to anyone who asks, so any account — including admin — can be taken over by a stranger. Three options, pick one:

| Option | What it does | Cost |
|---|---|---|
| A. Accept for the test window | nothing changes; keep the database free of real personal data, and close the window by finishing testing | zero, but the hole stays open |
| B. nginx IP allowlist on `/api/v1/auth/otp/` | only your IPs may request a code | the phone app stops working on mobile data (needs your home/office IP each time) |
| C. Real SMS + production mode | `MSG91_OTP_TEMPLATE_ID` + approved DLT template + `NODE_ENV=production` + `OTP_SIM=false` | needs the DLT template approved; then no simulated codes exist at all |

Recommendation: A for the next few days while you test with junk data, then C before any real worker signs up. B only if the test server must stay up longer than a few days.

## Phase 4 — hygiene, this week

| # | Fix | Why |
|---|---|---|
| 4.1 | Apply the 6 pending OS updates (`apt upgrade`), reboot in a quiet window | unattended-upgrades will do it eventually; a reboot also proves the box comes back |
| 4.2 | Rate limit `/api/v1/auth/` at nginx (`limit_req`) | the API's own limit is 60s per phone; nginx should also cap per IP |
| 4.3 | Consider running `swon-backend` as `swon-app` instead of root | a service compromise then isn't root |
| 4.4 | Consider binding the API to 127.0.0.1 (`main.ts` `app.listen(port, env.HOST ?? '0.0.0.0')`) | the firewall is the only thing protecting port 3000 today |

## What is already correct (do not "fix" these)
MySQL bound to 127.0.0.1 only · ufw allows 22/80/443 only · port 3000 unreachable from outside ·
protected routes answer 401 without a token · CORS is a 3-origin whitelist · no directory listing ·
no source maps in the admin build · `.env` is 600 · uploads empty and 750 · unattended-upgrades enabled.
