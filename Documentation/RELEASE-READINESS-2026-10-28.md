# SWON — Release readiness & AAB preparation (2026-10-28)

**What this file is:** the overnight release audit ahead of Google Play internal testing — what the repository actually contains, what blocks a real release, what was verified by running commands, and what only a human with console/device access can finish. It follows the conventions of `RELEASE-FIX-AUDIT-2026-10-23.md`.

**Honesty limits (read first):** no Android device or emulator is attached to this machine, so **nothing here was verified on hardware**. No Play Console, MSG91, Google Cloud or GitHub credentials were used. Every mobile claim below is static (types, lint, tests, bundle inspection, signed artifacts). Server facts were read over SSH as flags and counts — no secret value is reproduced in this file.

---

## 1. Current state (verified, not assumed)

| Item | Value |
|---|---|
| Branch / HEAD | `main` · `d9f178e` (Release: signed AAB + APK built and verified) |
| Splash fix commit | **`d28301c` present** in history (hold the OS splash until the first painted frame; font errors no longer trap the app). Its mechanism survives the video rewrite in §3. |
| Working tree | **18 modified + 2 untracked files, uncommitted** (this week's dashboard, Explore filters, wording, job-detail and launch-video work). Deliberately not committed — see §6. |
| Expo SDK | `~57.0.27` (doctor expects `~57.0.31`) |
| React Native / React | `0.86.3` / `19.2.3` |
| Package manager / build | npm (`package-lock.json`, no `packageManager` field) · local Gradle release (bare native project) |
| EAS | `eas.json` exists with `production` → `app-bundle`; **eas-cli is not installed and no Expo session exists**, so the local Gradle path was used |
| Native project | `Mobile App/android/` is **generated and gitignored** (0 tracked files) → `app.json` + `app.config.js` are the real source of truth for native config |
| Package / version | `com.swon.app` · versionName `1.0.0` · **versionCode 1** · minSdk 24 · targetSdk 36 |
| Production API | `EXPO_PUBLIC_API_URL=https://api.swon.in/api/v1`, `EXPO_PUBLIC_APP_ENV=production` (untracked `.env.local`; `src/config/env.ts` fails the build closed if either is wrong) |
| Signing | upload key outside the repo (`C:/Users/kathi/swon-signing/`), wired through `signing.properties`; `build.gradle` throws rather than fall back to the debug key |
| Artifact before this pass | APK 28-Oct 01:46 (75.1 MB) · AAB **27-Oct 19:58 (53.6 MB) — stale**, predating today's UI/wording/splash work |

---

## 2. Findings

### P0 — release blocker

**P0-1 · The production API hands out login codes to anyone (auth bypass).** *Verified.*
`/var/www/swon/Backend/.env` on api.swon.in has `NODE_ENV=development` and `OTP_SIM=true`. In that mode `auth.controller.ts:43-46` keeps `devCode` in the OTP response and `otp.service.ts:81` puts the 6-digit code there; `sms.service.ts` (`DevSmsAdapter`) logs "simulated — no vendor called" and writes `sms_log.status='SENT'` with `providerRef='sim'` **without contacting any vendor**. Consequence: anyone who can reach the public API can request a code for any phone number, read it from the JSON, verify it and receive a session for that account.
*Not fixed here:* it is server configuration that changes authentication behaviour, and flipping it while SMS delivery is unproven would lock out every real user including the owner. **Requires your approval** — see §6.

### P1 — needs a decision

| # | Finding | Evidence | Why it needs you |
|---|---|---|---|
| P1-1 | **Real SMS delivery is unproven** | all 94 `sms_log` rows are `providerRef='sim'`; the sim adapter never calls MSG91 | flip `OTP_SIM=false` only after one real OTP lands on a real phone. Note the app's production login uses the MSG91 **widget** path (`isMsg91Configured`), not this endpoint — so the app may already work while the backend path stays unproven |
| P1-2 | **A Google Maps key sits in a committed document** | `Documentation/MyOpportunities-Map-Mockup.html` (1 occurrence, 39 chars) | rotation/history cleanup is your call; key restriction determines the real blast radius. Repo may be public |
| P1-3 | **The Maps key only exists in the local native tree** | `android/app/src/main/AndroidManifest.xml` (untracked) injects it; `app.config.js` reads `GOOGLE_MAPS_API_KEY` | any `expo prebuild` regenerates `android/` — export `GOOGLE_MAPS_API_KEY` or the map renders watermarked |
| P1-4 | **versionCode is 1** | `android/app/build.gradle:110` | valid for the *first* Play upload only; every later upload needs +1 (rule already documented in the file) |
| P1-5 | **The AAB on disk predated this week's work** | AAB timestamp 27-Oct 19:58 vs APK 28-Oct | **fixed in this pass** — regenerated (§5) |
| P1-6 | **The release build includes 20 uncommitted files** | `git status` | Play uploads should map to a commit; committing is your authorisation |

### P2 — non-blocking

| # | Finding | Note |
|---|---|---|
| P2-1 | 8 packages at older patch versions | `npx expo-doctor`: `expo`, `expo-router`, `expo-location`, `expo-linking`, `expo-constants`, `expo-splash-screen`, `@expo/ui`, `jest-expo`. Patch-level only; `npx expo install --check` when convenient |
| P2-2 | R8/minify + resource shrinking off | deliberate and documented in `RELEASE-FIX-AUDIT-2026-10-23.md` §3 (no device to smoke-test the result). APK 75 MB / AAB 57.6 MB |
| P2-3 | Long feeds are `map()` inside `ScrollView`, not `FlatList` | documented as the first post-release task; not smuggled into a release |
| P2-4 | `allowBackup=true` with KYC-bearing screens | backup rules exist for SecureStore (`secure_store_backup_rules`); no device to test restore behaviour |
| P2-5 | No device/emulator attached | every mobile claim in this file is static |

**Checked and clean:** `console.*` in `src` = 0; no mock/fixture imports in production paths; `/dev` and `/design-kit` are `__DEV__`-gated; `INTERNET` present, `usesCleartextTraffic="false"`, `RECORD_AUDIO`/`SYSTEM_ALERT_WINDOW` removed, storage capped at SDK 32; `.env` / `.env.local` / keystores gitignored; bundle carries `api.swon.in/api/v1` and **no** `localhost` / `192.168.*` / `10.0.2.2`.

---

## 3. Changes made in this pass

**Product code: none.** No source file, dependency, schema or API contract was touched. The only P0 is server configuration requiring approval (§6).

One clarification for the record: `src/components/SplashScreen.tsx` is no longer the animated lockup — it was replaced earlier this week (uncommitted) by the supplied `assets/intro.mp4`, played once through `expo-video` with a cream native splash. That work **preserves `d28301c`'s intent** (OS splash held until the first painted frame; font errors cannot trap the app), but it is not the commit's original animation code.

Artifact regenerated: `app-release.aab` (§5).

---

## 4. Verification (commands actually run, real results)

| Check | Command | Result |
|---|---|---|
| Mobile types | `npx tsc --noEmit` | **0 errors** |
| Mobile lint | `npx eslint src` | **0 problems** |
| Mobile tests | `npx jest --silent` | **41 passed / 5 suites** |
| Expo config | `npx expo config --type public` | valid · `com.swon.app` · `1.0.0` · plugins resolve (`expo-splash-screen` → `{backgroundColor:'#EBE3D4'}`) |
| Dependency health | `npx expo-doctor` | 1 check failed — patch-level lag only (§P2-1) |
| i18n parity | esbuild-transpiled dictionaries walked in Node | **715 leaf keys × 3 locales · 0 missing · 0 extra · 0 kind mismatches** |
| Release bundle | `./gradlew :app:bundleRelease` with `.env.local` sourced | **BUILD SUCCESSFUL in 1m 38s**, 655 tasks |
| Bundle signature | `jarsigner -verify` (JDK 21) | `jar verified.` · signer `CN=SWON, OU=Mobile, O=SWON, L=Coimbatore, ST=Tamil Nadu, C=IN` |
| Bundle contents | `unzip -l` | `base/assets/index.android.bundle` 5.6 MB · 5 dex · `base/res/raw/assets_intro.mp4` 1,470,311 B (byte-identical to the source film) |
| Bundle API target | grep of the shipped JS | `api.swon.in/api/v1` ×1 · `localhost:3000` ×0 |
| App identity | `aapt2 dump xmltree` (APK) | `minSdkVersion=24` · `targetSdkVersion=36` · `com.swon.app` |

---

## 5. Signed Android App Bundle

```
Mobile App/android/app/build/outputs/bundle/release/app-release.aab
57,569,302 bytes (57.6 MB) · built 28-Oct 02:26
versionCode 1 · versionName 1.0.0 · package com.swon.app
signed with the SWON upload key (jarsigner: "jar verified.")
```

---

## 6. What needs a human (in order)

1. **Close P0-1 before any real tester uses a real account.** On api.swon.in → `/var/www/swon/Backend/.env`: set `NODE_ENV=production` and `OTP_SIM=false`, restart `swon-backend`, then request one OTP on a real phone and confirm it arrives and that the response no longer contains `devCode`. **Do not do this until SMS delivery is confirmed** (P1-1) or nobody can log in. The admin console already supports the no-`devCode` path (`Admin/src/App.tsx:92-102`), so it will not lock itself out.
2. **Commit the working tree** (20 files) so the uploaded bundle maps to a SHA. Not done here — outside the instruction to avoid commits.
3. **Rotate or restrict the committed Maps key** (P1-2) and confirm `GOOGLE_MAPS_API_KEY` is exported wherever the native project is regenerated (P1-3).
4. **Smoke-test on a device** using `Documentation/PLAY-STORE-LISTING.md` §8 — especially the new launch video (cold start ×2), Explore filters, and login/restore.
5. **Play Console**: account + $25 fee, app creation, data-safety and content-rating forms (§3/§4 of the listing pack), privacy-policy and deletion URLs hosted, phone screenshots, and the two test accounts in "App access".

---

## 7. Exact next steps for Google Play internal testing

1. Play Console → **Create app** (`SWON`, app, free) → package `com.swon.app` (irreversible).
2. **Testing → Internal testing → Create new release** → upload `app-release.aab` from §5.
3. Play will ask to **enable Play App Signing** — accept; the upload key stays in `C:/Users/kathi/swon-signing/`. Back it up before uploading.
4. Add your Google account as an internal tester, then install through the Play link on a real phone.
5. Run the smoke list (`PLAY-STORE-LISTING.md` §8) — the launch video, Explore filters, OTP login, session restore, one apply, one attendance mark.
6. Only after P0-1 is closed and the smoke list passes: promote to closed testing, then production.

**Status: READY WITH BLOCKERS.** The repository is verified, the bundle is signed and current, and nothing in the app itself blocks a closed test — but P0-1 (production OTP simulation) is an account-takeover path and must be closed before real accounts are used.

**What this does NOT mean:** the build succeeding is not device testing, is not a Play Console review, and is not Google approval. Those are three separate gates, and none of them has been passed yet.
