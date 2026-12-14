# Migration check — STAGE 1 result (server, services, boot, host)

Date: 2026-10-30 · Run by: owner's agent · Reviewed by: Hermes
Target: srv2108937 · 201.18.204.161 · Ubuntu 26.04.1 LTS · uptime 14h49m at check time

## Verdict: PARTIAL — migration sound, two hygiene gaps, nothing missing

| Check | Actual | Verdict |
|---|---|---|
| swon-backend active | active (running) since 2026-10-29 18:53 UTC, PID 5347, 178 MB | PASS |
| swon-backend enabled | enabled | PASS |
| nginx active / enabled | active since 17:59 UTC, enabled | PASS |
| mysql active / enabled | active since 17:59 UTC, enabled, MySQL 8.4.11 | PASS |
| Unit points at dist | `ExecStart=/usr/bin/node /var/www/swon/Backend/dist/main.js`, `WorkingDirectory=/var/www/swon/Backend`, `EnvironmentFile=-…/.env`, `Restart=always` | PASS |
| Listening on 3000 | `0.0.0.0:3000` | PASS (but see S1-3) |
| Timezone + clock | Etc/UTC, synchronized, NTP active | FAIL (see S1-1) |
| Disk free | 93G of 96G free (4% used) | PASS |
| Swap | 0 B | FAIL (see S1-2) |
| Failed units | none | PASS |

Host baseline (new, newer than the old box): Ubuntu 26.04.1, MySQL 8.4.11, node v24.22.2,
nginx 1.28.3, RAM 7.7 GiB. Backend runs as `User=root`. Two drop-ins exist:
`production.conf` and `user.conf`.

## Findings

S1-1 · Host timezone is UTC, not IST. The backend derives business "today" in code with its own
+05:30 offset (`todayIst()`), so payroll/attendance dates are NOT shifted by this. The real exposure
is cron: a job written as `0 2 * * *` fires at 02:00 UTC = 07:30 IST. Decision deferred to Stage 5
(what the backup/integrity cron actually says). If changing it to Asia/Kolkata, first run
`SELECT table_name,column_name FROM information_schema.columns WHERE data_type='TIMESTAMP' AND
table_schema='swon_production';` — TIMESTAMP converts with the zone, DATETIME does not. Empty result
= safe to change.

S1-2 · No swap on a 7.7 GB box. Not a migration fault; the risk is an OOM kill of MySQL or the API
instead of graceful slowdown. Remedy later: 2 GB swapfile (`fallocate -l 2G /swapfile`, chmod 600,
mkswap, swapon, add to /etc/fstab). No downtime.

S1-3 · API listens on `0.0.0.0:3000` instead of loopback. Whether that is reachable from the internet
depends on the firewall → confirmed/denied in Stage 5. If open, bind to `127.0.0.1` or block 3000 in
ufw. MySQL is correctly on `127.0.0.1:3306`.

S1-4 · Backend runs as root. Same shape as the old box, so not a migration regression. A dedicated
`swon` user is the correct end state, but do NOT change it during the audit — a wrong permission
takes the API down.

## Open items carried forward
- Stage 5: firewall state for 3000, cron schedule times vs UTC, certbot timer.
- Later (not blockers): add swap, bind 3000 to loopback, consider non-root service user, decide timezone.
