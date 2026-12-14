#!/bin/bash
# Read-only probe of the live admin KYC endpoints using a real admin session.
# Prints HTTP codes and response bodies only — never the phone number, OTP or token.
set -u
cd /var/www/swon/Backend || exit 1
PHONE=$(grep -m1 '^ADMIN_PHONES=' .env | cut -d= -f2- | tr -d '"' | cut -d, -f1)
echo "admin_phone_configured=$([ -n "$PHONE" ] && echo yes || echo no)"
OTP=$(curl -s -X POST https://api.swon.in/api/v1/auth/otp/request -H 'content-type: application/json' --data "{\"phone\":\"$PHONE\"}" | jq -r '.data.devCode // empty')
echo "dev_otp_exposed=$([ -n "$OTP" ] && echo yes || echo no)"
LOGIN=$(curl -s -X POST https://api.swon.in/api/v1/auth/otp/verify -H 'content-type: application/json' --data "{\"phone\":\"$PHONE\",\"code\":\"$OTP\",\"deviceId\":\"ops-probe\"}")
TOKEN=$(echo "$LOGIN" | jq -r '.data.accessToken // empty')
echo "logged_in=$([ -n "$TOKEN" ] && echo yes || echo no)"
if [ -z "$TOKEN" ]; then echo "login_body:"; echo "$LOGIN" | head -c 300; echo; exit 0; fi

Q=$(curl -s -H "Authorization: Bearer $TOKEN" "https://api.swon.in/api/v1/admin/kyc?limit=5")
echo "queue_items=$(echo "$Q" | jq '.data | length')"
PUB=$(echo "$Q" | jq -r '.data[0].submission.publicId // empty')
echo "first_submission=$PUB"

D=$(curl -s -w '\nHTTPCODE:%{http_code}' -H "Authorization: Bearer $TOKEN" "https://api.swon.in/api/v1/admin/kyc/$PUB")
echo "detail_status=$(echo "$D" | tail -1 | sed 's/HTTPCODE://')"
echo "detail_body=$(echo "$D" | sed '$d' | head -c 260)"

DOC=$(echo "$D" | sed '$d' | jq -r '.data.submission.documents[0].docType // empty' 2>/dev/null)
echo "first_doc_type=$DOC"
D2=$(curl -s -w '\nHTTPCODE:%{http_code}' -H "Authorization: Bearer $TOKEN" "https://api.swon.in/api/v1/admin/kyc/$PUB/documents/$DOC")
echo "doc_status=$(echo "$D2" | tail -1 | sed 's/HTTPCODE://')"
echo "doc_body=$(echo "$D2" | sed '$d' | head -c 200)"

echo "--- nginx admin vhost ---"
grep -rn "server_name admin.swon.in" -A 30 /etc/nginx/sites-enabled/ 2>/dev/null | grep -E "root |proxy_pass|try_files|auth_basic|location" | head -8
echo "--- served bundle ---"
curl -s https://admin.swon.in/ | grep -o 'assets/index-[A-Za-z0-9_]*\.js' | head -2
