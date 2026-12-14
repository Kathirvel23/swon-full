# SWON UI — Phase 2.1: Final Hardening

**Date:** 2026-11-03
**Files changed:** 16 (13 modified, 2 new, 1 config)
**Result:** Task 1 ✅ complete · Task 2 ✅ complete · **Task 3 ❌ blocked — see §4**, with evidence.

```
npx tsc --noEmit   → 0 errors
npx expo lint      → 0 problems, 0 warnings
npx jest           → 9 suites / 91 tests passed   (was 8 / 80)
```

---

## 1. Task 1 — "Bond" retired

`grep -rni "bond"` across `src/` now returns **0**.

| # | File | Was | Now |
|---|---|---|---|
| 1 | `components/ui.tsx` | `STATUS_LABELS = { HIRING: 'Bond' }` | `{ HIRING: 'Hiring' }` — this one map is what put "Bond" on every hiring status chip in the app |
| 2 | `app/employer/queue/[publicId].tsx` | "Conflicting **bonds** can't overlap — the queue tells you before you tap." | "A worker can't be hired for two overlapping jobs — the queue tells you before you tap." |
| 3 | `app/employer/workers.tsx` | `${members.length} **bonded**` | `${members.length} hired` |
| 4 | `i18n/strings.ts` | `apps.queue: 'Applications'` | `apps.queue: 'Hiring management'` |
| 5 | `i18n/hi.ts` | `'आवेदन'` | `'भर्ती प्रबंधन'` |
| 6 | `i18n/ta.ts` | `'விண்ணப்பங்கள்'` | `'பணியமர்த்தல் மேலாண்மை'` |
| 7 | `app/employer/queue/[publicId].tsx` | code comment "the wide **BOND** (primary)" | "the wide primary action" |

**Terminology now agrees across the app:**
- hiring process → **Hiring** (`en.jobs.status.HIRING` was already "Hiring"; the chip override now matches it)
- completed outcome → **Hired** (`en.apps.status.HIRED` already "Hired")
- management section → **Hiring management** (the applicant-management screen, previously titled "Applications")

**Untouched, as required:** the `HIRING` status enum value, every API field, DB column and backend identifier. Only displayed English/Hindi/Tamil text changed. `en.apps.queue` was used by exactly one screen (verified by grep), so no other surface was renamed.

**Known side effect, not fixed here:** `HIRING: 'Hiring'` in `ui.tsx` is an English fallback for call sites that pass no `label`. It was English before too ("Bond"), so no localisation was lost — but a status chip with no i18n label still reads English in `hi`/`ta`. Nine call sites already pass a translated label; the rest render the raw enum (e.g. "APPLIED"), which is pre-existing debt, not introduced now.

---

## 2. Task 2 — `MoneyDisplay` takes paise, and nothing else

### Before / after

```tsx
// before — ambiguous: a number meant rupees, a string was printed verbatim
<MoneyDisplay amount={number | string} suffix? size? />

// after — one unit, one meaning
<MoneyDisplay amountPaise={number | null | undefined} suffix? size? />
```

- Formatting is delegated to `rupees()` in `@/lib/format`; the component performs **no arithmetic at all**.
- Missing / invalid input (`null`, `undefined`, `NaN`, `Infinity`, a non-number that slips past types) renders **`—`**, never `₹0`, `NaN` or `undefined`.
- Negative adjustments keep the sign before the symbol (`-₹50.50`).
- Paise precision is preserved (`45050 → ₹450.50`); nothing is rounded to the rupee.
- No stored value, API contract or financial calculation was touched — this is a display type change.

`OpportunityCard`'s `payAmount: number | string` became `payAmountPaise: number | null | undefined` for the same reason (it was the pass-through that let a rounded rupee number reach `MoneyDisplay`). Its `accessibilityLabel` now says the formatted amount instead of the raw number.

### Consumers — all 11 found by the compiler, none missed

| Consumer | Was | Now |
|---|---|---|
| `app/earnings.tsx` (2) | `amount={rupees(monthAmount)}` etc. | `amountPaise={monthAmount}` |
| `app/employer/earnings/[publicId].tsx` (2) | `amount={amount}` / `amount={rupees(totalPaise)}` | local renamed `amountPaise`; `amountPaise={totalPaise}` |
| `app/employer/payments.tsx` (1) | `amount={rupees(eligiblePaise)}` | `amountPaise={eligiblePaise}` |
| `app/employer/payments.tsx` (1) | `amount={j.payLabel}` — a **server-rendered string** "₹750 / day", i.e. the wrong component | `<PayLabel label={j.payLabel} size="sm" />` |
| `app/worker/index.tsx` | `amount={rupees(weekPaise)}` | `amountPaise={weekPaise}` |
| `app/jobs.tsx` | `payAmount={rupees(job.payAmountPaise)}` | `payAmountPaise={job.payAmountPaise}` |
| `app/design-kit.tsx` (3) | `amount={8450}`, `payAmount={850}` (rupee numbers) | `amountPaise={845000}`, `payAmountPaise={85000}` |

Nobody can pass `Math.round(paise / 100)` any more — the type won't accept it.

### Tests — `src/components/__tests__/money-display.test.tsx` (11 tests)

Render-level tests through `react-test-renderer`, not just formatter assertions:

- whole rupees render without decimals; **paise are preserved and explicitly asserted not to become `₹451`**
- negative adjustments, real zero vs missing value, Indian grouping
- `null` / `undefined` / `NaN` / `±Infinity` all render `—`; the output never contains `NaN`, `undefined` or a bare `₹`
- the accessibility label equals the formatted amount
- the suffix renders as its own line so the figure keeps its size
- all four size variants render
- 1 paise renders `₹0.01` (proves no internal arithmetic)

### Test infrastructure added

`package.json` gained one jest setting and `jest-config/style-mock.js` was added:

```json
"moduleNameMapper": { "\\.css$": "<rootDir>/jest-config/style-mock.js" }
```

`constants/theme.ts` begins with `import '@/global.css'`, which Jest cannot parse — so **any** component test would fail before running an assertion. This maps CSS to a no-op. It changes no runtime behaviour and no app code.

---

## 3. Validation

```
npx tsc --noEmit   → 0 errors
npx expo lint      → 0 problems, 0 warnings
npx jest           → Test Suites: 9 passed, 9 total
                     Tests:       91 passed, 91 total
```

Test growth: 8 suites / 80 tests → **9 / 91** (+11 component tests for the new interface).

Terminology proof: `grep -rni "bond" src` → **0 hits**.

---

## 4. Task 3 — six-screen device verification: BLOCKED

I built, signed and packaged the app, but **could not reach an authenticated session on the emulator**, and there are two independent blockers.

### 4.1 The blocker that matters: there is no usable login path on a test device

The server has the API/OTP route **disabled**:

```
POST https://api.swon.in/api/v1/auth/otp/request
{"error":{"code":"SERVICE_UNAVAILABLE",
          "message":"SMS login is not configured on this server (MSG91_OTP_TEMPLATE_ID)
                     — use the in-app OTP widget or configure the template"}}
```

So the only login route in the shipped app is the **MSG91 widget**, which sends the OTP by SMS/WhatsApp to the phone number typed in. An emulator cannot receive that message, and the app has no review/dev login:

- `app/dev.tsx` holds `DEV_TEST_TOKEN = 'dev-foundation-test-token'` — a **fake local token**, and the whole hub is `if (!__DEV__) return …`, so it is unreachable in a release build and authenticates nothing in a debug one.
- The six screens are all role-gated (`useRoleGuard`), so without a real session they redirect to `/login`.

No amount of device work fixes this — it needs a human with a handset, or a server-side change.

### 4.2 The secondary blocker: the emulator's package service wedged

`emulator-5554` (x86_64, Android 16) was already running. During this session its package manager stopped responding mid-install:

```
adb install app-release.apk  → failed: cmd: Failure calling service package: Broken pipe (32)
adb install --no-streaming … → cmd: Can't find service: package
adb reboot                   → package service returned, install timed out again
```

Installing a 60 MB APK repeatedly timed out on a device whose package service was restarting. This is environmental, not a defect in the build.

Also worth recording: the first two build attempts failed for two different environmental reasons — one I killed deliberately (JS was being bundled with the MSG91 keys blanked, which would have shipped an unlockable app), and one died with a JVM OOM crash because Jest was transforming tests on the same machine. The successful build ran `./gradlew --stop` first and had the host to itself.

### 4.3 What *was* verified on the device toolchain

| Check | Result |
|---|---|
| Release build from current source | **BUILD SUCCESSFUL in 6m 49s** (697 tasks), single ABI, no other work running |
| Two-ABI attempt | **failed** — JVM out-of-memory (`hs_err_pid24460.log`: "insufficient memory … malloc failed") while Jest ran concurrently. Not a code defect; the build must run alone. |
| Artifact | `android/app/build/outputs/apk/release/app-release.apk`, 60,172,284 bytes |
| Embedded API URL | `https://api.swon.in/api/v1` — correct § |
| ABI packaged | `lib/x86_64/` (emulator build only) |
| Signed with | the SWON release keystore (`android/app/build.gradle` refuses otherwise) |
| Emulator installed the app | ❌ package service failure (§4.2) |

Earlier in the session I probed the live API: `GET /api/v1/health` → `{"status":"ok","db":"up","capabilities":{"paymentsLive":false,"payoutsLive":false}}`, which is what the six screens would have rendered against (payments in record-only mode).

### 4.4 How to unblock it — pick one

1. **Owner on a phone (fastest, no code or server change).** Install an arm64 build on the handset, log in normally with the SMS/WhatsApp OTP, then walk the checklist in §4.5. ~5 minutes.
2. **Enable the API OTP path for testing** (`MSG91_OTP_TEMPLATE_ID` + `OTP_SIM`, server `.env`). This is a **backend/production change** and needs explicit approval — it also re-opens "any stranger can request a code for any number", which is why it was closed.
3. **Attach a device with adb** that can receive the OTP and let me drive it: `adb devices` showed only the emulator.

I did **not** take any of these paths unilaterally: (2) is a server change outside this phase's scope, and (1) needs a human present.

### 4.5 Checklist for whoever runs Task 3

Log in, then for each screen verify: **loading → empty → error**, background/surface colours, text wrapping in English *and* Tamil, button visibility + 48dp targets, and Back navigation.

| # | Screen | Route | Force the empty state | What to look for |
|---|---|---|---|---|
| 1 | Payouts | `/payouts` (from Earnings) | new worker, no payouts | 3 card skeletons on load, then wallet icon + "No payouts yet" + Back |
| 2 | Inbox | `/inbox` (both roles) | no notifications | 3 row skeletons, then bell + "No notifications yet."; no empty state while an error is showing |
| 3 | Applications | `/applications` | no applications, then filter to "Hired" | two different empty states: no-action vs "Clear" that resets the filter |
| 4 | Offers | `/offers` (worker) | no live offers | **dark** empty state on the navy gradient — white title, translucent CTA outline, mint-free |
| 5 | Host Payments | `/employer/payments` | host with no jobs, then a job with no earnings | "Post a job" action in one case, no action in the other |
| 6 | Preferences | `/prefs` | — | 2 card skeletons on load; on error a card with **Retry**; toggle rows and the delete-account button still work |

---

## 5. Changed files (16)

**Task 1**
```
src/components/ui.tsx                    STATUS_LABELS HIRING: 'Bond' -> 'Hiring'
src/app/employer/queue/[publicId].tsx    aside copy + code comment
src/app/employer/workers.tsx             "bonded" -> "hired"
src/i18n/strings.ts                      apps.queue -> 'Hiring management'
src/i18n/hi.ts                           -> 'भर्ती प्रबंधन'
src/i18n/ta.ts                           -> 'பணியமர்த்தல் மேலாண்மை'
```

**Task 2**
```
src/components/marketplace.tsx           MoneyDisplay amountPaise; OpportunityCard payAmountPaise
src/app/earnings.tsx                     amountPaise
src/app/employer/earnings/[publicId].tsx amountPaise (local renamed)
src/app/employer/payments.tsx            amountPaise; j.payLabel -> PayLabel
src/app/jobs.tsx                         payAmountPaise
src/app/worker/index.tsx                 amountPaise
src/app/design-kit.tsx                   samples converted to paise
src/components/__tests__/money-display.test.tsx   NEW — 11 tests
jest-config/style-mock.js                NEW — CSS stub for jest
package.json                             jest moduleNameMapper
```

**Untouched:** `src/api/*`, `src/store/*`, `src/constants/theme.ts`, `src/lib/format.ts` (its behaviour was already correct), every route, query key, form handler, validation rule, and the backend.

---

## 6. Outstanding issues

| # | Issue | Status |
|---|---|---|
| 1 | **Task 3 not executed** — six screens are unverified on a device (auth + emulator). | Blocked on §4.4 |
| 2 | Emulator `emulator-5554` package service is unreliable after the reboot; needs a cold restart before it can install anything. | Environmental |
| 3 | The produced APK is **x86_64-only** (emulator). The owner's phone needs an arm64 build. | Run `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a` before handing over |
| 4 | `versionCode` is still 1 — bump before any Play upload. | Pre-existing |
| 5 | Status chips with no i18n label still render English or the raw enum ("APPLIED"). | Pre-existing, Phase 3 |
| 6 | `Hiring management` is a long title in Tamil — confirm it wraps to two lines and does not clip the header. | Needs the device pass |

---

## 7. Phase 3 gate

Tasks 1 and 2 are complete and verified. Task 3 is the only open item, and it is blocked on a login that a test device cannot perform — not on anything in the code.

**Recommendation:** do not start the Phase 3 screen redesign until the six screens have been seen on a device, because screen 4 (Offers) is the only place the dark `EmptyState` variant is used and screen 6 (Preferences) is the only place the retryable error card is used. If either reads wrong there, the same patterns get copied into the redesign.

Waiting for approval before Phase 3.
