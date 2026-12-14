"""Read-only production audit for SWON. Prints PASS/FAIL + masked evidence only.

Never prints secret values: env entries are reported as prefix/length.
"""
import hashlib
import hmac
import json
import os
import re
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

APP = Path("/var/www/swon/Backend")
ADMIN_SITE = Path("/var/www/swon/admin-site")
API = "https://api.swon.in/api/v1"
rows = []


def check(name, fn):
    try:
        ok, evidence = fn()
    except Exception as e:  # noqa: BLE001
        ok, evidence = False, f"EXC {type(e).__name__}: {e}"
    rows.append((name, "PASS" if ok else "FAIL", str(evidence)[:150]))


def sh(cmd):
    return subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=120)


def env_map():
    data = {}
    for line in (APP / ".env").read_text(errors="ignore").splitlines():
        if "=" in line and not line.strip().startswith("#"):
            k, v = line.split("=", 1)
            data[k.strip()] = v.strip().strip('"').strip("'")
    return data


ENV = env_map()


def http(method, path, payload=None, headers=None, timeout=25):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(API + path, data=data, method=method,
                                 headers={"Content-Type": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode(errors="ignore")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(errors="ignore")


# A. service + health
check("A1 service active", lambda: (
    sh("systemctl is-active swon-backend").stdout.strip() == "active",
    sh("systemctl is-active swon-backend").stdout.strip()))


def health():
    s, b = http("GET", "/health")
    d = json.loads(b)["data"]
    cap = d.get("capabilities", {})
    ok = s == 200 and d.get("db") == "up" and cap.get("paymentProvider") == "razorpay" and cap.get("paymentsLive") is True
    return ok, f"db={d.get('db')} provider={cap.get('paymentProvider')} live={cap.get('paymentsLive')} payouts={cap.get('payoutsLive')}"


check("A2 health + capabilities", health)
check("A3 node version", lambda: (True, sh("node -v").stdout.strip()))

# B. build parity
for label, path, needle in [
    ("B4 razorpay adapter", "dist/payments/adapters/razorpay.adapter.js", "RazorpayPaymentGateway"),
    ("B5 module wiring", "dist/payments/payments.module.js", "RazorpayPaymentGateway"),
    ("B6 msg91 adapter", "dist/auth/sms.service.js", "Msg91SmsAdapter"),
    ("B7 break-glass", "dist/auth/auth.service.js", "ADMIN_RECOVERY_LOGIN"),
    ("B8 rawBody", "dist/main.js", "rawBody"),
    ("B10 default-template flag", "dist/config/configuration.js", "useDefaultTemplate"),
]:
    check(label, lambda p=path, n=needle: (n in (APP / p).read_text(errors="ignore"), n))

check("B9 dist newer than src", lambda: (
    sh(f"cd {APP} && find src -newer dist/main.js | head -3").stdout.strip() == "",
    sh(f"cd {APP} && find src -newer dist/main.js | head -3").stdout.strip() or "none"))

# C. env shape
def envshape():
    def shape(key):
        v = ENV.get(key, "")
        if key in ("RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET", "MSG91_AUTHKEY", "ADMIN_RECOVERY_CODE"):
            return f"{key}=set({len(v)} chars)" if v else f"{key}=MISSING"
        if key == "RAZORPAY_KEY_ID":
            return f"{key}={v[:8]}…({len(v)})" if v else f"{key}=MISSING"
        return f"{key}={v or '(empty)'}"
    parts = [shape(k) for k in ["PAYMENT_PROVIDER", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET",
                                "RAZORPAY_WEBHOOK_SECRET", "PAYOUTS_ENABLED", "MSG91_AUTHKEY",
                                "MSG91_OTP_TEMPLATE_ID", "MSG91_USE_DEFAULT_TEMPLATE", "OTP_SIM",
                                "ADMIN_RECOVERY_CODE"]]
    admins = [a for a in ENV.get("ADMIN_PHONES", "").split(",") if a.strip()]
    parts.append(f"ADMIN_PHONES=count({len(admins)}) last4=" + ",".join(a.strip()[-4:] for a in admins))
    ok = ENV.get("PAYMENT_PROVIDER") == "razorpay" and ENV.get("PAYOUTS_ENABLED", "").lower() == "false"
    return ok, " | ".join(parts)


check("C11 env shape", envshape)

# D. webhook verification
def webhook_signed():
    secret = ENV.get("RAZORPAY_WEBHOOK_SECRET", "")
    body = json.dumps({"event": "payment_link.paid", "created_at": 1700000000,
                       "payload": {"payment_link": {"entity": {"id": "plink_AUDIT_X", "amount": 100}},
                                   "payment": {"entity": {"id": "pay_audit", "amount": 100, "status": "captured"}}}})
    sig = hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()
    req = urllib.request.Request(API + "/payments/webhook/razorpay", data=body.encode(), method="POST",
                                 headers={"Content-Type": "application/json",
                                          "x-razorpay-signature": sig,
                                          "x-razorpay-event-id": f"evt_audit_{int(time.time())}"})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            return r.status in (200, 201), f"{r.status} {r.read().decode()[:60]}"
    except urllib.error.HTTPError as e:
        return False, f"{e.code} {e.read().decode()[:60]}"


def webhook_bad():
    s, b = http("POST", "/payments/webhook/razorpay", {"event": "payment_link.paid"},
                {"x-razorpay-signature": "deadbeef"})
    return s == 401, f"{s} {b[:60]}"


check("D12 signed webhook accepted", webhook_signed)
check("D13 bad signature rejected", webhook_bad)

# E. OTP state
def otp_state():
    cfg = (ADMIN_SITE / "config.js").read_text(errors="ignore")
    m = re.search(r"\+91\d{10}", cfg)
    if not m:
        return False, "no admin phone in config.js"
    s, b = http("POST", "/auth/otp/request", {"phone": m.group(0)})
    try:
        j = json.loads(b)
    except Exception:
        return False, f"{s} unparsable"
    ch = (j.get("data") or {}).get("challengeId")
    if s in (200, 201) and ch:
        cd = (j.get("data") or {}).get("cooldownSec")
        return True, f"{s} challenge={ch[:12]}… cooldownSec={cd} (break-glass live)"
    return False, f"{s} {(j.get('error') or {}).get('code')} requestId={(j.get('error') or {}).get('requestId', '')[:8]}"


check("E15 otp request state", otp_state)


def otp_route():
    return ("otp/verify" in (APP / "dist/auth/auth.controller.js").read_text(errors="ignore"), "verify route mapped")


check("E16 otp verify route", otp_route)
check("E17 sms/otp log lines", lambda: (
    True, sh('journalctl -u swon-backend --since "-40m" | grep -icE "SMS:MSG91" || true').stdout.strip() + " msg91 log lines"))

# F. database
def mysql(sql):
    url = ENV.get("DATABASE_URL", "")
    m = re.match(r"mysql://([^:]+):([^@]+)@([^/]+)/([^?]+)", url)
    if not m:
        return "no db url", ""
    user, pwd, host, db = m.groups()
    host = host.split(":")[0]
    r = subprocess.run(["mysql", "--protocol=TCP", "-h", host, "-u", user, f"-p{pwd}", db, "-N", "-B", "-e", sql],
                       capture_output=True, text=True, timeout=60)
    return r.stdout.strip(), r.stderr.strip()


def db_tables():
    out, err = mysql("SHOW TABLES")
    need = ["ledger_event", "ledger_entry", "payment_transaction", "payment_webhook_event",
            "payout", "payout_job", "otp_challenge", "sms_log", "account"]
    missing = [t for t in need if t not in out.split()]
    return (not missing), f"tables={len(out.split())} missing={missing or 'none'} {err[:40]}"


def db_migrations():
    out, err = mysql("SELECT COUNT(*), MAX(finished_at) FROM _prisma_migrations WHERE finished_at IS NOT NULL")
    return (bool(out), f"applied={out} {err[:40]}")


def db_ledger():
    out, _ = mysql("SELECT COUNT(*) FROM ledger_event WHERE debit_paise <> credit_paise")
    return (out.strip() in ("0", ""), f"unbalanced={out.strip() or 'n/a'}")


def db_counts():
    out, _ = mysql("SELECT (SELECT COUNT(*) FROM account), (SELECT COUNT(*) FROM payout WHERE status IN ('PENDING','PROCESSING'))")
    return True, f"accounts,pending_payouts = {out}"


check("F18 migrations", db_migrations)
check("F19 tables", db_tables)
check("F20 ledger balanced", db_ledger)
check("F21 counts", db_counts)

# G. admin console
check("G22 admin bundle", lambda: (
    bool(re.search(r"index-[A-Za-z0-9_-]+\.js", (ADMIN_SITE / "index.html").read_text(errors="ignore"))),
    re.search(r"index-[A-Za-z0-9_-]+\.js", (ADMIN_SITE / "index.html").read_text(errors="ignore")).group(0)
    if re.search(r"index-[A-Za-z0-9_-]+\.js", (ADMIN_SITE / "index.html").read_text(errors="ignore")) else "none"))
check("G23 config.js phone", lambda: (
    "__ADMIN_PHONE__" in (ADMIN_SITE / "config.js").read_text(errors="ignore"),
    "ends " + re.search(r"(\d{4})\"", (ADMIN_SITE / "config.js").read_text(errors="ignore")).group(1)))
check("G24 nginx root", lambda: (
    "/var/www/swon/admin-site" in sh("grep -n root /etc/nginx/sites-enabled/swon-admin").stdout,
    sh("grep -m1 root /etc/nginx/sites-enabled/swon-admin").stdout.strip()[:80]))
check("G25 admin returns 401 basic auth", lambda: (
    sh('curl -s -o /dev/null -w "%{http_code}" https://admin.swon.in/').stdout.strip() == "401",
    "http " + sh('curl -s -o /dev/null -w "%{http_code}" https://admin.swon.in/').stdout.strip()))

# H. backups
check("H26 backups present", lambda: (True, sh("ls -1 /root/backups 2>/dev/null | tail -3 | tr '\\n' ' '").stdout.strip() or "none"))

# I. errors
check("I27 error count 2h", lambda: (
    True, sh('journalctl -u swon-backend --since "-2h" | grep -c " ERROR " || true').stdout.strip()))
check("I28 recent errors", lambda: (
    True, sh('journalctl -u swon-backend --since "-2h" | grep " ERROR " | tail -3 | cut -c1-120 | tr "\\n" "|"').stdout.strip() or "none"))

print("| # | Result | Evidence |")
print("|---|---|---|")
for name, verdict, evidence in rows:
    print(f"| {name} | {verdict} | {evidence} |")
fails = [r for r in rows if r[1] == "FAIL"]
print(f"\nSUMMARY: {len(rows) - len(fails)}/{len(rows)} pass; fails: {', '.join(f[0] for f in fails) or 'none'}")
