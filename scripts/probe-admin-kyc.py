#!/usr/bin/env python3
"""Read-only probe of the live admin KYC endpoints. Prints HTTP codes and bodies
only — never the phone number, OTP or token."""
import json
import re
import subprocess
import urllib.request
import urllib.error

BASE = "https://api.swon.in/api/v1"


def call(method, path, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("content-type", "application/json")
    if token:
        req.add_header("authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.read(4000)
    except urllib.error.HTTPError as e:
        return e.code, e.read(4000)
    except Exception as e:  # noqa: BLE001
        return 0, str(e).encode()


env = open("/var/www/swon/Backend/.env", encoding="utf-8", errors="ignore").read()
m = re.search(r"^ADMIN_PHONES=(.+)$", env, re.M)
phones = [p.strip().strip('"').strip("'") for p in (m.group(1) if m else "").split(",") if p.strip()]
print("admin_phones_configured=%d" % len(phones))
if not phones:
    raise SystemExit(0)
phone = phones[0]

st, body = call("POST", "/auth/otp/request", {"phone": phone})
j = json.loads(body or b"{}")
ch = (j.get("data") or {}).get("challengeId")
code = (j.get("data") or {}).get("devCode")
print("otp_request_status=%s challenge=%s dev_code=%s" % (st, bool(ch), bool(code)))
if not ch or not code:
    print("otp_body=%s" % body[:240])
    raise SystemExit(0)

st, body = call("POST", "/auth/otp/verify", {"phone": phone, "challengeId": ch, "code": code, "deviceId": "ops-probe"})
j = json.loads(body or b"{}")
token = (j.get("data") or {}).get("accessToken")
print("login_status=%s token=%s" % (st, bool(token)))
if not token:
    print("login_body=%s" % body[:240])
    raise SystemExit(0)

st, body = call("GET", "/admin/kyc?limit=5", token=token)
j = json.loads(body or b"{}")
items = j.get("data") or []
print("queue_status=%s items=%d" % (st, len(items)))
if not items:
    raise SystemExit(0)
pub = items[0]["submission"]["publicId"]

st, body = call("GET", "/admin/kyc/" + pub, token=token)
print("detail_status=%s" % st)
print("detail_body=%s" % body[:300])
d = json.loads(body or b"{}")
docs = ((d.get("data") or {}).get("submission") or {}).get("documents") or []
print("doc_rows=%s" % [(x.get("docType"), x.get("sizeBytes")) for x in docs])

if docs:
    dt = docs[0]["docType"]
    st, body = call("GET", "/admin/kyc/%s/documents/%s" % (pub, dt), token=token)
    print("doc_status=%s doc_body=%s" % (st, body[:200]))

print("--- nginx admin vhost ---")
out = subprocess.run(
    ["bash", "-lc", "grep -rn 'server_name admin.swon.in' -A 30 /etc/nginx/sites-enabled/ | grep -E 'root |proxy_pass|try_files|auth_basic|location' | head -8"],
    capture_output=True, text=True,
)
print(out.stdout.strip() or out.stderr.strip())
print("--- served bundle ---")
out = subprocess.run(
    ["bash", "-lc", "curl -s https://admin.swon.in/ | grep -o 'assets/index-[A-Za-z0-9_]*\\.js' | head -2; ls /var/www/swon/Admin/dist/assets/*.js"],
    capture_output=True, text=True,
)
print(out.stdout.strip())
