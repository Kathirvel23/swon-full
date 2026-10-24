# APK Build Report

**Date:** 2026-10-20
**Profile:** local Gradle **release** build (not EAS, not a development client)
**Result:** ✅ **BUILD SUCCESSFUL in 24m 32s**

## 1. Build command

```powershell
$env:JAVA_HOME='C:\Users\kathi\Tools\jdk-21.0.12.1+1'
$env:EXPO_PUBLIC_API_URL='https://api.swon.in/api/v1'
$env:EXPO_PUBLIC_APP_ENV='production'
cd "C:\Users\kathi\WorkBridge\Mobile App\android"
.\gradlew.bat :app:assembleRelease --console=plain
```

Bundle regeneration was forced by deleting the generated release bundle/assets before the build.

## 2. Build environment and API target

| Item | Value |
|---|---|
| API base inlined in APK | **`https://api.swon.in/api/v1`** |
| LAN/dev URL in APK | **0 occurrences** (verified inside `assets/index.android.bundle`) |
| App env | `production` |
| JDK | 21 (`C:\Users\kathi\Tools\jdk-21.0.12.1+1`) |
| Gradle | 9.3.1 (via wrapper) |
| Metro bundle | 2,303 modules, 348.8 s, Hermes bytecode |
| Payment provider | mock only (no credentials); production boot guard verified separately |

> Note: `.env.local` contains a LAN URL, but the build env explicitly pinned the production URL (system env wins over dotenv). The final APK was verified to contain only the production URL.

## 3. Artifact

| Item | Value |
|---|---|
| Path | `Mobile App/android/app/build/outputs/apk/release/app-release.apk` |
| Size | **120,172,070 bytes** (~114.6 MB) |
| SHA-256 | `541AB4DC3B7452894344DC687088530CF4D75BD685FE138F00294CE8E3EFCDDC` |
| Built | 2026-10-20 04:34 (local) |
| Package | `com.anonymous.workbridge` |
| Version | `1.0.0` (versionCode **1**) |
| minSdk / targetSdk | 24 / 36 |
| ABIs | universal (armeabi-v7a, arm64-v8a, x86, x86_64) |

## 4. Signing

- **Signed with the debug keystore** (`signingConfig signingConfigs.debug` in `app/build.gradle`).
- `validateSigningRelease` passed, so the APK is installable with `adb install`.
- **Not suitable for Play Store / production distribution.** A production keystore is required.

## 5. Verification performed

- APK file exists and its hash was computed.
- `assets/index.android.bundle` extracted from the APK: 5,528,752 bytes.
- Production URL present (**1 match**), LAN URL absent (**0 matches**).
- `aapt2 dump badging`: package, version, SDK levels confirmed.
- The `dev` screen guard was included in the bundle (bundle built at 04:30, after the fix; `dev-foundation-test-token` no longer appears in the bytecode string table).

## 6. Installation and smoke test

**NOT PERFORMED — no device/emulator attached.**

`adb devices` returned an empty list. Therefore the following were **not** verified on-device:

- install / launch / cold start
- login screen and language selection
- worker flow
- employer flow
- API connectivity from the device
- absence of immediate crashes

The APK is installable on any Android 7.0+ device/emulator, but a smoke test is mandatory before sign-off.

## 7. Build warnings / notes

- Gradle reports deprecated features (Gradle 10 incompatibility warning) — informational.
- No build failures; no missing native modules.
- `minifyEnabled` is off (default), so no R8/proguard stripping risk.
- Cleartext traffic remains enabled in the manifest (see `SECURITY_AND_PRODUCTION_BLOCKERS.md`).

## 8. Blocker summary for this artifact

1. Debug-keystore signing (not a production release).
2. No device smoke test.
3. Production backend does not yet serve Phase 1 payment routes (verified 404), so payment screens will fail against production.
4. Localization is only partially wired (independent of the build).
