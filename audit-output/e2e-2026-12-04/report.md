SWON — END-TO-END VERIFICATION REPORT
Date: 2026-12-04 (run 23:45–00:35 IST)   Evidence: audit-output/e2e-2026-12-04/evidence.jsonl (79 checks)

WHAT WAS RUN
Two brand-new accounts (worker "Arun Kumar R", employer "Sri Balaji Events (TEST)") carried the
whole journey on the build that is live today: API dist built 2026-12-01 17:57 UTC (git 6546b91).
To avoid touching real users, money or phones, the same build was started as a second instance on
the same server (127.0.0.1:3100) against a throwaway database (swon_e2e), with simulated OTP and the
mock payment adapter. Production database, production API and production SMS were not touched.

Result: 78 of 79 checks passed. The single red is a wrong endpoint guess in my test script
(the employer app has no order-history list; it reads per-job earnings), not a product fault.

MODULES WORKING WELL (all verified by real requests, not by reading code)
  Sign-in        OTP challenge + verify, refresh token, role granted server-side, logout
  Onboarding     worker profile (name, DOB, city, area, skills, work type), employer org profile
  KYC            create submission, 3 documents uploaded, submit, admin queue, admin approve,
                 verified badge on the worker profile
  Employer check Udyam/MSME submitted, admin approved, "canHire" only after KYC + MSME = VERIFIED
  Jobs           draft -> publish blocked until KYC -> OPEN -> HIRING -> FILLED -> COMPLETED,
                 welfare declaration enforced, job detail hides address + exact GPS before hire
                 and reveals it after hire
  Applications   apply, duplicate blocked (409), employer queue, hire, seat count 1/1
  Attendance     rotating token (QR), tampered token rejected, approve-before-checkout rejected,
                 check-in with token + GPS, check-out, proof-of-work photo, employer approval,
                 roster shows APPROVED
  Money          earnings created on completion (gross 70,000 paise, commission 5% = 3,500,
                 net 66,500), employer approval, payment preview, collection order, mock capture,
                 mark-paid -> earning PAID, admin collections overview + payout ledger (66,500 queued)
  Ratings        both sides rate, second rating blocked, average recalculated (5.0)
  Notifications  8 inbox messages for the worker, unread counter
  Complaints     worker files a case linked to the job, admin queue shows it, employer replies
  Admin          stats, accounts list/detail, jobs list, audit log (22 entries), payments overview,
                 payout ledger, config read, employer-verification queue, ledger-integrity endpoint
  Account        role-change request accepted, refresh token rotates

NEEDS CORRECTION
  1. CRITICAL — the admin console cannot sign in on production right now.
     Live proof: POST https://api.swon.in/api/v1/auth/otp/request ->
     503 "SMS login is not configured on this server (MSG91_OTP_TEMPLATE_ID or
     MSG91_USE_DEFAULT_TEMPLATE)".
     Admin console has no widget fallback, so admin.swon.in -> sign-in always fails.
     Server .env: MSG91_OTP_TEMPLATE_ID empty, MSG91_USE_DEFAULT_TEMPLATE=false (authkey is set).
     Fix: set MSG91_USE_DEFAULT_TEMPLATE=true (or the approved DLT template id) and restart
     swon-backend. Until then nobody, including you, can open the admin console.
  2. Same cause affects the app's fallback SMS path and any script that uses server OTP.
     The shipped APK signs in through the MSG91 widget (widget id is in .env.local), so
     worker/employer login most likely still works — needs one phone to confirm.
  3. Minor — the account role is baked into the access token. Right after onboarding the server
     answers ROLE_REQUIRED until the client refreshes its token. The app handles this (auto-refresh
     on that exact error); returning fresh tokens from onboarding would remove the trap for other
     clients.
  4. Minor — employer "Payments" has no order-history list (per-job earnings only); admin does
     have the orders view. Confirm that is intended.

SHOWS ERRORS
  - The 503 above (production only).
  - No journey step failed: no 500s, no broken state transitions, no wrong money math.

NOT VERIFIED (be aware before calling the system "done")
  - Real SMS delivery and the MSG91 widget hand-off for the two new users (needs a phone; also the
    admin console login must be fixed first).
  - Razorpay live capture and automatic payouts. PAYOUTS_ENABLED=false on production, so payouts are
    manual today; the mock adapter path was verified end to end.
  - Admin console screens in a browser: nginx basic-auth password is not available to me, so every
    admin action was exercised through the same endpoints the console calls. Screens themselves
    were not clicked.
  - Mobile app screens on the handset: the journey was driven at API level (the app's own calls);
    the UI code paths were checked statically (login -> otp -> verify, auto-refresh on
    ROLE_REQUIRED). No device taps.
  - Not exercised in this run: manager/staff event attendance, quick-match offers, referrals,
    welfare redemption, reconciliation/ops alerts, account deletion, sanctions.

HOUSEKEEPING
  The sandbox instance is still running on the server as a localhost-only process (port 3100) with
  database swon_e2e, so the journey can be re-run on request. Remove with:
    kill $(ss -ltnp | grep :3100 | sed -n 's/.*pid=\([0-9]*\).*/\1/p'); mysql -e "DROP DATABASE swon_e2e"
  Production data, files and configuration were not modified.
