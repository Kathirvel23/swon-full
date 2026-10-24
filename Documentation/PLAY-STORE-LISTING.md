# SWON — Google Play Store listing pack

**Prepared:** 2026-10-23 · **Target:** first production release of the SWON Android app (`com.swon.app`, version 1.0.0 / versionCode 1)

Everything in this file is copy you can paste into the Play Console. Items marked **[OWNER]** need a value only you can supply. Screenshots are the only asset still missing — see §6.

---

## 1. Store listing — text

| Field | Value | Limit |
|---|---|---|
| App name | `SWON` | 30 |
| Short description | `Find work nearby. Get hired fast. Get paid fairly.` | 80 |
| Category | Business | — |
| Tags | Jobs, Hiring, Temporary work, Daily wage | — |
| Contact email **[OWNER]** | `support@swon.in` | — |
| Website **[OWNER]** | `https://swon.in` | — |
| Privacy policy URL **[OWNER]** | `https://swon.in/privacy-policy.html` (host the file in `Documentation/legal/privacy-policy.html`) | — |
| Account deletion URL **[OWNER]** | `https://swon.in/account-deletion.html` (host `Documentation/legal/account-deletion.html`) | — |

**Full description (paste as-is):**

```
SWON connects workers and hosts in Coimbatore and Tiruppur — fast, local, and fair.

FOR WORKERS
• See day and contract work near you on a map, with pay and shift details up front
• Get matched to nearby work and receive timed offers you can accept in one tap
• Check in and out with a secure QR code, so your hours are recorded correctly
• Track your earnings and payouts in one place
• Rate your shift and build a trusted profile hosts can see

FOR HOSTS
• Post an opportunity in minutes, with the welfare facilities you provide
• See verified workers ranked for your requirement, with the reasons shown
• Hire, manage your crew, approve attendance, and see exactly what you will pay
• FlashMatch: send a timed offer to nearby available workers and fill the shift today
• Track attendance approvals, earnings and payouts for every job

BUILT FOR REAL WORK
• Works in English, Tamil and Hindi
• Designed for outdoor, on-the-go use on everyday Android phones
• Your exact address is never shown to workers until you hire them
• Identity is verified before hiring, protecting both sides
• Complaints and payment issues are handled in-app with a visible timeline

SWON is a marketplace: hosts post work, workers choose it. We do not employ anyone and we do not charge workers for applying.
```

---

## 2. Graphics — ready

| Asset | Size | File | Status |
|---|---|---|---|
| App icon | 512×512 | `Mobile App/store-listing/icon-512.png` | ready |
| Feature graphic | 1024×500 | `Mobile App/store-listing/feature-graphic-1024x500.png` | ready |
| Phone screenshots | min 2, max 8 (1080×1920 or similar) | — | **MISSING — §6** |
| Tablet screenshots | optional | — | not planned for v1 |
| Promo video | optional | — | not planned for v1 |

---

## 3. Data safety form — answers that match the code

Declare **exactly** this; the privacy policy repeats the same list.

| Play category | Collected | Shared | Purpose | Optional? |
|---|---|---|---|---|
| Phone number | Yes | Yes (MSG91) | Account, login codes | Required |
| Name | Yes | Yes (counterparties) | Account, service | Required for profile |
| Address (city/area; worksite address only after hire) | Yes | Yes (counterparties) | Service | Required for profile |
| Photos (profile photo, ID document images) | Yes | No | Verification, profile | Verification required |
| Government ID (PAN/Voter/Driving/Passport number + document image) | Yes | No | Verification, fraud prevention | Required for verification |
| Precise location | Yes | No | Nearby work, attendance check-in | Optional (feature disabled without it) |
| Approximate location | Yes | No | Nearby work | Optional |
| Financial info (earnings, payout records) | Yes | No (payment provider at Phase 2) | Payments, legal records | Required to be paid |
| App activity (job/application/attendance history) | Yes | No | Service, fraud prevention | Required |

**Not collected:** contacts, SMS/MMS content, call logs, audio/voice recordings, health/fitness, browsing history, files & docs beyond the photos you upload.

**Security practices to declare:** data is encrypted in transit (HTTPS); the ID number is encrypted at rest; you can request deletion in-app; deletion is available (§4 below).

**Data deletion:** yes — in-app path exists, web path exists.

---

## 4. Content rating questionnaire — expected answers

| Question | Answer |
|---|---|
| Violence, sexuality, language, controlled substances, gambling | No to all |
| User-generated content / users can interact | Yes — hosts and workers interact, and can message/rate |
| Shares location with other users | Yes — worksite address after hire, and approximate area on postings |
| Digital purchases | No (payments are between host and SWON, not Play billing) |
| Expected rating | 18+ / Rated for 18+ (workplace content, location sharing) |

---

## 5. App access for the reviewer (Play requires this)

Play reviewers cannot receive an OTP if SMS is not yet live. Provide, in the "App access" section:

- **Worker test account:** phone number + the OTP flow note (or a demo login the backend supports for the review window)
- **Host test account:** phone number that owns at least one published opportunity
- Instructions: "Login is by OTP only. If no code arrives, reply to the review email and we will provide a live code within the review window."

**[OWNER]** Fill the two numbers in the console. Do **not** ship the admin number as a test account.

---

## 6. Still missing before you can publish

1. **Phone screenshots (min 2).** Capture on a real phone after installing the release build: worker home, opportunity list/map, job detail, attendance check-in, earnings. Keep them free of personal test data. (§7 of the VPS/owner audit lists this too.)
2. **Play Console account** and the one-time $25 fee.
3. **Privacy policy + deletion page hosted** on a public HTTPS URL (the files are ready in `Documentation/legal/`).
4. **Closed testing track first (recommended):** upload the `.aab`, add your own Google account as a tester, install through the Play link, run the smoke list in §8, then promote to production.
5. **Data safety, content rating, target audience, ads** forms filled from §3 and §4.
6. **Real OTP delivery** must work in production before public release, otherwise nobody can log in — see the server-side audit.

---

## 7. Uploading the bundle

The signed bundle is produced by:

```
cd "Mobile App/android"
export JAVA_HOME="C:/Users/kathi/Tools/jdk-21.0.12.1+1"
export EXPO_PUBLIC_API_URL="https://api.swon.in/api/v1"
export EXPO_PUBLIC_APP_ENV="production"
./gradlew :app:bundleRelease
```

Output: `Mobile App/android/app/build/outputs/bundle/release/app-release.aab`.

The upload key + password live **outside the repository** in `C:/Users/kathi/swon-signing/` (`signing.properties`, `CREDENTIALS-BACKUP.txt`). Back them up before you upload; without the key you cannot update the app, and the debug key is no longer used for release builds.

---

## 8. Smoke list to run on the installed build (10 minutes)

1. Install, open, sign in with a real number → OTP arrives → role chosen.
2. Worker: home loads with nearby opportunities; open one; apply.
3. Host: post an opportunity, open the queue, hire the worker.
4. Worker: check in with the QR, check out; host approves the day; host completes the job.
5. Worker: earnings screen shows the amount; host: payments screen shows the breakdown.
6. Settings → language → switch to Tamil → every screen re-renders in Tamil.
7. Settings → Danger zone → Delete my account (use a throwaway account for this one).
8. Kill and reopen the app — session persists, no crash, no error banner.
