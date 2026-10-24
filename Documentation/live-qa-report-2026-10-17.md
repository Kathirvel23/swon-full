# SWON — Live QA Report (api.swon.in)

**Date:** 2026-10-17 · **Environment:** production API `https://api.swon.in/api/v1` + live DB `swon_production`
**Method:** end-to-end API exercises driven by a scripted harness using the demo accounts (real HTTP against live, real DB state changes). Demo data was **kept** as requested.

---

## 1. Demo data on live (kept)

**Workers (KYC VERIFIED, `ACTIVE`)** — log in with any code while `OTP_SIM` is on:

| Phone | Name | Phone | Name |
|---|---|---|---|
| +917700000101 | Karthik Raja | +917700000104 | Selvam Kumar |
| +917700000102 | Murugan Vel | +917700000105 | Anitha Devi |
| +917700000103 | Lakshmi Narayanan | +917700000106 | Prabhu Shankar |

**Employers (KYC VERIFIED)** — +917700000201 Sri Balaji Catering · +917700000202 Kongu Logistics · +917700000203 Amman Textiles · +917700000204 GreenLeaf Events

**Jobs (all `OPEN`, Coimbatore, verified employer badge):**

| Job | Area | Pay | Headcount |
|---|---|---|---|
| job_demo_001 Event Catering Service Staff | Singanallur | ₹800/day | 6 |
| job_demo_002 Warehouse Loader / Unloader | SIDCO Kurichi | ₹700/day | 10 |
| job_demo_003 Retail Sales Assistant (Weekend) | Gandhipuram | ₹650/day | 4 |
| job_demo_004 Kitchen Helper (Marriage Hall) | Peelamedu | ₹750/day | 5 |
| job_demo_005 Event Decoration Helper | Race Course | ₹120/hour | 8 |

Confirmed via the worker feed: **exactly 5 jobs**, each with `kycOk=true` and employer `kycBadge=true`.

---

## 2. What works (verified on live)

| Area | Verdict | Notes |
|---|---|---|
| Health / config / catalog / welfare catalog | ✅ | 55 categories, 9 welfare items |
| OTP login (worker, employer, admin) | ✅ | Returns role + `kycStatus=VERIFIED` |
| Bad OTP rejected | ✅ | `OTP_INVALID` |
| `GET /me` (worker + employer org) | ⚠️ | Works, but worker KYC badge is wrong — see Issue 1 |
| Job create (draft) → `jobs/mine` → publish | ✅ | Publish gate works: no-welfare job rejected `VALIDATION_FAILED`; draft delete works |
| Worker discovery feed + detail + search | ✅ | Job visible with area, pay, welfare, verified badge |
| Apply + duplicate guard | ✅ | `DUPLICATE_APPLICATION` on re-apply |
| Application queue (employer) | ✅ | Shows applicant with `kycBadge=true` |
| Decision: shortlist → hire → crew seat | ✅ | Queue→crew atomic; roster summary `seatsFilled=1`, job `FILLED` |
| Availability (`PUT /me/availability`) | ✅ | |
| **Quick hire loop** | ✅ | Candidates (18) → `POST /quick-match` (6 offers) → worker sees offer → ACCEPT → application `source=QUICK_MATCH` → employer hires → crew filled |
| Attendance: token → check-in → check-out | ✅ | Rotating 60 s signed token; check-in flips job `OPEN/HIRING/FILLED → IN_PROGRESS` |
| Attendance duplicate check-in guard | ✅ | Rejected after check-out |
| `attendance/today`, employer roster, approve | ✅ | Record → `APPROVED` |
| Job complete → earnings → approve → mark-paid | ✅ | Earning became payable, locked amount, `payment_transaction` recorded, worker sees `PAID` |
| Ratings (mutual) + pending + summary | ✅ | Both sides rated; double-blind summary aggregates |
| Notifications (list, unread-count, mark-read) | ✅ | Events landed (11 notifications) |
| Push token register + notification prefs | ✅ | |
| Complaints (file, list, reply) | ✅ | Case + reply events recorded |
| KYC read + "already verified" guard | ✅ | `GET /kyc` returns VERIFIED; new submit rejected `STATE_INVALID` |
| Admin console API | ✅ | stats, accounts, jobs, kyc, payments overview, complaints, audit, config — all 200 |
| **Double-booking guard** | ✅ | Worker already crewed on an overlapping window → `CREW_DOUBLE_JOB` (correct) |

---

## 3. Issues found

### Issue 1 — Worker's own KYC badge is always "not verified" (product bug, visible in app)
- **Symptom:** `GET /me` → `workerProfile.kycBadge = false` even for a VERIFIED worker (login and the job feed correctly report VERIFIED).
- **Effect in app:** the worker home + profile screens (`worker/index.tsx`, `worker/profile.tsx`, `applications.tsx`) read `me.workerProfile.kycBadge` and show **"KYC Pending"** / hide the verified wing badge.
- **Root cause:** `Backend/src/profiles/profiles.service.ts:67` hardcodes `kycBadge: false, // flipped by H3 decision flow` — it is never flipped. Other surfaces compute it from the latest `kyc_submission.status`.
- **Fix:** derive it from the latest KYC submission (as `jobs`/auth already do). One-line change + redeploy.

### Issue 2 — Completing a job leaves crew seats `ACTIVE` → worker blocked from later overlapping work (product bug)
- **Symptom:** after `POST /jobs/:id/complete`, the job is `COMPLETED` but its `crew_member` rows stay `ACTIVE`.
- **Effect:** the double-booking guard `assertNoConflict` (`applications.service.ts:123-142`) counts **any** `ACTIVE` seat regardless of the job's status → the worker is permanently rejected with `CREW_DOUBLE_JOB` for any other job whose dates overlap that (finished) job.
- **Root cause:** `jobs.service.ts:complete()` (≈line 610) updates only the job; nothing transitions crew seats to `COMPLETED` (the enum value exists but is never written). The guard should also exclude seats whose job is `COMPLETED/CANCELLED/CLOSED/EXPIRED`.
- **Fix:** on completion set the job's crew seats to `COMPLETED`, **and/or** filter `assertNoConflict` to active jobs only.

### Issue 3 — `GET /kyc` returns 500 on undecryptable `id_number_enc` (robustness)
- **Symptom:** `GET /kyc` → `500 INTERNAL` when `kyc_submission.id_number_enc` cannot be decrypted.
- **Cause here:** the demo seed wrote plaintext bytes; `kyc.service.dto()` calls `decryptIdNumber(...)` with no try/catch.
- **Status:** **demo rows repaired on live and local** (re-encrypted with the app's `encryptIdNumber`, PAN `XXXXX1234F`); `GET /kyc` now 200. Recommend a defensive catch so malformed data degrades gracefully.

### Issue 4 — Security flags on production (not changed)
- **`OTP_SIM=true` on the live API** — any phone number can log in (the API returns `devCode`). The demo relies on this; **must be turned off before real users.**
- **Admin console** `https://admin.swon.in` uses weak basic-auth (`Swon_Admin/123456`) and can expose KYC documents.
- `Mobile App/.env` (tracked) embeds the production API URL; `.env.local` holds a Google Maps key (untracked — confirm it is never committed).

---

## 4. APK build

- Release APK built locally with Gradle (`Mobile App/android`, `assembleRelease`).
- **Java 25 was the blocker** (CMake config of `react-native-worklets` fails under JDK 25); built successfully under **Temurin JDK 17**.
- APK embeds `EXPO_PUBLIC_API_URL=https://api.swon.in/api/v1` → the app talks to **live**.
- Signed with the **debug keystore** (sideloadable for testing, not store-signed). `applicationId com.anonymous.workbridge`, versionName 1.0.0.

**APK:** `Mobile App/android/app/build/outputs/apk/release/app-release.apk` — 114.5 MB (120,084,606 bytes), built 2026-10-17 02:28, SHA-256 `653A2BD3B312D6C25C2B127420DFC6FD4B4972E899681B0993216606D84339B4`. Bundle verified to contain `api.swon.in`.

---

## 5. Recommended next steps
1. Fix Issue 1 (worker verified badge) — visible in the demo.
2. Fix Issue 2 (crew seats on completion) — prevents re-engagement bugs.
3. Turn `OTP_SIM` off and rotate the admin console credentials before any real user.
4. Optional: add demo KYC document rows so the admin KYC viewer shows images.

_Artifacts: harness + repair scripts live in `%TEMP%\opencode` (`live-e2e.cjs`, `fix-kyc.mjs`, `cleanup-qa.mjs`). All QA test jobs/rows created during testing were removed; only the demo data remains (feed = 5 jobs)._

---

## 6. Fixes deployed & verified (2026-10-17)

Issues 1–3 were fixed in `Backend/src` and deployed to the live VPS (`swon-backend.service` → `node dist/main.js`). Pre-fix sources + `dist/` are backed up on the server at `/root/swon-backup-20261017`.

| # | Fix | Files |
|---|-----|-------|
| 1 | `/me` worker `kycBadge` reflects the latest KYC decision (`VERIFIED`) instead of a hardcoded `false` | `profiles.service.ts` |
| 2 | `complete()` closes the job's `ACTIVE` crew seats (`→ COMPLETED`); the double-booking guard counts only seats on non-terminal jobs | `jobs.service.ts`, `applications.service.ts` |
| 3 | `GET /kyc` no longer 500s on an undecryptable `id_number_enc` (returns a masked placeholder) | `kyc.service.ts` |

Verification
- **Local:** 251/251 unit tests pass; `nest build` clean; scripted E2E proved both directions of #2 (guard blocks while active with `CREW_DOUBLE_JOB`; apply succeeds after completion; seat reads `COMPLETED`).
- **Live:** 11/11 scripted checks pass against `api.swon.in` (kycBadge `true`; `/kyc` `200`; guard blocks while active; seat `COMPLETED` after completion; apply succeeds afterwards), then every QA fixture was removed in a transaction and the demo worker's counters restored. Feed unchanged at **5 demo jobs**, 0 QA rows left.
- The APK needs no rebuild: the fixes are server-side, so the existing build already benefits (see §4).

Still advisable before real users: disable `OTP_SIM` and rotate the admin console credentials.
