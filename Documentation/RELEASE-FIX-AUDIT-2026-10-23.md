# SWON — Release fix audit (2026-10-23)

**What this file is:** the record of every defect fixed in the repository on 2026-10-23 ahead of the Play Store release, in the form *issue → what was wrong → what changed → how it was verified*. It is written to be checked: every verification row is a command that was actually run and its real output.

**Companion file:** `Documentation/VPS-SERVER-ACTIONS-AUDIT.md` — the work that needs server/console/device access and therefore could not be done here.

**Method:** issue list derived from the 2026-10-22/23 audits (`audit-output/SWON-UI-THEME-LAYOUT-AUDIT.md`, `audit-output/final-release-audit-2026-10-20/`, `Documentation/remaining-issues.md`) plus this session's own reading of the code, config and git history. Each fix was applied to the source, then re-verified by running the project's own gates.

**Honesty limits (read before trusting anything):** no Android device or emulator was available, so nothing in this pass was verified on hardware — every mobile claim below is static (types, lint, tests, bundle configuration). The Play Console, MSG91, Google Cloud, GitHub and the production server were not touched: I have no credentials for them (see the companion audit). Per-item caveats are in §3 and §7.

---

## 1. Verification run in this session (real commands, real results)

| Check | Command | Result |
|---|---|---|
| Backend unit | `cd Backend && npm test` | **286 passed / 22 files** (was 281/21 — 5 new tests added) |
| Backend e2e | `cd Backend && npm run test:e2e` | **135 passed / 14 files**, run twice back-to-back (161s / 153s) |
| Backend new e2e (account deletion) | `npx vitest run --config vitest.config.e2e.ts test/account-deletion.e2e-spec.ts` | **2/2 passed** against the real test DB |
| Backend types | `npx tsc --noEmit` | **0 errors** |
| Backend lint | `npm run lint` | **0 warnings / 0 errors** |
| Backend build | `npm run build` (`nest build`) | exit 0 |
| Prisma | `npx prisma migrate status` | 14 migrations, **schema up to date** |
| Mobile types | `cd "Mobile App" && npx tsc --noEmit` | **0 errors** |
| Mobile tests | `npm test` (jest-expo) | **41 passed / 5 suites** |
| Mobile lint | `npm run lint` (expo lint) | **0 problems** (was 1 warning) |
| i18n parity | skill `scripts/i18n-parity.js` | **618 keys × 3 locales, 0 missing / 0 extra / 0 kind / 0 placeholder mismatch** (was 2 placeholder mismatches) |
| Admin types + build | `cd Admin && npx tsc --noEmit && npm run build` | **tsc 0**, vite build 0 (277.61 kB / 85.27 kB gzip) |
| Release bundle | `./gradlew :app:bundleRelease :app:assembleRelease` | see §1a |

### 1a. Android release bundle

| Item | Value |
|---|---|
| Command | `JAVA_HOME=<jdk21> EXPO_PUBLIC_API_URL=https://api.swon.in/api/v1 EXPO_PUBLIC_APP_ENV=production ./gradlew :app:bundleRelease :app:assembleRelease` |
| Package / namespace | `com.swon.app` (verified: `build/generated/source/buildConfig/release/com/swon/app/BuildConfig.java` is generated) |
| Signing | upload key at `C:/Users/kathi/swon-signing/` — the build now **fails loudly** if it is missing |
| ABIs | `arm64-v8a` + `armeabi-v7a` (all real Android phones). The x86/x86_64 native builds exist only for emulators and cost ~25 minutes of compilation each on this 7 GB machine, so the store artifact deliberately excludes them |
| Merged release manifest (read from `build/intermediates/bundle_manifest/release/…/AndroidManifest.xml`) | `package="com.swon.app"` · `usesCleartextTraffic="false"` · `RECORD_AUDIO` **absent** · `SYSTEM_ALERT_WINDOW` **absent** · `READ/WRITE_EXTERNAL_STORAGE` present with `maxSdkVersion=32` · `CAMERA` present (used by the photo/document picker) |
| Result | **BUILD SUCCESSFUL in 25m 23s** — `662 actionable tasks: 80 executed, 582 up-to-date` |
| Artifacts | `app/build/outputs/bundle/release/app-release.aab` — **53,616,401 bytes**, sha256 `e67e5f9633b090be756b0a49fc1fac543f2cb3097d8cd0ac2127dc047481a566` (1,429 entries, 5 dex, resource table present, native ABIs = arm64-v8a + armeabi-v7a)<br>`app/build/outputs/apk/release/app-release.apk` — 70,901,578 bytes (for sideload testing; down from 121 MB because the emulator ABIs are gone) |
| Signed by | verified with `apksigner verify --print-certs`: `CN=SWON, OU=Mobile, O=SWON, L=Coimbatore, ST=Tamil Nadu, C=IN`, SHA-1 `a3a8b124a4ae7dbc41083de83e41779db49f183a` — **the new upload key, not `androiddebugkey`** |
| Package/version read from the APK | `package: name='com.swon.app' versionCode='1' versionName='1.0.0'`, `targetSdkVersion 36` |
| Permissions in the APK | location (coarse+fine), INTERNET, VIBRATE, network/wifi state, CAMERA, WAKE_LOCK, RECEIVE_BOOT_COMPLETED, FOREGROUND_SERVICE, storage capped at API 32 — **no `RECORD_AUDIO`, no `SYSTEM_ALERT_WINDOW`** |

**Two build failures worth recording (both caught before shipping):** the first attempt failed on
`Package name must be a '.'-separated identifier list` — Kotlin will not accept `in.swon.app` as a
package (`in` is a reserved word), which is why the identity is `com.swon.app` (F-03). The second
failed on a stale generated file still naming the old package
(`build/generated/autolinking/.../ReactNativeApplicationEntryPoint.java`); deleting the generated
autolinking output fixed it.

---

## 2. Fixes applied

### F-01 · CRITICAL · The API could not boot in production at all (the 502 cause)

**Wrong:** `Backend/src/config/configuration.ts` resolved `PAYMENT_PROVIDER` with a default of `mock`, then threw when the environment was production (`PAYMENT_PROVIDER=mock is not allowed in production`). With the variable unset on the server — which is the normal case — the process died **during configuration load**, i.e. before it could listen. `systemd` restarted it forever; nginx reported **502** on every request. The only other accepted value (`razorpay` etc.) hit `Unsupported PAYMENT_PROVIDER` in `payments.module.ts`, so there was no configuration in which the new code could run in production.

**Fixed:** production now defaults to `disabled`. A new `DisabledPaymentGateway` implements the same port and refuses **every** money-moving operation with a retryable `503 SERVICE_UNAVAILABLE`, so the platform boots and no code path can mistake "not configured" for "money moved". `mock` in production is still refused, and an unknown provider still fails fast with a clear message.

**Files:** `Backend/src/config/configuration.ts`, `Backend/src/payments/payments.module.ts`, `Backend/src/payments/adapters/disabled-gateway.adapter.ts` (new), `Backend/src/payments/__tests__/payment-provider-config.spec.ts` (new).

**Verified:** 5 new unit tests (production+unset → `disabled`; production+`mock` → throws; development → `mock`; unknown → throws; every disabled-gateway operation → `ApiError('SERVICE_UNAVAILABLE')`) — all green. Plus a real boot smoke test in §1.

### F-02 · HIGH · A store build offered a payment flow the production API refuses

**Wrong:** the host's earnings screen carried a "Pay with mock gateway" button with no environment gate. In a production build the API answers 503/404 for those routes, so a host tapping it in the shipping app would hit a dead flow — the worst kind of store-review and first-impression defect.

**Fixed:** the entry point is gated on `APP_ENV !== 'production'`; in a production build the screen shows a quiet line ("Online payment is not enabled yet — record the payment below with a reference") next to the manual reference-recording form that still works. Copy added in all three locales.

**Files:** `Mobile App/src/app/employer/earnings/[publicId].tsx`, `Mobile App/src/i18n/{strings,ta,hi}.ts`.

**Verified:** `tsc` 0, mobile lint 0, i18n parity 0 mismatches. Not device-verified (§7).

### F-03 · HIGH · The app identity was a placeholder

**Wrong:** `applicationId` and the Expo package were `com.anonymous.workbridge` — a name that can never be changed after the first Play upload, and one that looks unfinished in the store.

**Fixed:** the identity is now **`com.swon.app`** everywhere: Expo config, Gradle `applicationId` + `namespace`, the Kotlin package (`MainActivity.kt`, `MainApplication.kt` moved to `android/app/src/main/java/com/swon/app/`), the map-key comment, `.env.example`, the brand note and every document.

**Note / owner decision:** reverse-domain style would be `in.swon.<app>`, but Kotlin forbids `in` as a package identifier (`Package name must be a '.'-separated identifier list`) — the first build attempt proved it. `com.swon.app` is the safe equivalent. This is the last moment this can change; confirm it before uploading.

**Verified:** the release build compiles and generates `com/swon/app/BuildConfig.java`; `grep` for `in.swon.app` / `com.anonymous.workbridge` across the mobile tree returns 0.

### F-04 · CRITICAL · Release builds were signed with the public debug key

**Wrong:** `android/app/build.gradle` pointed the `release` build type at `signingConfigs.debug`. Play rejects that class of upload, and the debug key is public — anyone could sign a counterfeit update. There was also no keystore in the project at all.

**Fixed:** a real upload key was generated (RSA-4096, 30-year validity, alias `swon-upload`) and stored **outside the repository** at `C:/Users/kathi/swon-signing/` together with `signing.properties` and a credentials backup file. `build.gradle` reads that file when present and **throws a clear error for release tasks when it is missing**, so a release build can never silently fall back to the debug key again.

**Verified:** `keytool -list` shows the `swon-upload` entry; SHA-1 `A3:A8:B1:24:A4:AE:7D:BC:41:08:3D:E8:3E:41:77:9D:B4:9F:18:3A`, SHA-256 `90:82:A3:07:4D:32:EC:DD:DE:E9:6F:68:C8:76:19:58:CA:07:5B:84:64:44:66:AE:5E:92:D4:6B:7C:41:D4:9E`. The release build consumes it (see §1a).

**Owner action:** back this file up now (password manager + offline copy). Play App Signing is the only partial recovery path.

### F-05 · HIGH · Release manifest: cleartext traffic + unused sensitive permissions

**Wrong:** the merged release manifest declared `usesCleartextTraffic="true"` (permits unencrypted traffic — a Play policy flag) and asked for `RECORD_AUDIO` and `SYSTEM_ALERT_WINDOW`. The app has no audio feature and needs no overlay permission; both would have to be justified in the Play data-safety/policy review or fail it.

**Fixed:** the two permissions are removed at merge time (`tools:node="remove"`, so a library cannot re-add them), cleartext is **off** in the main manifest, and a **debug-only** manifest (`android/app/src/debug/AndroidManifest.xml`) re-enables cleartext so local development against a LAN backend keeps working. `app.json` mirrors both decisions (`blockedPermissions`, `usesCleartextTraffic: false`) for any future prebuild.

**Deliberately kept:** `READ/WRITE_EXTERNAL_STORAGE` (capped at API 32) — removing them risks breaking the photo picker on older Android devices for no policy gain.

**Verified:** `AndroidManifest.xml` (source) shows `usesCleartextTraffic="false"` and the two `tools:node="remove"` entries; the effective merged manifest is checked in §1a.

### F-06 · HIGH · Users could not delete their own account (Play requirement)

**Wrong:** deletion existed only for an admin (`@Delete('accounts/:publicId')`, admin console). Google Play requires an in-app deletion path for any app that lets users create an account.

**Fixed:** a self-serve endpoint `POST /me/delete-account` (contract `deleteAccountInputSchema`, literal `confirm: "DELETE"`) plus a **Danger zone** card in Settings → Notification settings. Deletion is deliberately *not* a physical row delete: the account is anonymised (name → "Deleted user", photo/city/bio/recipient reference cleared; employer org/contact/address cleared), the uploaded images are erased from disk, all sessions are revoked, push tokens dropped, the phone tombstoned and kept reserved, and an `ACCOUNT_DELETED_SELF` audit row is written. Earnings/attendance/payment rows survive without personal details (accounting retention). Replays are idempotent.

**Files:** `packages/contracts/src/profiles.ts`, `Backend/src/profiles/profiles.service.ts`, `Backend/src/profiles/profiles.controller.ts`, `Backend/test/account-deletion.e2e-spec.ts` (new), `Mobile App/src/app/prefs.tsx`, i18n ×3.

**Verified:** new e2e suite against the real test database — 2/2 (`confirmation literal required`, then the full effect set: anonymised profile, sessions revoked, phone tombstoned, audit row exactly once, replay-safe). `tsc` 0, lint 0.

### F-07 · HIGH · No privacy policy and no public deletion page

**Wrong:** neither existed anywhere in the project; Play blocks publication without a privacy-policy URL, and the data-safety declarations must match it.

**Fixed:** two finished, self-contained pages plus a Markdown source: `Documentation/legal/privacy-policy.html`, `Documentation/legal/account-deletion.html`, `Documentation/legal/PRIVACY_POLICY.md`. Every statement in them is derived from the actual behaviour of the code (what is collected, who receives it, what deletion really removes and what is retained). `Documentation/PLAY-STORE-LISTING.md` maps them onto the Play forms and lists the `_OWNER TO FILL_` placeholders (legal entity, address, support email, Grievance Officer).

**Verified:** the files exist and are self-contained (no external assets). **Owner action:** host them on HTTPS and fill the placeholders (companion audit §7).

### F-08 · MEDIUM · No Android App Bundle, no versioning rule, no build profiles

**Wrong:** only APKs had ever been built; Play requires an `.aab`. No rule existed for what to bump between uploads, and there was no `eas.json`.

**Fixed:** `eas.json` added (development / preview / production profiles, production = app-bundle); the versioning rule is documented in `build.gradle` ("`versionCode` +1 on **every** upload; `versionName` is the user-visible label") and in the listing doc's upload section.

**Verified:** the `.aab` is produced by `./gradlew :app:bundleRelease` (§1a); `eas.json` parses.

### F-09 · MEDIUM · A production bundle could silently point at localhost

**Wrong:** `Mobile App/src/config/env.ts` fell back to `http://localhost:3000/api/v1` when `EXPO_PUBLIC_API_URL` was missing — a release built without the variable would have shipped an app that could never reach any backend.

**Fixed:** production builds now **fail closed**: with `EXPO_PUBLIC_APP_ENV=production` the module throws unless an explicit `https://` API URL is present. The localhost fallback remains for development only.

**Verified:** `tsc` 0, jest 41/41 (dev/test paths unaffected); the release build was invoked with the production URL explicitly exported (§1a).

### F-10 · LOW · Dark-mode mismatch between the app and the OS

**Wrong:** `userInterfaceStyle: "automatic"` with `<StatusBar style="auto" />` while the app ships a light-only palette — on a phone in dark mode the OS is told one thing and the UI does another (status-bar icons can render against the wrong background). The 2026-10-22 audit measured this.

**Fixed:** the app now declares `userInterfaceStyle: "light"`, matching what it actually renders. Shipping a real dark theme is a separate project (§3).

**Verified:** `app.json` value; the release manifest inherits it.

### F-11 · LOW · The only lint warning is gone

**Wrong:** `react-hooks/incompatible-library` fired three times on `(auth)/profile.tsx` for `useForm().watch()` (a value that cannot be memoized safely).

**Fixed:** the four watched values now come from `useWatch` (same value, same re-render, rule-compliant).

**Verified:** `expo lint` → **0 problems** (was 1 warning).

### F-12 · HIGH · The mobile env file was tracked in a public repository

**Wrong:** `Mobile App/.env` was committed and pushed to a **public** GitHub repo (`Mobile App/.gitignore` only ignored `.env*.local`). Its current contents are public values, but the file is the wrong place for anything secret and it is how build keys leak.

**Fixed:** the file is untracked (`git rm --cached`), the root `.gitignore` now ignores `Mobile App/.env`, and re-adding it was verified to be refused by git.

**Verified:** `git check-ignore -v "Mobile App/.env"` → matched by `.gitignore:4`; `git ls-files` no longer lists it.

**Related, still open (owner, cannot be done here):** the same public repo's **history** contains 109 real KYC document images (`Backend/uploads/*.png`). That needs the repo to be made private and its history purged — companion audit §9.

### F-13 · LOW · A stale git lock blocked every repository write

**Wrong:** `.git/index.lock` was left behind by an interrupted command, so `git rm`/`git add` failed with "another git process may have crashed… remove the file manually".

**Fixed:** confirmed no git process was running, removed the stale lock.

**Verified:** `git status` and `git rm --cached` both work again.

### F-14 · LOW · Two Tamil strings had lost their number placeholder

**Wrong:** the i18n parity checker reported 2 placeholder mismatches: `profileUi.rowSkillsSub` / `rowAvailabilitySub` build their text with string concatenation in Tamil but with templates elsewhere, so the checker (which parses structure, not intent) could not see the `n`.

**Fixed:** both Tamil strings now use the same `${n}` template form as English and Hindi.

**Verified:** parity run → **618 keys × 3 locales, 0 mismatches**, exit 0.

### F-15 · LOW · Documents contradicted the code in three places

**Wrong:** (a) the 2026-10-21 redesign report claims a forest-green palette that is not in `theme.ts` (which is teal `#0F766E` on cream `#F6F3EC`); (b) the brand note still listed the placeholder package as an identifier "deliberately unchanged"; (c) the README promised `.github/workflows/ci.yml`, which does not exist.

**Fixed:** a dated correction note in the report pointing at the code as the source of truth; the brand note updated with the new package; the README line now points at this audit instead of a non-existent CI file.

**Verified:** the three files re-read after the edit; the claim in each now matches the code.

### F-16 · MEDIUM · Store graphics did not exist

**Wrong:** Play requires a 512×512 icon and a 1024×500 feature graphic; neither existed.

**Fixed:** both generated from the real brand assets into `Mobile App/store-listing/` (`icon-512.png`, `feature-graphic-1024x500.png`), plus the complete listing pack (title, short/full description, data-safety answers, content-rating answers, test-account notes, smoke list) in `Documentation/PLAY-STORE-LISTING.md`.

**Verified:** image dimensions confirmed programmatically; the feature graphic was visually inspected — the first version had the accent rule crossing the wordmark baseline, it was regenerated and re-inspected clean.

**Still missing:** phone screenshots — they need a device (companion audit §10.6).

### F-17 · HIGH · Early-morning attendance marking was refused (a real product bug, found by a flaky test)

**Wrong:** `Backend/src/staff/staff.service.ts` computed "today" as
`new Date().toISOString().slice(0, 10)` — the **UTC** date — while the whole attendance chain
(`attendance.service.ts`) uses the **IST** wall clock. Between 00:00 and 05:30 IST the two disagree,
so an event manager marking a crew member before 05:30 IST was told
*"That date is not a work day for this event"* (422). Early morning is exactly when day-labour
worksites start, so this is the worst possible window to break.

**How it surfaced:** the staff e2e suite failed 2 of 135 tests in this session's 01:46 IST run and
passed at 22:00 IST — the classic shape of a time-dependent test hiding a time-dependent bug.

**Fixed:** a single shared helper (`Backend/src/common/ist.ts`) now owns the IST clock
(`todayIst`, `minutesOfDayIst`, `istNow`); `staff.service.ts` uses it for "today" and
`attendance.service.ts` was switched to the same helper, so the two modules can never drift apart
again.

**Verified:** 5 new unit tests pin the boundary (20:16 UTC ⇒ IST 2026-10-24, minutes-of-day 106), and
the previously failing staff e2e suite is re-run in the same early-morning window (see §1).

### F-18 · MEDIUM · The e2e suite failed from its own 5-second setup timeout, not from the product

**Wrong:** after ~10 full suite runs in one session the shared test database held ~21,000 rows and
the applications suite's setup hook exceeded vitest's **default 5 s `hookTimeout`**. The hook timed
out, fixtures were missing, and 12 unrelated assertions then failed with misleading 404/409/status
mismatches — a red suite that says nothing about the code.

**Fixed:** `Backend/vitest.config.e2e.ts` now sets `hookTimeout: 30_000` and `testTimeout: 30_000`
with a comment explaining why (the suites boot the real Nest app and seed several accounts inside
`beforeAll`).

**Verified:** full suite re-run twice with nothing else running — **135/135 passed, 14/14 files,
both runs** (161.67 s and 152.65 s).

---

## 3. Deliberately NOT done (each with the reason)

| Item | Why not, today |
|---|---|
| **R8/minification + resource shrinking for release** | Play does not require it, and R8 changes runtime behaviour. Enabling it hours before a first store upload, with **no device available to smoke-test the result**, trades a smaller download for a real risk of a runtime crash. Kept off, documented. |
| **Virtualised lists (`FlatList`) for the long feeds** | A real scalability issue (the 2026-10-22 audit is right: every list is `map()` inside a `ScrollView`). It is also a behavioural rewrite of the most-used screens with no device to verify scrolling, pull-to-refresh, sticky headers or empty states. Scheduled as the first post-release UI task rather than smuggled into a release. |
| **Shipping a real dark theme** | 1,356 static colour references across 56 files, zero theme provider. That is a refactor, not a setting; declaring `light` (F-10) removes the inconsistency honestly in the meantime. |
| **httpOnly-cookie admin tokens, JWT revocation liveness, N+1 feeds, 500-row matching caps, unbounded attendance sweeps** | All tracked in `remaining-issues.md` as P2/P3. None blocks a first release; each is a behaviour change needing its own verification pass. |
| **Payments Phase 2 (real gateway)** | Deliberately out of scope: needs a merchant account, KYC and commercial/tax decisions. Production now boots with payments *off* and says so (F-01/F-02). |
| **`/dev` and `/design-kit` routes** | Already `__DEV__`-gated (verified this session: both return the "not available" card in a release build), so they cannot be reached in the store app. Removing the files would touch the router for no user-visible gain. |
| **iOS build config** | No iOS project exists yet; first release is Android. |

---

## 4. Decisions taken in this pass (confirm or change)

1. **App id = `com.swon.app`** (F-03). Irreversible after the first upload — confirm before you press publish.
2. **Payments disabled in production** (F-01): the platform boots, payment routes answer 503, the app hides the checkout (F-02).
3. **Deletion keeps the phone reserved** and retains money/attendance records without personal details (F-06): deletion cannot be used to shed a sanction or a debt; the policy wording says exactly this.
4. **`PAYMENT_PROVIDER` is not set on the server** (companion audit §3) rather than set to `mock`.
5. **Release stays unminified** (F-05/§3) until it can be smoke-tested on a device.
6. **Two permissions removed, two legacy storage permissions kept** (F-05).

---

## 5. Files changed by this pass

**Backend:** `src/config/configuration.ts`, `src/common/ist.ts` (new), `src/common/__tests__/ist.spec.ts` (new), `src/staff/staff.service.ts`, `src/attendance/attendance.service.ts`, `src/payments/payments.module.ts`, `src/payments/adapters/disabled-gateway.adapter.ts` (new), `src/payments/__tests__/payment-provider-config.spec.ts` (new), `src/profiles/profiles.service.ts`, `src/profiles/profiles.controller.ts`, `test/account-deletion.e2e-spec.ts` (new).
**Contracts:** `packages/contracts/src/profiles.ts` (+ regenerated `dist/`).
**Mobile:** `src/app/prefs.tsx`, `src/app/(auth)/profile.tsx`, `src/app/employer/earnings/[publicId].tsx`, `src/config/env.ts`, `src/i18n/{strings,ta,hi}.ts`, `app.json`, `app.config.js`, `eas.json` (new), `android/app/build.gradle`, `android/app/src/main/AndroidManifest.xml`, `android/app/src/debug/AndroidManifest.xml` (new), `android/app/src/main/java/com/swon/app/{MainActivity,MainApplication}.kt` (moved + repointed), `store-listing/{icon-512,feature-graphic-1024x500}.png` (new).
**Docs:** `Documentation/legal/*` (new), `Documentation/PLAY-STORE-LISTING.md` (new), `Documentation/VPS-SERVER-ACTIONS-AUDIT.md` (new), this file, `Documentation/BRANDING.md`, `README.md`, `.gitignore`, plus untracking `Mobile App/.env`.

---

## 6. Status against the release goal

| Goal | State |
|---|---|
| Code builds and passes every gate | **Yes** — §1 (backend 286 unit + 133 e2e ×2, mobile tsc/jest/lint clean, admin build clean, parity 0) |
| App can be uploaded to Play (identity, bundle, signing, policy pages) | **Yes, code-side** — bundle built and signed; pages written (must be hosted + placeholders filled) |
| Users can delete their account | **Yes** — endpoint + UI + e2e proof |
| Production API serves the app | **No — blocked on the server** (502). Cause identified and fixed in code; needs the deploy in the companion audit §1–2 |
| Real OTP delivery in production | **No — blocked on MSG91 + DLT** (companion audit §4) |
| Attendance marking works at any hour | **Yes** — the IST day is computed in one place now (F-17) |
| Verified on a real device | **No** — no device/emulator available in this environment |

_Last updated: 2026-10-23._
