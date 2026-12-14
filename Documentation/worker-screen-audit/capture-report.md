# Worker app — screenshot audit

Date: 2026-11-04
Scope: read-only visual capture of the current Worker app. Nothing in `src/`, the backend, the
database, auth, navigation, dependencies or configuration was modified, and no data was created,
submitted or uploaded.

## How these were captured (read this before judging the images)

- **Not an Android device capture.** No phone was attached during the audit (`adb devices` was
  empty), so the screens were rendered from a **static web export of the current source tree**
  (`Mobile App/dist-explore`, produced with `npx expo export --platform web` from today's working
  tree) and driven in Chromium at a **390 × 844 logical viewport, deviceScaleFactor 2**.
- **Same components, same code.** Expo Router renders the identical screens/components on web
  (react-native-web); this is the real application, not a mockup or a rebuild.
- **Data comes from the local mock API harness** (`Documentation/tools/mock-api/swon_mock_api.py`,
  worker account *Karthik Subramani*, 5 jobs, 3 unread notifications). It is fixture data — not the
  production account — because the production API cannot mint a token for a browser session
  (MSG91 widget needs a handset; the API OTP route is disabled).
- **No Android status bar** is present; the viewport starts at the app's own safe area. App
  navigation (bottom tab bar, headers, back controls) is visible.
- Every capture was asserted before saving: the route matched the intended screen, `#root` still had
  children (a thrown screen unmounts the tree and would have saved a blank frame), and a phrase from
  that screen's own copy was present in the rendered text.

## Results

| Screen | Captured | Screenshot | Notes |
|---|---|---|---|
| Home Dashboard | Yes | 01-home-dashboard.png | Navy header, greeting, "Verified worker", category tiles, offers strip, Wallet (₹1,800 this week). |
| Explore Jobs | Yes | 02-explore-jobs.png | Navy header + search/filter, "Daily wage" active chip, map band with location chip and recenter button, bottom sheet with "5 jobs near Coimbatore", category rail and job cards. See map caveat below. |
| Job Details | No | — | `/job/job_1` unmounts the screen tree in this harness: `TypeError: Cannot read properties of undefined (reading 'name')`. The fixture job object is missing a field the detail screen dereferences; reaching it would require changing test data, which this audit forbids. BLOCKED. |
| My Work | Yes | 04-my-work.png | Honest empty state: "No shift today — hired shifts appear here on the day." |
| Active Job / Attendance | No | — | BLOCKED: the test account has no hired assignment/shift, so no active-job or attendance screen exists to open. Forcing one would mean creating an application/attendance — prohibited. |
| Earnings & Wallet | Yes | 06-earnings-wallet.png | Month hero, "+89%", ₹1,800 with ₹1,200.50 pending / ₹1,570 received, awaiting-payout line. |
| Worker Profile | Yes | 07-worker-profile.png | Brand header, identity card (photo slot, name, worker ref, "ID verified", Edit Profile), four stats (Jobs Done 18 · Rating 4.7 · Reviews 12 · Total Earnings ₹2,750), profile completion 78%, quick-access tiles, management rows. |
| Notifications | Yes | 08-notifications.png | "3 Unread", empty list state, "Notification settings" action. |
| Offers | Partial | 09-offers.png | The FlashMatch offers screen is shown in its **error + empty state**: the offers request failed in the harness on re-capture ("Network request failed"). An earlier fetch in the same session did render the two offers, so this is a harness transport failure, not a screen defect. |
| Edit Profile | Yes | 10-edit-profile.png | "About you" sheet: Full name, Bio, Years of experience, "Open to work", Save. Opened from Personal Details (read-only; nothing saved). |
| KYC Documents | Yes | 11-kyc-documents.png | "Identity verification", Step 1 · Your ID details, ID type list (Aadhaar/PAN/Voter/Driving/Passport), Aadhaar field guidance. |
| Work Preferences | Yes | 12-work-preferences.png | "Work availability" sheet: date field, From/To time selectors, Add slot, Save. Opened from the Work Preferences tile (nothing added or saved). |

## Totals

- Screens identified: **12**
- Screenshots captured: **10** (9 complete, 1 partial: Offers error state)
- Blocked by missing test data / harness limits: **2** (Job Details, Active Job / Attendance)
- Screenshot dimensions: **780 × 1688 px each** (390 × 844 logical at deviceScaleFactor 2), verified from the PNG headers
- Duplicate images: **none** (all files have distinct content hashes)

## Known visual limitations of this render

1. **Map key has no billing enabled.** Both Google Maps keys return
   `REQUEST_DENIED … enable Billing`, so map tiles carry Google's "For development purposes only"
   watermark on every platform, including a device. This is a Google Cloud setting on the project,
   not app code.
2. **Job pins do paint, but the map itself is degraded.** 02-explore-jobs.png shows navy
   briefcase pins on the map; the map tiles underneath carry Google's "For development purposes
   only" watermark because the key has no billing. (A DOM probe found 0 × 0 duplicates of the pin
   nodes — those belong to the previous, still-mounted screen, not to the visible pins.)
3. **Offers shows an error state** for the transport reason given above.
4. **No Android system status bar** (Chrome viewport), so battery/signal chrome is absent from every
   image.

## Navigation problems encountered

- The web Stack keeps the previous screen mounted, so two tab bars exist in the DOM at once; the
  first (stale) copy measures 0 × 0. Tab clicks must target the last non-zero tab element.
- Routes opened with `history.pushState` + `popstate` render correctly when their data exists.
- A screen that throws (Job Details) leaves `#root` empty and requires a reload + re-login, which is
  why that screen was not retried further.

## Modification confirmation

No source file, stylesheet, theme token, API, backend, database, auth flow, navigation, business
logic, dependency or configuration file was changed for this audit, and no user data was created,
submitted, uploaded or deleted. Screenshots and this report are the only files added
(`Documentation/worker-screen-audit/`). The repository's existing uncommitted changes were left
untouched.
