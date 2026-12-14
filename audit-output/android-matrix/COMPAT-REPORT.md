# Android version compatibility — what was actually tested (13 Dec 2026)

APK tested: universal release build `app-release.apk` (101 MB, versionCode 3 / 1.0.2)
`minSdkVersion 24` (Android 7.0) · `targetSdkVersion 36` (Android 16) · ABIs arm64-v8a, armeabi-v7a, x86_64

## Verified on the machine (real run, not a guess)

| Check | Result |
|---|---|
| Installs on Android 16 (API 36) emulator | PASS |
| Cold launch, no crash | PASS — process alive, `MainActivity` resumed |
| Login screen renders (logo, phone field, Continue) | PASS — screenshot `screens/a16-01-launch.png` |
| Offline handling | PASS — banner "Offline — saved data only; changes retry when you reconnect" appeared when the emulator had no network |
| `FATAL EXCEPTION` in logcat | 0 |
| 16 KB memory-page alignment (required by Android 15/16 devices) | PASS — `zipalign -c -P 16` verification successful |
| Cleartext HTTP blocked in release | PASS — `usesCleartextTraffic=false`, prod API is https |
| Backup disabled | PASS — `allowBackup=false` |

## NOT verified — say this plainly

Only one emulator image exists on this laptop: **android-36**. Android 7, 8, 9, 10, 11, 12, 13,
14 and 15 were therefore **not** run. Everything below about those versions is a manifest/code
audit, not a test.

Also: this laptop has 7.4 GB RAM and the AVD is 2 GB. With Gradle + Metro + emulator running, the
host dropped to ~460 MB free and fork() started failing. Start-up measurements taken in that state
(13–26 s) are **host resource artefacts, not app performance** — do not quote them as lag figures.
Real performance needs a real phone or a device farm.

## Manifest gaps that will bite on specific versions

1. **Android 13+ (API 33): `POST_NOTIFICATIONS` is not declared.** Today the app sends no
   notifications, so nothing breaks. The moment push/local notifications are added, they will be
   silently dropped on 13+ until the permission is declared and requested at runtime.

2. **Android 14+ (API 34): `FOREGROUND_SERVICE_LOCATION` is not declared**, while
   `expo.modules.location.services.LocationTaskService` is registered with
   `foregroundServiceType="location"`. Foreground-location tracking (live ETA / geofence check-in)
   will throw a `SecurityException` on Android 14 and up until that permission is added.
   `ACCESS_BACKGROUND_LOCATION` is likewise absent — required for any tracking while the app is
   in the background. Not used today; needed before those features ship.

3. **Android 7.0 is the floor.** `minSdk 24` means Android 5/6 phones cannot install. If any
   client still runs Android 6, that is a separate decision (lowering minSdk is not free: more
   manual testing, older TLS).

4. **No `coreLibraryDesugaring`** in `app/build.gradle`. Nothing in the app currently needs
   `java.time` on the native side, so this is fine — but any future native library that uses
   `java.time` will crash on Android 7/8 unless desugaring is enabled.

## Real bugs found and fixed during this pass

- **Paid earnings showed as "No earnings yet · ₹0"** on the partner's earnings, payments, job
  screen, worker earnings and worker home screens. The list was read one level too deep in the
  response. Fixed with a shared `pageRows()` helper in `src/api/attendance.ts`.
- **Finished job still said "5 waiting for your decision"** on the Manage Job screen after all five
  applicants were hired. Now reads "All 5 seats filled — queue closed" and the attention dot only
  shows while seats are open.

Both verified with `npx tsc --noEmit` (clean) and the earnings screen was re-captured from the app
running in a browser (`audit-output/demo-2026-12-13/screens/08-employer-earnings-fixed.png`).

## How to cover every version properly

Two honest options:

1. **Device farm (recommended, ~1 hour, no setup):** upload this APK to Firebase Test Lab or
   BrowserStack App Live, run the smoke path (login → home → jobs → job detail → attendance →
   earnings) on Android 7, 9, 11, 13, 14, 15, 16. They give you crash logs and video per version.
2. **Local emulators (free, slow):** download system images with `sdkmanager` and run the same
   script per image. Each image is ~1.2 GB and this laptop will struggle with more than one at a
   time; with 7.4 GB RAM I would not trust the timing results.

## Re-runnable local script

```
# build a testable APK (arm64 for phones, x86_64 for the emulator)
cd 'Mobile App/android'
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64

# start the emulator with hardware acceleration
C:/Android/Sdk/emulator/emulator.exe -avd swon16 -no-snapshot-load -no-boot-anim -gpu host

# install + launch + capture
ADB=/c/Android/Sdk/platform-tools/adb.exe
$ADB install -r app/build/outputs/apk/release/app-release.apk
$ADB logcat -c
$ADB shell am start -W -n com.swon.app/.MainActivity
$ADB logcat -d | grep -E 'FATAL EXCEPTION|AndroidRuntime'
```

For a functional pass against local data instead of production, use a **debug** build (cleartext
allowed) with `adb reverse tcp:3000 tcp:3000` + `adb reverse tcp:8081 tcp:8081` and Metro started
with `EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1`. That path was started here but abandoned:
the debug build could not finish while the host was already starved of memory.
