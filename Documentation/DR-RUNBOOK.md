# Disaster Recovery Runbook — SWON production

**Audience:** whoever is on the box when something is broken (owner, Hermes over root SSH, or the VPS agent).
**Verified:** 2026-10-27, by an actual drill on the live server — the database was dropped and restored, and
all row counts matched afterwards. Every command below was executed and worked.

Server: Hostinger VPS `201.18.212.164` (`srv2025691`) · app root `/var/www/swon` ·
backend `/var/www/swon/Backend` · database `swon_production` · unit `swon-backend.service`.

---

## 0. First, know what you are looking at

```bash
curl -s https://api.swon.in/api/v1/health
```

| Response | Meaning | Go to |
|---|---|---|
| `200` + `"db":"up"` | healthy | §7 if something else is wrong |
| `503` + `"db":"down"` | API alive, **database unreachable** | §3 |
| `502` from nginx | API process dead or not listening | §4 |
| Connection refused / timeout | nginx down or firewall | §5 |

The health endpoint probes the database on purpose. A `200` with `db:"down"` is impossible — if you see
`200`, the database answered.

---

## 1. Is it just the app? (30 seconds, fixes most incidents)

```bash
systemctl status swon-backend --no-pager
journalctl -u swon-backend -n 40 --no-pager
systemctl restart swon-backend && sleep 15 && curl -s https://api.swon.in/api/v1/health
```

**Wait 15 seconds, not 10.** This app takes ~10 s to boot, so a probe at 10 s reads 502/503 and looks
like a failure when it is not.

The watchdog (`swon-watchdog.timer`, every 2 minutes) does this automatically: it restarts the unit when
health is not 200 and writes `ALERT` lines to `/var/log/swon-watchdog.log`.

---

## 2. Restore the database from a backup (the disaster case)

```bash
# a. take a safety dump FIRST, even if the database looks broken
cd /var/www/swon && bash /root/deploy.sh --backup-only

# b. capture the counts you expect back
mysql -N -B swon_production -e "select (select count(*) from account),(select count(*) from job),(select count(*) from kyc_submission)"

# c. pick the dump you are restoring
ls -1t /root/backups/db-*.sql | head -5

# d. drop, recreate, restore
mysql -e "drop database swon_production; create database swon_production"
mysql swon_production < /root/backups/db-swon_production-<stamp>.sql

# e. the app must restart — its connection pool does NOT reconnect after the database disappears
systemctl restart swon-backend && sleep 20

# f. prove it
mysql -N -B swon_production -e "select (select count(*) from account),(select count(*) from job),(select count(*) from kyc_submission)"
curl -s https://api.swon.in/api/v1/health
```

**Grants survive `DROP DATABASE`** (verified 2026-10-27), so `swon_app` / `swon_migrator` / `swon_ro` keep
working without re-granting. If a user was also dropped, re-create it — see §6.

**Expected:** the three counts identical to step (b); health `200`, `db:"up"`.
**Observed in the drill:** account 38, job 8, kyc_submission 11 — before and after.

---

## 3. API up but the database is unreachable

```bash
systemctl status mysql --no-pager
mysql -e "select 1"
```

- **mysql not running:** `systemctl start mysql`, then **restart the app** (`systemctl restart swon-backend`) —
  the pool will not recover on its own.
- **mysql running but the app says db:down:** credentials or grants. Check `grep -c '^DATABASE_URL=' Backend/.env`
  is 1, then `mysql -u swon_app -p... -h 127.0.0.1 swon_production -e 'select 1'`. If the app user lost its
  grants, re-grant DML only (§6).
- **Disk full** is the usual cause: `df -h /`, then look in `/var/log` and `/root/backups`.

---

## 4. nginx 502 — the app is not listening

```bash
ss -lnt | grep ':3000'                 # nothing? the app is down
systemctl status swon-backend --no-pager
journalctl -u swon-backend -n 40 --no-pager
```

Read the lines **above** `Failed with result 'exit-code'`. Two causes seen in this project's history:

1. **`ERR_MODULE_NOT_FOUND` in `dist/`** — a half-written build. Fix:
   `cd /var/www/swon && bash /root/deploy.sh` (it rebuilds clean and verifies every module exists).
2. **A config guard firing at boot** — e.g. a secret shorter than 32 chars. The message names the variable.

Never "fix" a boot failure by setting `NODE_ENV=development` on the server.

---

## 5. Deploy the current code

```bash
cd /var/www/swon && bash /root/deploy.sh
```

Eight verified steps: preflight → backup (code + uploads + DB) → `npm ci` → `prisma generate` →
build (contracts first) → **verify every module referenced in `src/` exists in `dist/`** → migrate
(as `swon_migrator`) → restart → health on the box **and** from the public URL.

- `--check-only` preflight only · `--backup-only` backup only (the daily cron) · `--skip-migrate` code only
- A failed step leaves the previous build serving and prints the backup path for a rollback.

---

## 6. Accounts and permissions (state as designed)

| MySQL user | Host | Privileges | Used by |
|---|---|---|---|
| `swon_app` | `localhost`, `127.0.0.1` | SELECT, INSERT, UPDATE, DELETE | the API |
| `swon_migrator` | `localhost` | ALL on `swon_production` | `deploy.sh` migrations only |
| `swon_ro` | `localhost` | SELECT | read-only reporting (password not stored — reset when needed) |

```sql
-- recreate if ever needed
CREATE USER 'swon_app'@'127.0.0.1' IDENTIFIED BY '<pw>';
GRANT SELECT, INSERT, UPDATE, DELETE ON swon_production.* TO 'swon_app'@'127.0.0.1';
CREATE USER 'swon_migrator'@'localhost' IDENTIFIED BY '<pw>';
GRANT ALL PRIVILEGES ON swon_production.* TO 'swon_migrator'@'localhost';
FLUSH PRIVILEGES;
```

**Rotating a password without downtime** (MySQL 8.4 dual passwords — this order cannot cause an outage):

```sql
ALTER USER 'swon_app'@'127.0.0.1' IDENTIFIED BY '<new>' RETAIN CURRENT PASSWORD;
-- rewrite DATABASE_URL in Backend/.env, verify, restart the app, then:
ALTER USER 'swon_app'@'127.0.0.1' DISCARD OLD PASSWORD;
```

File ownership: `/var/www/swon/Backend` belongs to `swon-app:swon-app`; `.env` is `640`; `uploads/` is
`750`. `admin-site` belongs to `www-data` (nginx must read it). The service runs as `swon-app`, never root.

---

## 7. Backups — what exists and where

- Location `/root/backups/`, written by `/etc/cron.d/swon-backup` daily via `deploy.sh --backup-only`.
- Contents: `db-swon_production-<stamp>.sql`, `uploads-<stamp>.tgz` (**the KYC images live only here**),
  `backend-code-<stamp>.tgz`.
- Retention: 30 days, pruned automatically by the script.
- **A backup that has never been restored is not a backup.** This runbook's §2 restore was executed on
  2026-10-27 and matched row-for-row.
- The uploads tarball is the one thing that cannot be reconstructed from the database. Keep it current.

---

## 8. What is deliberately not automated

- **Off-site copies.** Backups live on the same disk as the data — a box loss loses both. Copy
  `/root/backups` somewhere else on a schedule.
- **Point-in-time recovery.** `binlog` is ON but no binlog archiving job exists, so recovery is
  "last nightly dump", not "any second". Acceptable at this data volume; revisit before real money moves.
- **Alert delivery.** The watchdog writes alerts to a log; nothing pages a human. Attach that log
  (`/var/log/swon-watchdog.log`) to an uptime monitor or mailer before launch.

---

_Last verified by an executed drill on 2026-10-27. If you change the recovery process, re-run §2 and
update the observed numbers._
