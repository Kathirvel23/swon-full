# Master guidance prompt — 7-stage database + VPS hardening

**Paste the block below into the VPS AI agent to start.** It is the only thing the agent needs for
the whole run: it reads each stage's full prompt from the server itself.

---

## THE MASTER PROMPT (paste this)

```
You are hardening the SWON production server: api.swon.in on Hostinger VPS 201.18.212.164.

FIRST: run "curl -s -o /dev/null -w '%{http_code}' https://api.swon.in/api/v1/health". If it is not 200, stop and report that before doing anything.

THE 7 STAGES, in this order:
1. Prove a database backup restores correctly
2. Make the database fully reproducible from versioned files
3. Apply a versioned MySQL config file
4. Split the database into three least-privilege users
5. Harden the host
6. Add an automatic watchdog and alarms
7. Run a full disaster-recovery drill and write the runbook

I WILL PASTE THE FULL PROMPT FOR EACH STAGE. Do not start a stage until I paste it.

RULES:
- Do ONE stage, then stop and report. Wait for my go-ahead before the next stage.
- Never delete anything under /root/backups.
- Never drop, truncate or reset the database swon_production. Use a swon_*_test database for testing.
- Never print a password or a secret value. Report key names, lengths and HTTP codes only.
- If a step does not return the expected value, STOP and report it. Do not try a different fix.
- Keep the API serving throughout. If a change breaks it, undo that change, restart the service, and report.

REPORT BACK exactly these, then stop:
- what you did, in 3 lines maximum
- the verification values the stage asked for
- PASS or FAIL for the stage
- anything left undone
```

---

## How the run works

| Moment | What happens |
|---|---|
| You paste the master prompt | The agent confirms health is 200 and waits |
| You paste the Stage 1 block | It does **Stage 1 only**, then stops |
| The agent reports | You check PASS/FAIL and the verification values, then paste the Stage 2 block |
| … | One stage per paste, all seven |
| Stage 7 finishes | The DR runbook exists and a full wipe-and-restore has been proven end to end |

**Every stage block is self-contained** — it repeats the paths, the database name, the credentials
location and the health check, so the agent never has to remember or look anything up.

**Same files in the repo:** `Documentation/DR-STAGE-PROMPTS.md` (all seven blocks) and
`Documentation/DR-MASTER-PROMPT.md` (this file). The copy on the server is a convenience, not a
dependency.

---

## What each stage proves (for your reference — the agent does not need this)

| # | Stage | The one thing that proves it worked |
|---|---|---|
| 1 | Restore proven | Every table's exact row count matches between the backup and production — 0 mismatches |
| 2 | Database reproducible | A from-zero build diffs 0 lines against production, and `platform_config` row counts match |
| 3 | Engine tuned | The new `my.cnf` values are live and the API still answers 200 |
| 4 | Least privilege | `swon_app` **fails** to `DROP TABLE`, and the API still passes a login round-trip |
| 5 | Host hardened | journald under its cap, fail2ban active, service runs as `swon` not root, API 200 |
| 6 | Observed | Kill the API on purpose → it is back within 2 minutes, with an ALERT line in the log |
| 7 | Rehearsed | Database dropped, restored, second instance serving on :3999, runbook written |

---

## If a stage fails

- The agent stops and reports the failing step — that is the intended behaviour, not a failure of the run.
- Send me the stage number and the report. I have root SSH and will fix it directly.
- Every stage takes a backup first, so a failed stage is reversible.

## Alternative: I run the stages

Say "run stage N" and I execute it over root SSH, verify the same values, and fix a failing step on the
spot instead of handing it back. The stage prompts stay valid either way — they are the specification,
not just a script for one particular agent.
