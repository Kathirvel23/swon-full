# Seven-stage prompts — SWON production database + VPS hardening

**How to use:** paste ONE block into the VPS AI agent. Each block contains everything the agent
needs — no file reading, no assumptions, no memory of earlier stages. After it reports PASS, paste
the next block.

---

## STAGE 1 — Prove a database backup restores

```
Goal: prove the newest database backup can be restored correctly.

Context: app root /var/www/swon, backend /var/www/swon/Backend, database swon_production on localhost MySQL 8.4. DB credentials are in /var/www/swon/Backend/.env on the DATABASE_URL line. Backups are in /root/backups. API health: https://api.swon.in/api/v1/health

1. Run: curl -s -o /dev/null -w '%{http_code}' https://api.swon.in/api/v1/health   (if not 200, stop and report)
2. Find the newest /root/backups/db-*.sql file. Note its name and size.
3. Create a scratch database: mysql -e "create database swon_restore_test"
4. Restore into it: mysql swon_restore_test < <that file>
5. For every table in swon_production, get the EXACT row count in BOTH swon_production and swon_restore_test using "select count(*) from <tablename>". Do NOT use information_schema.table_rows - it returns InnoDB estimates and produces false mismatches.
6. Write both lists to /tmp/rowcounts_prod.txt and /tmp/rowcounts_test.txt, one "tablename count" per line, then compare them.
7. Report every table whose counts differ. Then drop the scratch database: mysql -e "drop database swon_restore_test"

Report these values, then stop:
- the backup filename and its size
- the number of tables compared
- the number of tables with different counts
- PASS or FAIL

Rules:
- Never modify swon_production.
- Never delete anything in /root/backups.
- Never print the database password.
- If the restore errors, stop and report the exact error message.
```

---

## STAGE 2 — Make the database reproducible from versioned files

```
Goal: make a from-zero database build identical to production, so a future wipe loses no data.

Context: app root /var/www/swon, backend /var/www/swon/Backend, database swon_production on localhost MySQL 8.4. DB credentials are in /var/www/swon/Backend/.env on the DATABASE_URL line. Prisma migrations live in /var/www/swon/Backend/prisma/migrations. API health: https://api.swon.in/api/v1/health

1. Run: curl -s -o /dev/null -w '%{http_code}' https://api.swon.in/api/v1/health   (if not 200, stop and report)
2. The admin console writes one configuration row into the platform_config table that exists in no migration. Find it: mysql swon_production -e "select \`key\` from platform_config" and compare against the rows the migrations create. The known missing key is ATTENDANCE_MANAGER_INCENTIVE_PCT - verify it and check for any others.
3. Create a new migration folder /var/www/swon/Backend/prisma/migrations/20261027000000_platform_config_seed/ with a migration.sql that inserts the missing platform_config row(s). Make it idempotent - use INSERT ... ON DUPLICATE KEY UPDATE so re-running it is safe. Use the exact column names from the table.
4. Apply it: cd /var/www/swon/Backend && npx prisma migrate deploy
5. Confirm: cd /var/www/swon/Backend && npx prisma migrate status
6. Build a scratch database from the migrations alone: mysql -e "create database swon_repro_test", then run prisma migrate deploy against it, then drop it.
7. Compare the structure of that scratch build to production using mysqldump --no-data on both and diff the output.

Report these values, then stop:
- the platform_config keys that were missing from migrations
- the row count of platform_config in production after the migration
- the number of differing lines in the structure diff between the from-zero build and production
- whether prisma migrate status says the schema is up to date
- PASS or FAIL

Rules:
- Never drop, truncate or reset swon_production.
- Never modify any existing migration file - only add the new one.
- Never print the database password.
- If the structure diff is not zero, report the diff output and stop.
```

---

## STAGE 3 — Apply a versioned MySQL config file

```
Goal: replace MySQL's default settings with a correct, versioned configuration.

Context: app root /var/www/swon, database swon_production on localhost MySQL 8.4. Config directory /etc/mysql/mysql.conf.d/ exists on Ubuntu. API health: https://api.swon.in/api/v1/health

1. Run: curl -s -o /dev/null -w '%{http_code}' https://api.swon.in/api/v1/health   (if not 200, stop and report)
2. Measure the machine: free -m
3. Read the current settings: mysql -e "select @@innodb_buffer_pool_size, @@sql_mode, @@character_set_server, @@max_connections, @@wait_timeout, @@long_query_time, @@global.time_zone"
4. Write /etc/mysql/mysql.conf.d/swon.cnf containing:
   [mysqld]
   innodb_buffer_pool_size = <25% of total RAM in MB, rounded to a whole number>
   innodb_flush_log_at_trx_commit = 1
   sql_mode = ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION
   character-set-server = utf8mb4
   max_connections = 200
   wait_timeout = 600
   slow_query_log = ON
   slow_query_log_file = /var/log/mysql/slow.log
   long_query_time = 1
   default-time-zone = '+00:00'
5. Create the log directory if needed: mkdir -p /var/log/mysql && chown mysql:mysql /var/log/mysql
6. Apply it: systemctl restart mysql
7. Wait 10 seconds, then re-run the settings query from step 3 and confirm every value took effect.

Report these values, then stop:
- total RAM in MB and the buffer pool size you set
- the new value of every setting from step 3 after the restart
- the HTTP code from the health endpoint
- PASS or FAIL

Rules:
- Never drop, truncate or reset any database.
- If MySQL fails to start, delete the file you created, run systemctl restart mysql, confirm the API is back to 200, and report the error.
- Never print the database password.
```

---

## STAGE 4 — Split the database into three least-privilege users

```
Goal: the running application must not be able to change the database schema.

Context: app root /var/www/swon, backend /var/www/swon/Backend, database swon_production on localhost MySQL 8.4. The current username and password are in /var/www/swon/Backend/.env on the DATABASE_URL line. The deploy script is /root/deploy.sh. API health: https://api.swon.in/api/v1/health

1. Run: curl -s -o /dev/null -w '%{http_code}' https://api.swon.in/api/v1/health   (if not 200, stop and report)
2. Read the DATABASE_URL line from /var/www/swon/Backend/.env and note the current username and database name. Never print the password.
3. As root mysql, create three users that can only connect from localhost:
   - swon_migrator : ALL PRIVILEGES on swon_production  (used only for schema migrations)
   - swon_ro       : SELECT only on swon_production    (read-only reporting)
   - swon_app      : SELECT, INSERT, UPDATE, DELETE only on swon_production (the running app)
   For swon_app, first REVOKE ALL PRIVILEGES, then GRANT the four privileges. Use the same password as the existing app user for swon_app so nothing else has to change.
4. Prove the restriction: connect as swon_app and try "DROP TABLE account". It MUST fail. Capture the exact error text.
5. Update /root/deploy.sh so the prisma migrate deploy step uses swon_migrator instead of swon_app, while the app's own DATABASE_URL keeps using swon_app. Read the script first and change only what is needed.
6. systemctl restart swon-backend, wait 5 seconds, then check the health endpoint.

Report these values, then stop:
- the error message from the failed DROP TABLE attempt as swon_app
- the list of privileges now held by swon_app (SHOW GRANTS)
- the HTTP code from https://api.swon.in/api/v1/health
- PASS or FAIL

Rules:
- Never print any password.
- Never drop, truncate or reset a database or table.
- Never change the password of the existing app user.
- If step 4 unexpectedly succeeds, revoke the extra privileges immediately and report it.
```

---

## STAGE 5 — Harden the host

```
Goal: cap disk usage, block brute-force logins, and stop running the application as root.

Context: app root /var/www/swon (owned by www-data), service unit swon-backend.service runs /usr/bin/node /var/www/swon/Backend/dist/main.js, MySQL is localhost-only. API health: https://api.swon.in/api/v1/health

1. Run: curl -s -o /dev/null -w '%{http_code}' https://api.swon.in/api/v1/health   (if not 200, stop and report)
2. Cap the system journal: mkdir -p /etc/systemd/journald.conf.d and write /etc/systemd/journald.conf.d/swon.conf containing:
   [Journal]
   SystemMaxUse=200M
   MaxRetentionSec=7day
   Then: systemctl restart systemd-journald
3. Install fail2ban if missing (apt-get install -y fail2ban), create /etc/fail2ban/jail.local with a sshd jail and an nginx jail, then systemctl enable fail2ban && systemctl restart fail2ban
4. Create a service account: groupadd swon && useradd -r -g swon -d /var/www/swon -s /usr/sbin/nologin swon
   Then chown -R swon:swon /var/www/swon
   And: chmod 640 /var/www/swon/Backend/.env  (owner swon)
   And: chmod 750 /var/www/swon/Backend/uploads (owner swon)
5. Edit the unit: systemctl edit swon-backend.service and set:
   [Service]
   User=swon
   Group=swon
   Then: systemctl daemon-reload && systemctl restart swon-backend
6. Confirm the service is running as swon: systemctl show swon-backend -p User
7. Add a logrotate file /etc/logrotate.d/swon-nginx for /var/log/nginx/*.log if one does not already exist.

Report these values, then stop:
- journalctl --disk-usage output
- whether fail2ban is active (systemctl is-active fail2ban)
- the User= value from systemctl show swon-backend -p User
- the HTTP code from https://api.swon.in/api/v1/health
- PASS or FAIL

Rules:
- Do not change the nginx vhost for api.swon.in.
- Never drop or modify any database.
- If the service fails to start after the ownership change, set User=root again in the unit override, restart, confirm 200, and report the error.
- Never print a password.
```

---

## STAGE 6 — Add an automatic watchdog and alarms

```
Goal: a dead or flapping API is detected and recovered automatically, without a human opening the app.

Context: app root /var/www/swon, service unit swon-backend.service, backend listens on 127.0.0.1:3000, API health https://api.swon.in/api/v1/health

1. Run: curl -s -o /dev/null -w '%{http_code}' https://api.swon.in/api/v1/health   (if not 200, stop and report)
2. Look at what the health endpoint returns: curl -s https://api.swon.in/api/v1/health
   It reports db=up or db=down and answers 503 when the database is unreachable. Treat any non-200, or db=down, as broken.
3. Write /usr/local/bin/swon-watchdog.sh so that it:
   - curls http://127.0.0.1:3000/api/v1/health
   - if that fails OR returns 503 OR contains db=down, runs: systemctl restart swon-backend   (once, not in a loop)
   - reads systemctl show swon-backend -p NRestarts --value
   - writes a line beginning ALERT to /var/log/swon-watchdog.log when NRestarts is above 50
   - writes a line beginning ALERT to the same log when disk usage on / is above 85 percent (df -P / | awk 'NR==2{print $5}')
   - exits 0 always
   Make it executable: chmod +x
4. Create /etc/systemd/system/swon-watchdog.service:
   [Unit]
   Description=SWON API watchdog
   [Service]
   Type=oneshot
   ExecStart=/usr/local/bin/swon-watchdog.sh
5. Create /etc/systemd/system/swon-watchdog.timer:
   [Unit]
   Description=Run the SWON API watchdog every minute
   [Timer]
   OnBootSec=1min
   OnUnitActiveSec=1min
   [Install]
   WantedBy=timers.target
6. systemctl daemon-reload && systemctl enable --now swon-watchdog.timer
7. TEST IT: run systemctl stop swon-backend, wait 90 seconds, then check whether the service is running again and whether the log contains an ALERT line.

Report these values, then stop:
- what the health endpoint returns
- the timer's next scheduled run (systemctl list-timers swon-watchdog.timer)
- whether the service came back by itself after the deliberate stop
- the last 3 lines of /var/log/swon-watchdog.log
- PASS or FAIL

Rules:
- Do not change the nginx configuration.
- Never stop or modify the database.
- The test in step 7 must end with the application running and healthy - if it does not, restart it manually and report.
```

---

## STAGE 7 — Run a full disaster-recovery drill

```
Goal: prove the database can be recovered from a total loss, and write the runbook from what actually happened.

Context: app root /var/www/swon, backend /var/www/swon/Backend, database swon_production on localhost MySQL 8.4. DB credentials are in /var/www/swon/Backend/.env on the DATABASE_URL line. Backups in /root/backups. Deploy script /root/deploy.sh. API health https://api.swon.in/api/v1/health

1. Run: curl -s -o /dev/null -w '%{http_code}' https://api.swon.in/api/v1/health   (if not 200, stop and report)
2. Take a fresh backup: cd /var/www/swon && bash /root/deploy.sh --backup-only   and note the file names it creates.
3. Drop the database and recreate it: mysql -e "drop database swon_production; create database swon_production"
   Then restore the newest /root/backups/db-*.sql into it.
4. Run: cd /var/www/swon/Backend && npx prisma migrate deploy
5. systemctl restart swon-backend and wait 5 seconds.
6. Compare the EXACT row count (select count(*) from <table>) of every table against the backup you took in step 2. Write both lists to /tmp/drill_prod.txt and /tmp/drill_backup.txt and compare them.
7. Start a second instance of the app on port 3999 and confirm it serves health: run it with PORT=3999 in the background, then curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3999/api/v1/health
8. Write the exact command sequence you used, in order, into /var/www/swon/Documentation/DR-RUNBOOK.md

Report these values, then stop:
- the backup file names from step 2
- the number of tables compared in step 6 and the number with different counts
- the HTTP code from the second instance on port 3999
- the HTTP code from https://api.swon.in/api/v1/health
- the path of the runbook you wrote
- PASS or FAIL

Rules:
- Never delete anything in /root/backups.
- Keep the API serving traffic throughout the drill.
- Never print the database password.
- If any step fails, restore from the backup, get the API back to 200, and report which step failed.
```
