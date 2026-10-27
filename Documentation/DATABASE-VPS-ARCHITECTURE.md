# Production Database + VPS Architecture — 7-stage hardening plan

**Created:** 2026-10-27 · **Status:** architecture approved for execution
**Scope:** the production MySQL database and the Hostinger VPS (201.18.212.164) that serves `api.swon.in`.
**Owner:** kathi (execution via the VPS AI agent, or by Hermes over root SSH).
**Why this exists:** the server was wiped and rebuilt on 2026-10-27. The rebuild worked, but it exposed
that the platform has **no disaster-recovery rehearsal, no drift guard, no monitoring, and no
least-privilege access model**. This plan closes those gaps in seven stages, each independently
verifiable.

---

## 1. Measured baseline (read from the live box on 2026-10-27 — not from memory)

| Item | Measured value |
|---|---|
| Tables / models | 46 base tables, 43 Prisma models, 1002-line `schema.prisma` |
| Migrations | 14, all applied, `prisma migrate status` clean |
| Constraints | 39 `CHECK` constraints (state-machine guards), 68 foreign keys, ~170 indexes |
| **Schema drift** | **ZERO.** A fresh database built from migrations alone diffs **0 lines** against production |
| Reference seed | Reproducible from migrations: area 25, job_category 55, skill 37, welfare_item 9 |
| Runtime-only data | `platform_config.ATTENDANCE_MANAGER_INCENTIVE_PCT` — written by the admin console, **not** in any migration |
| Database size | 2.9 MB total |
| Data volume | 38 accounts, 8 jobs, 175 sessions, 159 audit rows, 11 KYC submissions, 109 KYC image files |
| MySQL | 8.4.11, `utf8mb4`, `sql_mode=ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,…` (correct), buffer pool **128 MB**, max_connections 151, **binlog ON**, server timezone **UTC** |
| Backups | daily cron added 2026-10-27 (`/etc/cron.d/swon-backup` → `deploy.sh --backup-only`), 30-day retention, code + uploads + DB. **Never restore-tested.** |
| Monitoring | **none** — no Prometheus, no node_exporter, no watchdog, no alerting |
| Host hardening | `ufw` active, **fail2ban inactive**, journald **474 MB uncapped**, no logrotate for the app |
| Permissions | service runs as `User=root`; `.env` is `600 www-data`; `uploads/` is `755 www-data` — inconsistent with the unit |
| Deploys | `scripts/deploy.sh` (8 verified steps) — the first scripted deploy in the project's history |

### The three findings that shaped this plan

1. **A rebuild is reproducible, but not identical.** Migrations reproduce the schema and the reference
   data exactly. One row — the admin console's incentive percentage — lives only in the live database.
   A future wipe would silently lose it.
2. **The app and the database share one privileged user.** `swon_app` holds `ALL PRIVILEGES` on
   `swon_production` and is used for both runtime queries and schema migrations. A compromised app
   can drop tables.
3. **Nothing watches the server.** The 2026-10-25 outage ran **18,258 restarts** over days and was
   noticed only because a person opened the app. `NRestarts` is the only signal, and nobody was looking at it.

---

## 2. Target architecture

```
                    ┌─────────────────────────────────────────────┐
   Internet         │  Hostinger VPS 201.18.212.164               │
   (phone app)      │                                             │
        │           │   nginx :443 ──► api.swon.in  (TLS, LE)     │
        │           │        │                                    │
        │           │        ├──► :3000 swon-backend.service      │
        │           │        │      (User=root → change to www-  │
        │           │        │       data; NODE_ENV=production)  │
        │           │        │              │                     │
        │           │        │              ▼                     │
        │           │        │      Prisma 7 client                │
        │           │        │              │                     │
        │           │        │   ┌──────────┴───────────┐         │
        │           │        │   │  MySQL 8.4 localhost │         │
        │           │        │   │                      │         │
        │           │        │   │  swon_app   (runtime)│ DML only │
        │           │        │   │  swon_migrator DDL   │ root-ish │
        │           │        │   │  swon_ro    (read)   │ SELECT  │
        │           │        │   └──────────┬───────────┘         │
        │           │        │              │                     │
        │           │        │   ┌──────────┴───────────┐         │
        │           │        │   │  /root/backups/      │         │
        │           │        │   │   code-*.tgz         │  daily  │
        │           │        │   │   uploads-*.tgz      │  cron   │
        │           │        │   │   db-*.sql           │         │
        │           │        │   │   binlog-*           │  PITR   │
        │           │        │   └──────────────────────┘         │
        │           │                                             │
        │           │   watchdog.timer ──► auto-restart + alert  │
        │           │   logrotate / journald caps (disk guard)   │
        └───────────┴─────────────────────────────────────────────┘
```

**Data path:** phone → nginx (TLS) → NestJS on :3000 → Prisma → MySQL on localhost.
No database port is exposed to the internet; both DB users are `@localhost` only.

**The four invariants this plan enforces**
- **I1 — Restorable:** the database can be rebuilt from migrations + seed + backup, and a restore is
  *proven* by a drill, not assumed.
- **I2 — Reproducible:** what a fresh database contains is defined by versioned files only; no row
  exists solely because someone typed it into a live table.
- **I3 — Least privilege:** the running app cannot alter the schema; the schema user is not the app user.
- **I4 — Observable:** a crash-loop, a full disk, or a dead API raises an alarm without a human opening
  the app.

---

## 3. The seven stages

Each stage: **one outcome, one prompt, one verification.** A stage is not "done" until its verification
command returns the stated value. Stages are ordered — later stages depend on earlier ones.

| # | Stage | Outcome | Depends on |
|---|---|---|---|
| 1 | **Restore proven** | A backup is restored into a scratch database and row counts are compared. A backup never restored is not a backup. | — |
| 2 | **Database reproducible** | Every row a fresh DB needs is in a versioned migration. A from-zero rebuild equals production. | 1 |
| 3 | **Engine tuned** | A versioned `my.cnf` replaces defaults: buffer pool, timeouts, charset, durability. | 1 |
| 4 | **Least privilege** | Three separate MySQL users replace the single all-powerful one. | 2, 3 |
| 5 | **Host hardened** | Log caps, fail2ban, correct file ownership, disk guard. | 3 |
| 6 | **Observed** | Watchdog auto-restarts a dead API; disk and restart-count alarms exist. | 4, 5 |
| 7 | **Rehearsed** | A full DR drill: restore → boot a second instance → serve → verify → document. | 1–6 |

### Stage 1 — Restore proven
- **Why:** backups have been written since 2026-10-27 but never restored. A corrupt or truncated dump
  is invisible until the day it is needed.
- **Do:** restore the newest `db-*.sql` into `swon_restore_test`, compare every table's row count with
  production, verify the KYC decrypt path, then drop the test database.
- **Prove:** a diff of the two row-count lists is **empty**.

### Stage 2 — Database reproducible
- **Why:** `ATTENDANCE_MANAGER_INCENTIVE_PCT` exists only in the live table. A wipe loses it.
- **Do:** add a migration that seeds that row (idempotent, `INSERT … ON DUPLICATE KEY UPDATE`), so a
  from-zero build produces it. Then build a fresh DB from migrations alone and diff the schema against
  production — expect **0 lines**.
- **Prove:** fresh-DB vs production schema diff = 0; fresh-DB `platform_config` count = production count.

### Stage 3 — Engine tuned
- **Why:** the server runs on MySQL defaults with a 128 MB buffer pool and default timeouts. No config
  file exists, so nothing is versioned or reproducible.
- **Do:** write `/etc/mysql/mysql.conf.d/swon.cnf` — buffer pool sized from RAM, `innodb_flush_log_at_trx_commit=1`,
  explicit `sql_mode`, `utf8mb4`, sane `wait_timeout` / `max_execution_time`, `slow_query_log` on with a
  threshold, UTC timezone. Apply, restart, confirm.
- **Prove:** `SELECT @@innodb_buffer_pool_size` and `@@sql_mode` return the intended values; the API
  still answers 200.

### Stage 4 — Least privilege
- **Why:** `swon_app` holds `ALL PRIVILEGES` and performs migrations. One SQL injection reaches DDL.
- **Do:** create `swon_migrator` (DDL) and `swon_ro` (read-only), reduce `swon_app` to
  `SELECT, INSERT, UPDATE, DELETE` only, keep all three `@localhost`-only, point the deploy script at
  `swon_migrator` and the app at `swon_app`.
- **Prove:** `swon_app` cannot `DROP TABLE`; the API still passes a login round-trip.

### Stage 5 — Host hardened
- **Why:** journald is at 474 MB with no cap, fail2ban is off, and the service runs as root while its
  files are owned by `www-data`.
- **Do:** cap journald at 200 MB with a 7-day retention; logrotate for nginx and the app; enable
  fail2ban for ssh + nginx 429s; create a dedicated `swon` system user owning the app tree, run the
  unit as it; `uploads/` 750 owner-only; `.env` 640 owned by the service user.
- **Prove:** `journalctl --disk-usage` is under the cap; the service runs as `swon`, not root; the API
  still answers 200.

### Stage 6 — Observed
- **Why:** the 18,258-restart outage was invisible. `NRestarts` existed but nothing watched it.
- **Do:** a `swon-watchdog.timer` every minute that checks the public health endpoint and the listener;
  on failure it restarts the unit once and writes an alert line; a second check alarms when
  `NRestarts` climbs above 50 or the disk exceeds 85%. Add a `GET /api/v1/health` that also reports
  DB connectivity and `NRestarts`.
- **Prove:** stop the unit deliberately; within 2 minutes it is back up and the alert line is in the log.

### Stage 7 — Rehearsed
- **Why:** stages 1–6 each work in isolation; only a full drill proves they compose.
- **Do:** run the complete disaster-recovery path on the live box — dump → drop the database → restore
  from backup → `prisma migrate deploy` → boot a second instance on :3999 → serve real traffic-shaped
  requests → verify counts, logins and KYC decryption → document the exact command sequence in
  `Documentation/DR-RUNBOOK.md`.
- **Prove:** the drill restores production to an identical row count with zero manual fixes, and the
  runbook is written from what actually happened.

---

## 4. Execution mechanics

**Two ways to run a stage — pick either:**
- **VPS AI agent:** paste that stage's prompt into the agent's chat. Each prompt is outcome-first,
  numbered, and ends with one "report these values" line.
- **Hermes over root SSH:** I execute the stage directly on the box and return the verification output.
  Faster, and I can fix a failing step on the spot instead of handing it back.

**Rules for every stage (apply to the agent prompts too):**
1. **Never** delete anything under `/root/backups`.
2. **Never** drop a production table or reset a production database. Test only in `swon_*_test` schemas.
3. **Never** print secret values — report lengths, key names, and HTTP codes, not contents.
4. **One change per step.** If a step's result is not the expected value, stop and report — do not improvise.
5. Every stage starts with a backup and ends with the verification command's real output.
6. If a stage fails, leave the box serving traffic and report which step failed and why.

**Rollback for any stage:** restore the stage's backup, then `systemctl restart swon-backend`, then
confirm `curl -s -o /dev/null -w '%{http_code}' https://api.swon.in/api/v1/health` returns 200.

---

## 5. What this plan deliberately does NOT do

- **No schema redesign.** The 46 tables, 39 CHECK constraints and 68 FKs are sound, the drift is zero,
  and the state machines are documented in `Database/STATE_MACHINES.md`. Rewriting the schema now would
  add risk for no gain.
- **No new application features.** This is infrastructure hardening only.
- **No change to the MSG91 or Play Store work.** Those stay on the owner's open list.
- **No high-availability cluster.** One VPS is the current shape. Point-in-time recovery from binlog
  (Stage 1) covers the realistic failure modes at this scale; a second node is a Phase 2 decision.

---

## 6. Open items carried from earlier sessions (unchanged by this plan)

| Item | Status | Owner |
|---|---|---|
| Production `.env` has `NODE_ENV=development` + `OTP_SIM=true` → the live API hands out a login code for any phone | Open — needs the admin console's sign-in changed first | Hermes + owner |
| GitHub repo `Kathirvel23/swon-full` is **public** and its history holds 109 KYC images + the admin phone file | Open — make private + purge history | Owner |
| MSG91 authkey, package/SHA-1 whitelist, DLT approval | Open | Owner (MSG91 dashboard) |
| Play Console account, listing, screenshots, closed test | Open | Owner |
| Hosted privacy-policy and account-deletion URLs | Open | Owner |

---

_Plan created 2026-10-27 from measurements taken on the live box the same day. Every number in §1 was
read from the running server, not recalled._
