# App UI fixes — applied and built (2026-12-10)

Version 1.0.2 (versionCode 3). Built from `Mobile App/android` at 2026-12-10 23:45.

## What changed

Keyboard
- `src/components/screen.tsx` — every screen's scroll view now keeps taps alive
  (`keyboardShouldPersistTaps`), dismisses on drag, and insets for the keyboard.
- `src/components/MultiSelectField.tsx` — the skill/language picker is wrapped in
  `KeyboardAvoidingView`, so the search box and the chips stay above the keyboard.

Motion
- `src/app/_layout.tsx` — pushed screens slide in from the right and support the
  back-swipe gesture; the five tab roots keep the soft fade. Previously every
  route faded, which is why the whole app felt flat.
- `src/components/motion.tsx` — screen entrance now travels 22 px and fades in;
  every pressable button fires a light haptic tick; `confirmTap()` for
  state-changing actions.
- `src/components/TabBar.tsx` — tab presses tick as well.

Sheets (the "pop-up" complaint)
- `src/components/feedback.tsx` — the shared `Sheet` no longer uses RN's
  `animationType="slide"` (which slid the whole window). The card now springs up,
  the scrim fades, height is capped at 88% with the content scrolling inside,
  it clears the gesture bar, and it stays above the keyboard.

Explore (map)
- `src/app/jobs.tsx` — removed the duplicate "current location" chip; one
  floating recenter button, bottom-right, above the sheet. The
  `locate-outline` control that sat under the filter button is gone with it.

Skills
- `src/app/(auth)/profile.tsx` — the skill step is one list now (grouped by
  category) with a search box, instead of a shortlist plus a second full
  catalogue. Chips are equal width, three per row.

Photo upload ("no internet" while online)
- Server: nginx `swon-api` now accepts 12 MB bodies (was 1 MB); backend allows 5 MB.
- `src/app/worker/profile.tsx` — the picker rejects oversized files with a
  sentence that says so ("That photo is too large…") before uploading.
- `src/api/client.ts` + `src/lib/errorCopy.ts` — HTTP 413 now reads "file too
  large" and a timeout reads as a timeout, instead of both being called
  "no internet connection".
- `src/app/worker/profile.tsx` — the completion bar animates to the new value
  instead of snapping.

Copy: `skillsNoMatch`, `photoTooLarge` added in English, Hindi and Tamil
(`src/i18n/strings.ts`, `hi.ts`, `ta.ts`).

## Verification

- `npx tsc --noEmit` → clean.
- `./gradlew assembleRelease` → BUILD SUCCESSFUL in 12m 50s.
- APK contains the new strings (grep of `assets/index.android.bundle`):
  "That file is too large", "That photo is too large", "No work type matches".
- APK: 73,146,302 bytes, sha256 `747e225a6d19af0cbdefd7280d8bcb03a6e1340c0353e23dad9763c0e15211d5`.
- Download route added to nginx (`/downloads/` → `/var/www/swon-landing/downloads/`),
  `https://swon.in/downloads/swon-android.apk` returns 200.

## Not done / honest gaps

- No device in this session: the APK was not installed or tapped through here.
  Motion, sheets and the keyboard fix need one phone pass.
- Drag-to-dismiss on sheets was left out (no `GestureHandlerRootView` at the app
  root, and adding one touches every screen).
- OTP login on the app still depends on MSG91 sending the SMS; the API returns
  503 when the provider refuses.
