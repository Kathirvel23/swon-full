# SWON — Deployment Readiness

**Project:** SWON (WorkBridge)
**Status:** Living document — created 2026-10-11
**Last Updated:** 2026-10-11
**Update 2026-10-25:** the production API was restored at 17:37 IST (item 1 below is DONE — the outage was an incomplete copy of the code on the box, not the config guard) and the OTP verify route now reaches MSG91 successfully; item 3's `.env` checklist stays open because the server still runs `NODE_ENV=development` + `OTP_SIM=true`.
**Update 2026-10-23:** the code-side blockers in this file are closed — see `RELEASE-FIX-AUDIT-2026-10-23.md`. The remaining blockers are the production server (502), MSG91/DLT and the Play Console steps — see `VPS-SERVER-ACTIONS-AUDIT.md`. The rows below are kept as the 2026-10-11 snapshot.

**Headline (2026-10-11):** **PARTIALLY READY — SPECIFIC VERIFICATION STILL REQUIRED.** All code-side P0/P1 defects found in the 2026-10-11 audit are fixed and every local quality gate is green; remaining blockers are owner items (SMS vendor, store/signing config) and a device-verification pass. Cross-refs: `SWON-Production-API-502-Fix-Plan.md` (server runbook), `client-progress.md` §Upcoming, `remaining-issues.md`.

## 1. Mobile application

| Area | State | Evidence / gap |
|---|---|---|
| Production API URL | READY | Single base `https://api.swon.in/api/v1` via `EXPO_PUBLIC_API_URL` (`src/config/env.ts`); localhost only as unset-env fallback. Prod API confirmed 200 at audit start. |
| Auth flow | READY (static) | OTP request/verify + silent refresh + new global 401→login recovery + role guards. NOT VERIFIED on device (keyboard fix, guards). |
| Android permissions | READY | Location (coarse/fine) declared in `app.json`; nothing over-privileged. |
| Build/signing config | BLOCKED (owner) | No `eas.json`; no `versionCode`; no `ios.bundleIdentifier`; android package still `com.anonymous.workbridge` (legacy id — decide final id before store upload). No APK built (out of scope by instruction). |
| Map provider | POSTPONED | Google Maps integration is postponed by owner decision; `react-native-maps` is installed and the `jobs` map screen renders with key-less default tiles on Android dev builds; production map provider decision tracked in remaining-issues.md. **The demo key from the HTML mockup must never ship in the app.** |
| Env embedding | NEEDS ACTION | `.env` (uncommitted) carries dev values; `.env.example` documents all vars incl. `GOOGLE_MAPS_API_KEY`. Release env values must be injected at build time; never commit them. |
| Offline/error behavior | READY | Unified error envelope from backend; OfflineBanner; query retries; 401 recovery this session. |
| i18n | OWNER-GATED | en/ta string parity is maintained 1:1, but `ta.ts` runtime wiring is owner-gated on Tamil wording approval (audit.md 2026-10-07). English-only until then. |

## 2. Backend & infrastructure

| Area | State | Evidence / gap |
|---|---|---|
| Production API | READY | `https://api.swon.in/api/v1/health` → 200; Hostinger VPS (DNS 201.18.212.164), nginx + certbot + pm2 + systemd per the 502 fix-plan runbook. |
| Code gates | READY | tsc 0 · oxlint 0 · vitest 235/235 (2026-10-11). |
| Migrations | READY | Prisma, migrations 0001–0003 applied on dev MySQL 8.4.9 (port 3307); `prisma migrate deploy` is the prod path (MIGRATION_PLAN.md). |
| Auth & authz | READY (hardened) | JWT + rotation/family replay; OTP rate limits now cover request+verify+refresh; admin grant server-side via ADMIN_PHONES; KYC docs admin-only (files IDOR fixed, P0). Residual: no helmet headers, in-memory rate limits (single-instance only) — remaining-issues.md #1–2. |
| **SMS vendor (login in prod)** | **BLOCKED (owner)** | **With `OTP_SIM=false` in production and no real SMS vendor wired (owner decision #11), real phones cannot receive OTPs — production logins are impossible until MSG91/Exotel/Twilio is integrated + DLT registered.** Dev/test works via OTP_SIM. |
| Secrets/config | NEEDS ACTION | Required env names: NODE_ENV, PORT, CORS_ORIGINS, DATABASE_URL, JWT_ACCESS_SECRET, OTP_SIM, KYC_ID_SECRET, ADMIN_PHONES, ATTENDANCE_TOKEN_SECRET (+ TTL knobs). Values live only in server `.env` (never committed). |
| Uploads | HARDENED | `uploads/` untracked from git this session (109 KYC files), still on disk; server-side key allowlist added. Disk retention/backup policy not defined — remaining-issues.md #9. |
| Deploy automation | MISSING | No CI (`.github/workflows` referenced in README but does not exist), no Dockerfile/PM2 ecosystem in repo, `deploy: "nest deploy"` is non-standard. Manual pm2/systemd runbook is the current path. |

## 3. Database

MySQL 8.x via Prisma 7. Dev verified locally (migrations applied, seed data in `Database/`). Prod DB connectivity/backup cadence NOT VERIFIABLE from the repo — owner must confirm backups + `DATABASE_URL` hygiene on the server. No schema changes were made in this audit.

## 4. Admin application

| Area | State | Evidence / gap |
|---|---|---|
| Build | READY | tsc 0 + vite build 0 (268 kB / 83 kB gzip, 2026-10-11). |
| Sign-in | READY after fix | Real OTP-entry flow now works when `devCode` is absent (production); dev auto-verify kept. Still depends on the SMS vendor above for real deliveries. |
| Access control | READY | Server-side `@Roles('admin')` on every admin route; client checks additive only. |
| Token storage | ACCEPTED RISK | Access/refresh in localStorage (XSS exposure) — standard for this stack; httpOnly-cookie migration is a backend+frontend change deferred to remaining-issues.md #8. |
| Deployment target | UNKNOWN | No hosting decision recorded (architecture.md open question #24); typically served behind the same nginx with basic-auth. |

## 5. Release decision

**PARTIALLY READY — SPECIFIC VERIFICATION STILL REQUIRED.**

Supporting evidence: all local gates green across three projects (section suites); every audited P0/P1 fixed (audit.md 2026-10-11); production API healthy; no mock/fake success paths introduced.

Gating items before a client testing build: (1) owner SMS vendor + DLT (production login), (2) Android device verification pass (keyboard fix, guards, apply/decide flows), (3) final app id/versionCode/signing + EAS setup, (4) git-history purge decision for the KYC files that were committed before this session, (5) map-provider decision for the jobs screen.
