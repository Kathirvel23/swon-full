# Seven-stage execution prompts — Production database + VPS hardening

Paste ONE prompt at a time into the VPS AI agent. Run stage N only after stage N-1 reports success.
Each prompt is short on purpose: a long prompt gets rejected.

Environment facts the agent needs (do not include them in the prompt, the agent can look them up):
- App root `/var/www/swon`, backend `/var/www/swon/Backend`, database `swon_production`
- DB credentials are in `/var/www/swon/Backend/.env` → `DATABASE_URL`
- Deploy script `/root/deploy.sh` (8 verified steps) — use it, don't hand-type deploys
- Backups live in `/root/backups` — never delete them
- API health: `https://api.swon.in/api/v1/health`

---

## STAGE 1 — Prove a backup restores

```
Goal: prove the latest database backup can be restored correctly.

1. Find the newest file /root/backups/db-*.sql. Report its name and size.
2. Create database swon_restore_test. Restore that file into it.
3. For every table, count rows in both swon_production and swon_restore_test. Use "select count(*) from <table>" for each table - do NOT use information_schema.table_rows, it returns InnoDB estimates and reports false mismatches.
4. Compare: the two lists must match exactly. Report any table whose counts differ.
5. Drop swon_restore_test.

Report these values: the backup filename, the number of tables compared, the number of tables with different counts, and whether step 4 passed.
Rules: do not modify swon_production. Do not delete anything in /root/backups. If the restore errors, stop and report the error message.
```

---

## STAGE 2 — Make the database fully reproducible from files

```
Goal: make a from-zero database build identical to production, so a future wipe loses nothing.

1. Read /var/www/swon/Backend/prisma/schema.prisma and find the PlatformConfig model. Confirm what the key column is.
2. Create a new Prisma migration that inserts the row with key ATTENDANCE_MANAGER_INCENTIVE_PCT if it does not exist. Make it idempotent so re-running it is safe. Name it 20261027000000_platform_config_seed.
3. Apply it to production with: cd /var/www/swon/Backend && npx prisma migrate deploy
4. Build a scratch database swon_repro_test from the migrations alone, then compare its table structure to swon_production. Use mysqldump --no-data on both and diff them.

Report these values: the row count of platform_config in production, the number of differing lines in the structure diff, and whether prisma migrate status says the schema is up to date.
Rules: never drop or reset swon_production. Drop swon_repro_test when done. Report the diff output if it is not zero.
```

---

## STAGE 3 — Write and apply a MySQL config file

```
Goal: replace MySQL's default settings with a versioned, correct configuration.

1. Check the server's total RAM with free -m, and the current settings with: mysql -e "select @@innodb_buffer_pool_size, @@sql_mode, @@character_set_server, @@max_connections, @@wait_timeout"
2. Write /etc/mysql/mysql.conf.d/swon.cnf with: innodb_buffer_pool_size = 25% of RAM (rounded to a whole number of MB), innodb_flush_log_at_trx_commit = 1, sql_mode containing ONLY_FULL_GROUP_BY and STRICT_TRANS_TABLES, character-set-server = utf8mb4, max_connections = 200, wait_timeout = 600, slow_query_log = ON, slow_query_log_file set, long_query_time = 1, default-time-zone = '+00:00'
3. Run mysqladmin shutdown, then start mysql. Then systemctl restart mysql.
4. Re-run the settings query from step 1.

Report these values: the RAM in MB, the buffer pool size you chose, and the new value of each setting from step 1 after the restart.
Rules: do not drop any database. If mysql fails to start, restore the original config by deleting the file you created and restarting mysql, then report the error.
```

---

## STAGE 4 — Split the database into three least-privilege users

```
Goal: the running app must not be able to change the schema.

1. Read the DATABASE_URL line in /var/www/swon/Backend/.env and note the current username and database name. Never print the password.
2. As root mysql, create three users restricted to localhost: swon_migrator with ALL PRIVILEGES on swon_production, swon_ro with SELECT only, and keep swon_app for the app but reduce it to SELECT, INSERT, UPDATE, DELETE only (revoke everything else, then grant those four).
3. Verify: connect as swon_app and try to run DROP TABLE account. It must FAIL. Show the error.
4. Update /root/deploy.sh so prisma migrate deploy uses swon_migrator instead of swon_app, and so the app's DATABASE_URL still uses swon_app.
5. Restart the app with systemctl restart swon-backend, then check the health endpoint.

Report these values: the error message from the failed DROP TABLE, the HTTP code from https://api.swon.in/api/v1/health, and the list of privileges on swon_app.
Rules: never print the password. Never drop a table or database. If step 3 unexpectedly succeeds, revoke the extra privileges and report it.
```

---

## STAGE 5 — Harden the host

```
Goal: cap disk usage, block brute force, and stop running the app as root.

1. Set a journald cap: create /etc/systemd/journald.conf.d/swon.conf with SystemMaxUse=200M and MaxRetentionSec=7day, then systemctl restart systemd-journald.
2. Install and enable fail2ban if it is not installed, with a jail for sshd and one for nginx. Start it.
3. Create a system user and group named swon. Give it ownership of /var/www/swon. Change the systemd unit swon-backend.service to run as User=swon and Group=swon, and set the permissions of /var/www/swon/Backend/.env to 640 owned by swon, and /var/www/swon/Backend/uploads to 750 owned by swon. Run systemctl daemon-reload and systemctl restart swon-backend.
4. Check for a logrotate config for /var/log/nginx and create one if missing.

Report these values: journalctl --disk-usage output, whether fail2ban is active, the User= line from systemctl cat swon-backend, and the HTTP code from https://api.swon.in/api/v1/health.
Rules: do not change the nginx vhost for api.swon.in. If the service fails to start after the ownership change, revert the User= line to root, restart, and report the error.
```

---

## STAGE 6 — Add automatic watch and alarms

```
Goal: a dead or flapping API is detected and recovered without a human.

1. Check whether a health endpoint that reports the database connection already exists at https://api.swon.in/api/v1/health. Report what it returns.
2. Create /usr/local/bin/swon-watchdog.sh that: curls the local health endpoint; if it fails, runs systemctl restart swon-backend once; then checks the restart counter with systemctl show swon-backend -p NRestarts and writes a line beginning ALERT to /var/log/swon-watchdog.log when the counter is above 50; also writes an ALERT line when the disk usage on / is above 85 percent.
3. Create /etc/systemd/system/swon-watchdog.service (Type=oneshot, ExecStart=/usr/local/bin/swon-watchdog.sh) and /etc/systemd/system/swon-watchdog.timer running it every minute. Enable and start the timer.
4. Test it: stop the app with systemctl stop swon-backend, wait 90 seconds, then check whether it is running again and whether the log has an ALERT line.

Report these values: the timer's next run time, whether the service came back by itself after the deliberate stop, and the last 3 lines of /var/log/swon-watchdog.log.
Rules: do not change the nginx configuration. Do not stop or modify the database. The test in step 4 must end with the app running and healthy.
```

---

## STAGE 7 — Run a full disaster-recovery drill

```
Goal: prove that a total loss of the database can be recovered from, and write the runbook.

1. Take a fresh backup: cd /var/www/swon && bash /root/deploy.sh --backup-only. Report the backup file names.
2. Drop the database swon_production, then recreate it and restore it from the newest /root/backups/db-*.sql file.
3. Run cd /var/www/swon/Backend && npx prisma migrate deploy, then systemctl restart swon-backend.
4. Compare the row count of every table against the backup you just took. The lists must match exactly.
5. Start a second copy of the app on port 3999 and check its health endpoint answers 200.
6. Write the exact command sequence you used into /var/www/swon/Documentation/DR-RUNBOOK.md.

Report these values: the number of tables compared, the number of tables with different counts, the HTTP code from the second instance on port 3999, the HTTP code from https://api.swon.in/api/v1/health, and the path of the runbook file.
Rules: never delete anything in /root/backups. Keep the app serving traffic throughout. If any step fails, restore from the backup and report which step failed.
```

---

## If you would rather I run a stage

Say the stage number. I execute it over root SSH, verify the same values, and fix a failing step
on the spot instead of handing it back to you.

Recommended order of execution: 1, 2, 3, 4, 5, 6, 7 — each stage's result is the next stage's
precondition, and stage 7 is the one that proves the whole chain works.

**Do Stage 1 first.** It is read-only against production and it tells us whether the backups we
have been writing for the last three days are actually usable.
