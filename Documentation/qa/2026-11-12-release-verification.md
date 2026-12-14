# SWON mobile app — release verification (12 Nov 2026)

Scope: pre-publish verification of the Android release build (`com.swon.app`, versionName 1.0.0,
versionCode 1) plus the production API it talks to.

Method: real build outputs, the production API over HTTPS, a web export of the same source
rendered at 390×844 against the project's mock API, and the signed APK itself. Anything that
could only be judged on a physical phone is listed as UNVERIFIED, not as a pass.

## Verdict by factor

| # | Factor | Verdict | Evidence |
|---|--------|---------|----------|
| 1 | Type safety | PASS | `tsc --noEmit` → 0 errors |
| 2 | Lint | PASS | `expo lint` → no errors/warnings |
| 3 | Unit tests | PASS | jest 9 suites / 91 tests passed |
| 4 | Production bundle builds | PASS | `expo export` clean; Gradle `assembleRelease` BUILD SUCCESSFUL |
| 5 | APK signing | PASS | `apksigner verify --print-certs` → CN=SWON, O=SWON, L=Coimbatore, SHA-1 a3a8b124…b49f183a (upload key, not debug) |
| 6 | APK config | PASS with notes | minSdk 24, targetSdk 36, versionCode 1, arm64-v8a only |
| 7 | Build-time env | PASS | `https://api.swon.in/api/v1` + MSG91 widget id baked in, APP_ENV=production |
| 8 | API reachability | PASS | `/health` 200, `db: up`, 6 ms latency, uptime stable, 0 restarts |
| 9 | TLS | PASS | Let's Encrypt cert valid to 27 Jan 2027 |
| 10 | Auth surface | PASS | OTP request validation 422 (bad phone), MSG91 verify 401 with `code=701` |
| 11 | Route protection | PASS | 9 protected endpoints all 401 unauthenticated, never 5xx |
| 12 | Legal pages | PASS | privacy 200, /privacy /terms /delete-account 301 |
| 13 | CORS | PASS | preflight 204 with `Access-Control-Allow-Origin: https://admin.swon.in` |
| 14 | Routing (31 routes) | PASS 31/31 | every route mounts, renders content, no uncaught error |
| 15 | Dev screens in release | PASS | `/dev` refuses in release build; design-kit string absent from the APK bundle |
| 16 | Login (worker + employer) | PASS | phone → OTP → role-correct home |
| 17 | Explore chooser + filter sheet | PASS | chooser lists Daily wage / Contract / Part time; filter sheet opens with live count |
| 18 | My-jobs card menu | PASS | one primary + ⋯ menu (roster / earnings / cancel) |
| 19 | Candidates → FlashMatch | PASS | invite action navigates to `/employer/quickmatch/<job>` |
| 20 | Logout | PASS | returns to `/login`, session cleared |
| 21 | Screens rendered | PASS | 13 employer + 10 worker screens captured, none blank or in an error state |
| 22 | OTP on a real device | UNVERIFIED | sending a live SMS from here is not acceptable; needs one manual login |
| 23 | Google Map tiles on device | UNVERIFIED | web render shows the "can't load Google Maps" watermark → key restriction/billing must be checked on the phone |
| 24 | Camera / QR attendance, KYC photo upload | UNVERIFIED | require the device camera |
| 25 | Push notifications | NOT IMPLEMENTED | no FCM in the build; in-app inbox only |

## Route sweep (all 31)

Worker: `/` `/jobs` `/job/job_1` `/applications` `/attendance` `/offers` `/earnings` `/payouts`
`/inbox` `/complaints` `/prefs` `/rate` `/verify` `/worker` `/worker/profile`
Employer: `/employer` `/employer/jobs` `/employer/post` `/employer/payments` `/employer/profile`
`/employer/workers` `/employer/quickhire` `/employer/queue/<id>` `/employer/candidates/<id>`
`/employer/quickmatch/<id>` `/employer/attendance/<id>` `/employer/earnings/<id>` `/employer/pay/<id>`
Other: `/event-attendance/<id>`, `/dev` (gated), `/design-kit` (dev gallery, not in the release bundle)

Two blank screens appeared mid-sweep and were traced to the mock API, not the app: the
event-attendance fixture was missing the `job` object its contract requires, and a crash on that
screen unmounts the React root so every screen probed after it also read blank. Fixed the fixture,
re-probed clean.

## Must settle before publishing

1. **versionCode is 1.** Fine for the first Play upload, rejected for any second one — bump it for
   every submission after this.
2. **One real login on the phone.** The APK uses the MSG91 widget (keys are baked in, `code=701`
   shows the authkey/IP path is healthy) but the widget → `/auth/msg91/verify` hop can only be
   proven by an actual OTP.
3. **Map tiles on the phone.** The web render fails the Google Maps key check; if the key is
   Android-restricted this is a web-only symptom, if billing is off the map is broken on the device
   too. Open Explore once on the phone before you publish.
4. **Permissions for the Play data-safety form.** The manifest carries CAMERA, READ/WRITE_EXTERNAL_STORAGE,
   USE_BIOMETRIC/FINGERPRINT, RECEIVE_BOOT_COMPLETED, FOREGROUND_SERVICE, DUMP. Camera + photos must be
   declared; storage permissions are legacy and can be dropped if nothing reads the gallery.
5. **arm64-v8a only.** Correct for Play, but 32-bit-only phones cannot install this file.

## Known product gaps (not regressions)

- Admin finance/ledger endpoints answer 404 on production — the ledger/finance code is still
  uncommitted on the laptop. Admin console only; the mobile app does not call them.
- `/inbox` shows "3 unread" with an empty list against the mock (fixture limitation, not the app).
- Payments are live for collections (`paymentsLive: true`) while payouts are off
  (`payoutsLive: false`) — the worker payout screen correctly shows "no payouts yet".
- UI polish still queued: payments row truncation, workers no-show action, quick-hire empty state,
  flashmatch availability counts, post-job section headings.

## Artifacts

- APK: `Mobile App/builds/SWON-2026-11-12-hire-ui.apk` (60.8 MB, signed)
- Employer screens: `Documentation/ui-final-screenshots/Host/01…13-*.png`
- Worker screens: `Documentation/ui-final-screenshots/Worker/w01…w10-*.png`
- Route results: browser workspace `qa-routes.json` (31 entries)
