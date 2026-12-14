# SWON mobile app — review package

Source-only snapshot of the SWON Android app (Expo / React Native) for remote audit.
Built 14 Dec 2026 from the working tree of `C:\Users\kathi\WorkBridge\Mobile App`.

## 1. Framework & runtime

| Item | Version |
|---|---|
| Framework | Expo SDK 57 (`expo` ~57.0.27), managed workflow with a prebuilt native `android/` project |
| React Native | 0.86.3 (New Architecture on — RN 0.86 default) |
| React | 19.2.3 |
| Routing | `expo-router` ~57.0.25 (file-based, route root `src/app/`) |
| Language | TypeScript (strict, `tsconfig.json`) |
| State / data | Zustand (`src/store/session.ts`) + TanStack Query 5 (`src/api/*`) |
| OTP | `@msg91comm/sendotp-react-native` (MSG91 SecureOTPWidget) |
| Storage | `expo-secure-store` (tokens), `expo-image-picker`, `expo-location`, `react-native-maps` |
| Native side | Kotlin `MainActivity.kt` / `MainApplication.kt`, Gradle 9.3.1 wrapper, AGP per `android/build.gradle` |
| App identity | name `SWON`, slug `workbridge`, package `com.swon.app`, version 1.0.2 (versionCode 3) |
| iOS | **No `ios/` folder** — Android-only project today |

Node 24 / npm with `package-lock.json` present. No `metro.config.*` — Expo defaults apply.
`android/` is checked in (prebuild output + hand-kept manifests); `app.json`/`app.config.js` are the source of truth for native config.

### Not in this zip (deliberate)
`node_modules/`, `.expo/`, `android/build/`, `android/app/build/`, `.gradle/`, `dist*`, `builds/`,
all `*.apk`/`*.aab`, `*.jks`/`*.keystore` (incl. the debug keystore), `.env` / `.env.local`,
build logs, and `assets/` (17 MB of icons/splash/intro video — needed only to render a build, not to audit code).
To restore: `npm ci`, copy `.env.example` -> `.env`, and copy `assets/` back from the repo if you need to run it.

## 2. Entry file & routing

- Entry point: `package.json` -> `"main": "expo-router/entry"`.
- Root layout: `src/app/_layout.tsx` (fonts, providers, stack options, session hydration).
- Landing gate: `src/app/index.tsx` — no token -> `/(auth)/login`; token + `/me` ok -> `/worker` or `/employer`;
  role not chosen yet -> `/role`. Session rehydration + role guards live in `src/store/session.ts`.

Auth group `src/app/(auth)/`: `login.tsx` -> `otp.tsx` -> `profile.tsx` -> `role.tsx` (pick Worker or Hire Partner).

**Worker (job seeker) — `src/app/worker/`, `src/app/jobs.tsx`, etc.**
`worker/index` (home), `jobs`, `job/[publicId]` (apply), `applications`, `offers`, `attendance`,
`earnings`, `payouts`, `verify` (KYC), `worker/profile`, `prefs`, `complaints`, `inbox`, `rate`.

**Hire Partner (employer) — `src/app/employer/`**
`employer/index` (dashboard), `post` (create job), `quickhire`, `jobs`, `job/[publicId]`, `candidates/[publicId]`,
`queue/[publicId]`, `quickmatch/[publicId]`, `workers`, `attendance/[publicId]` (+ `event-attendance/[publicId]`),
`pay/[publicId]`, `payments`, `earnings/[publicId]`, `business`, `verify`, `employer/profile`.

**Shared / other**: `manager/index` (job-manager console), `switch-role`, `invite`, `design-kit` (internal style kit), `dev` (dev tools).
Top-level worker/employer roots use the custom `src/components/TabBar.tsx`; everything else is a `slide_from_right` stack push.

## 3. API base URL & auth

- Base URL: `EXPO_PUBLIC_API_URL`, read once in `src/config/env.ts` -> `API_BASE_URL` (trailing slash stripped).
  Default when unset is the dev fallback `http://localhost:3000/api/v1`.
  A **production** bundle (`EXPO_PUBLIC_APP_ENV=production`) throws at startup if the URL is missing or not `https://` (fail-closed).
- All HTTP goes through `src/api/client.ts` -> `request()`: adds `authorization: Bearer <accessToken>`,
  unwraps the backend envelope, maps every failure to an `AppError` (network/auth/permission/validation/...),
  and on 401 refreshes once via the refresh token then retries the call.
- Tokens: `src/store/session.ts` keeps access + refresh tokens in `expo-secure-store`
  (keys `wb.access_token` / `wb.refresh_token`) — never AsyncStorage. `account` (role, name, ids) is mirrored in the store.
- Env vars needed to run: `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_APP_ENV`,
  `EXPO_PUBLIC_MSG91_WIDGET_ID`, `EXPO_PUBLIC_MSG91_TOKEN_AUTH`, `GOOGLE_MAPS_API_KEY` (optional locally).
  Note: `.env.example` only documents the first two + the maps key; the two MSG91 widget values are read in
  `src/config/env.ts` and are missing from it. With them unset, login falls back to plain backend OTP instead of the widget.
- **Redacted:** `android/app/src/main/AndroidManifest.xml` in this zip has the Google Maps API key replaced with
  `REDACTED_GOOGLE_MAPS_KEY` (the prebuild had baked the real key in). Rebuild with `GOOGLE_MAPS_API_KEY` in
  `.env` so `app.config.js` injects a valid key, or the map loads watermarked.
- No other secrets are in this zip. Google Maps key is injected at build time by `app.config.js` into the native manifest;
  without it the map still renders but Google watermarks the tiles "For development purposes only".

## 4. Current build / test status (measured, not assumed)

- `npx tsc --noEmit` — **clean**, exit 0 (14 Dec 2026).
- `npx jest` — **10 suites / 99 tests passed** (session, error copy, formatting, DOB, i18n, area match, money display).
- Last local Android release build (`android/build-release13.log`, 13 Dec 2026) — **BUILD SUCCESSFUL in 3m 52s**, 709 tasks.
- Only build warning: deprecated Gradle features (Gradle 9.3.1, "incompatible with Gradle 10"). No Metro or Gradle failure is known today.

Known caveats / open items (not crashes, but things a reviewer should know):
- `assets/` is excluded here; `app.json` references those files, so a build from this zip needs `assets/` restored.
- Play/eAS release signing (`*.jks`) is intentionally excluded — a signed build requires the owner's keystore.
- `android/` is a prebuilt folder: hand edits there get lost on the next `expo prebuild --clean`; prefer `app.json` plugins.
- Live-behaviour items that tests cannot cover: MSG91 SMS delivery depends on the backend's approved DLT template,
  and Google Maps tiles are watermarked until a billing-enabled API key is supplied.
