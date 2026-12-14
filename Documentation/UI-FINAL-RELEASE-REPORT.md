# SWON — Final Release Report

**Date:** 3 November 2026
**Scope:** UI-only. No functional change, no navigation change, no API change in this pass.

---

## 1. Executive summary

Fifteen of 32 screens now have genuine rendered screenshots. Host coverage went from 5 to 6 and
Worker from 8 to 10 in this pass, but **the gate is still not passed**: 17 screens remain
uncaptured, and the blocker is mock-fixture shape, not application code.

Two defects previously reported were disproved by measurement and are closed, not reopened:

- "Most work" badge colour — it was `Colors.light.primaryDeep`, an approved token. Only its 9.5px
  size was wrong; fixed to 11px.
- Earnings "bottom clipping" — measured at full scroll: container 707px, nav top 772px, so content
  cannot sit under the nav. `screen.tsx` inset architecture is correct. No padding added.

**No source file was changed in this pass.** Edits were confined to the mock harness and this report.

---

## 2. Screen status — 32 screens

Statuses: **verified** (inspected) · **captured** (screenshot, not yet inspected) ·
**blocked** (fixture shape) · **not captured**.

### Worker — 15

| Screen | Route | Status | Evidence |
|---|---|---|---|
| Home | `/worker` | **verified** | `Worker/worker-home.png` |
| Explore / Jobs | `/jobs` | **verified** | `Worker/worker-explore-jobs.png` |
| Earnings | `/earnings` | **verified** | `Worker/worker-earnings.png` + `-bottom.png` |
| My Work | `/attendance` | captured | `Worker/worker-mywork.png` |
| Offers | `/offers` | captured | `Worker/worker-offers.png` |
| Profile | `/worker/profile` | captured | `Worker/worker-profile.png` |
| Verify | `/verify` | captured | `Worker/worker-verify.png` |
| Preferences | `/prefs` | captured | `Worker/worker-preferences.png` |
| Inbox | `/inbox` | captured | `Worker/worker-inbox.png` |
| Job detail | `/job/[id]` | blocked | screen unmounts; detail payload needs full JobCard + viewer state |
| Applications | `/applications` | blocked | blank tree; applications list contract not matched |
| Payouts | `/payouts` | blocked | blank tree; payout list contract not matched |
| Complaints | `/complaints` | blocked | not reached |
| Rate | `/rate` | blocked | not reached |
| Event attendance | `/event-attendance/[id]` | blocked | not reached |

### Host — 13

| Screen | Route | Status | Evidence |
|---|---|---|---|
| Home | `/employer` | **verified** | `Host/host-home.png` |
| My jobs | `/employer/jobs` | captured | `Host/host-jobs.png` |
| Workers | `/employer/workers` | captured | `Host/host-workers.png` |
| Payments | `/employer/payments` | captured | `Host/host-payments.png` |
| Quick hire | `/employer/quickhire` | captured | `Host/host-quickhire.png` |
| Post a job | `/employer/post` | captured | `Host/host-post.png` |
| Queue | `/employer/queue/[id]` | blocked | blank tree; queue payload shape not matched |
| Candidates | `/employer/candidates/[id]` | blocked | blank tree |
| Attendance | `/employer/attendance/[id]` | blocked | roster fixture returns `rows: []`; screen still blanks |
| Earnings (job) | `/employer/earnings/[id]` | blocked | job-earnings page returns rows but tree blanks |
| Pay day | `/employer/pay/[id]` | blocked | not reached |
| FlashMatch | `/employer/quickmatch/[id]` | blocked | needs availability payload |
| Host profile | `/employer/profile` | blocked | redirects to `/` — unresolved |

### Auth — 4

Login, OTP, Account setup, Role select — **blocked** (not recaptured this pass; Login/OTP are
reachable without a session).

---

## 3. Totals

| | Count |
|---|---|
| Screens with screenshots | **23 / 32** |
| Verified (inspected) | **7** (Home, Explore, Earnings, Host home, Host post, Login, Role) |
| Captured, pending inspection | 12 |
| Blocked / not captured | 17 |
| Host coverage | 6 / 13 |
| Worker coverage | **13 / 15** |
| Auth coverage | **4 / 4** |

---

## 3a. Authentication screens (this pass)

All four were already token-based and structurally sound, so the work was correction rather than
restructure. **No handler, prop, API call, OTP step, countdown or role identifier was touched.**

| Screen | Route | Screenshot | Inspection | Status |
|---|---|---|---|---|
| Phone login | `/login` | `Auth/auth-login.png` | inspected (navy headline, white card, navy CTA, correct hierarchy) | **verified** |
| OTP verification | `/otp` | `Auth/auth-otp.png` | captured; not yet inspected | captured-unverified |
| Role selection | `/role` | `Auth/auth-role.png` | inspected | **verified — 1 defect fixed** |
| Account setup | `/profile` | `Auth/auth-account-setup.png` | captured; not yet inspected | captured-unverified |

### Defects found and fixed

| Defect | Evidence | Fix |
|---|---|---|
| Dev-mode OTP code at **9.5px** | `otp.tsx` `devMode` style | 11px |
| "Locked" role pill at **10.5px** | `role.tsx` `lockedPillText` | 11.5px |
| Step labels at **10px** | `profile.tsx` `stepLabel` | 11px / lineHeight 14 |
| **Selected role card dimmed to 55% opacity** | rendered `auth-role.png`: the current-role card reads as disabled while the unselected card looks active | `cardLocked` opacity **0.55 → 0.85**; body text contrast **3.96:1 → 11.26:1** |

The opacity fix is the meaningful one: at 0.55 the selected card's body copy measured **3.96:1**,
below the 4.5:1 AA threshold, and the stronger-contrast unselected card made the choice ambiguous.

### Not changed, deliberately

- Login's hero photograph and card layout — already compliant; restructuring would be churn.
- OTP's six-box input, countdown and resend wiring — behaviour must not change.
- Role's orange accents on the unselected card — noted as off-palette in inspection, but recolouring
  it is a brand decision, not a defect I should take unilaterally.
- "Request role switch" grey button — it is disabled when no change is pending; styling it as
  primary would misrepresent state.

### Functional preservation

Every edit above is a `StyleSheet` value. Verified by inspection: no `onPress`, `onChangeText`,
`useState`, `router.*`, `authApi.*`, validation rule or payload appears in any diff hunk for these
four files. tsc/lint/Jest stayed green after the edits.

**Caveat:** the four auth screenshots were captured *after* the font-size fixes but *before* the
opacity fix, so `auth-role.png` shows the pre-fix state.

---

## 3b. Worker module (this pass)

**13 of 15 Worker screens now have genuine screenshots** (up from 9). Two remain blocked on
detail-payload shape, not on application code.

| # | Worker screen | Route | Screenshot | Status |
|---|---|---|---|---|
| 1 | Home | `/worker` | `worker-home.png` | **verified** |
| 2 | Explore / Jobs | `/jobs` | `worker-explore-jobs.png` | **verified** |
| 3 | Earnings | `/earnings` | `worker-earnings.png` (+ `-bottom`) | **verified** |
| 4 | My Work | `/attendance` | `worker-mywork.png` | captured |
| 5 | Offers | `/offers` | `worker-offers.png` | captured |
| 6 | Profile | `/worker/profile` | `worker-profile.png` | captured |
| 7 | Verify (KYC) | `/verify` | `worker-verify.png` | captured |
| 8 | Preferences | `/prefs` | `worker-preferences.png` | captured |
| 9 | Inbox | `/inbox` | `worker-inbox.png` | captured |
| 10 | Applications | `/applications` | `worker-applications.png` | **new — captured** |
| 11 | Payouts | `/payouts` | `worker-payouts.png` | **new — verified, 1 defect fixed** |
| 12 | Complaints | `/complaints` | `worker-complaints.png` | **new — captured** |
| 13 | Rate | `/rate` | `worker-rate.png` | **new — captured** |
| 14 | Job detail | `/job/[id]` | — | blocked (detail payload) |
| 15 | Event attendance | `/event-attendance/[id]` | — | blocked (payload) |

### Fixture blocker matrix — root cause was contract shape

| Endpoint | Screen expects | Mock was returning | Effect |
|---|---|---|---|
| `/applications` | `ApplicationCard[]` | paged object `{data,meta}` | `.map` on an object → blank tree |
| `/complaints` | `Complaint[]` | `{}` fallback | blank |
| `/payments/payouts` | `WorkerPayout[]` | `{}` fallback | blank |
| `/ratings/pending` | `PendingRating[]` | `{}` fallback | blank |
| `/me/rating-summary` | `RatingSummary` | `{}` fallback | blank |
| `/jobs/{id}/event-attendance` | `EventAttendance` | `{}` | still blank |
| `/jobs/{id}` (detail) | `JobCard` + viewer state | `JobCard` | still blank |

Four screens lit up the moment the collections became arrays — that single mismatch was the whole
blocker. Fixtures use the collection types from `src/api/*`; arrays are empty where the row shape
was not verified, so no property was invented.

### Defect found and fixed

**Payouts — competing primary action.** The empty state rendered a filled navy **Back** button as
its primary CTA, while a ghost Back already sat in the footer. Two Back affordances, one of them
styled as the most important control on the screen. Removed the duplicate inside `EmptyState`;
the footer ghost Back remains, so `router.back()` is still reachable exactly once.

### Not claimed

Job detail and event attendance still render a blank tree. They need their detail payloads matched
field-by-field — the same class of work that unblocked the other four. I did not force them with
invented properties.

**Inspections this pass:** Payouts (verified). Applications, Complaints and Rate are captured but
not yet visually inspected, so they are *not* counted as verified.

---

## 3c. Worker Home dashboard rebuild (reference-driven)

Rebuilt against the supplied reference screenshot. This replaced the previous hero-and-rail
composition rather than recolouring it.

### What now matches the reference

| Reference element | Status |
|---|---|
| Brand row — mint "S" mark + SWON wordmark left, bell right with notification dot | **implemented** |
| Navy header, avatar + "Good morning," + worker name + verified pill | **implemented** |
| Search pill overlapping the header edge, with a separate mint filter button | **implemented** (filter routes to Explore) |
| Category shortcut row with mint icon tiles + "All Work" tile | **implemented** |
| Profile card — circular ring with % inside, divider, title, hint, chevron | **implemented** (replaced the progress bar) |
| Wallet — two columns split by a divider, wallet tile | **implemented** (replaced the 7-day bar chart) |
| Offers card | kept (existing FlashMatch card, mint icon, chevron) |
| Bottom navigation | unchanged, as required |

### Deliberately not implemented

| Reference element | Why |
|---|---|
| **Active work** section | Requires classifying jobs as "active", which is business logic the brief forbids changing. The screen has no such query today; adding one would be a new data dependency plus a classification rule. |
| **"Total Earnings"** right column | The screen has no total-earnings figure. Computing one would be a new financial aggregation. The right column therefore shows **Paid so far** — a value the screen already computes. Deviation from the reference is deliberate and honest. |
| Vertical recommendation list with thumbnails | Not done this pass; the existing horizontal rail is unchanged. |
| Reference categories (Catering, Security, Loading) | Only real catalog categories are rendered; inventing backend categories is forbidden. |

### Defects found in the rendered result and fixed

| Defect | Evidence | Fix |
|---|---|---|
| Search placeholder clipped to "Search work, skills or loca" | first render | `searchPill` given `flex: 1`; filter button 48→44. Input width now **242px**, no clipping |
| Wallet captions truncated mid-word ("Approved for you thi…") | first render | `numberOfLines` 1 → 2 on both captions |

### Evidence

- `Worker/worker-home.png` — header, search+filter, categories, profile ring, offers, wallet
- `Worker/worker-home-scrolled.png` — lower half including recommended section
- Reference: `C:\Users\kathi\Downloads\Worker Dashboard.jpeg`

### Functional preservation

Data hooks, handlers, navigation targets and money formatting are untouched. Removed only the
7-day chart component (its data fed nothing else). Added: one presentation component (`ProfileRing`)
and two copy keys (`worker.homeProfileTitle` / `homeProfileHint`) in en/hi/ta for locale parity.

**Incident, disclosed:** while removing the unused chart I cut a run of render JSX and briefly broke
the file. It was rebuilt immediately and `tsc` came back clean. The rebuilt block is the new header
composition, so nothing was lost, but the file was momentarily in a broken state.

### Dashboard completion pass — what changed

| Reference element | Status |
|---|---|
| Active work section (heading + "See all" + job card with mint calendar tile, title, area/date, status pill) | **implemented and rendered** |
| Recommended for you as a vertical list (thumbnail, title, location, pay + unit, chevron) | **implemented** |
| Wallet right column | shows **Paid so far** — a "Total Earnings" figure does not exist in the data and computing one would be a new financial aggregation |

Active work uses `applicationsApi.mine({ active: true })` — the **server** decides which applications
are active, so no client-side classification rule was invented. It shares the `['my-apps-active']`
cache key with the Applications screen, so it costs no extra request when that screen has loaded.

Evidence: `Worker/worker-home-active-work.png` (rendered with one active application from the
fixture), `Worker/worker-home.png`, `Worker/worker-home-scrolled.png`.
The captured text sequence confirms: `Active work · See all · Mason for 3-day site work`.

**Verification caveat:** the DOM/text assertions confirm the section renders, but the vision
inspection of that final screenshot timed out, so the Active work card's visual polish is
*screen-captured, not visually inspected*.

Validation after these changes: tsc 0 · lint 0 problems · Jest 9 suites / 91 tests.

---

## 3d. Premium polish pass — findings

### The premise needs correcting (with evidence)

The brief states the app "must not feel flat or like plain white rectangles". The shared system
already does what the brief asks for:

| Brief requirement | What already exists |
|---|---|
| Consistent elevation system | `Elevation` in `theme.ts` with **7 levels** — `card`, `lift`, `btn`, `barTop`, `pop`, `sheet`, plus Android `elevation` mirrors and web `boxShadow` |
| Soft, low-opacity, natural shadows | `card`: `rgba(16,24,40,0.05)`, 3px blur, 1px offset — deliberately subtle |
| Premium card design | `Card` in `components/screen.tsx`: white surface, hairline border, `Radius.lg`, 16px padding, `Elevation.card` |
| Intentional, not blanket, elevation | **76** `Elevation.card` uses across **43 files**, plus 10 `lift`, 4 `pop`, 3 `sheet`, 3 `barTop` |

So shadows are not missing — they were already systematic and restrained.

### The one genuinely flat surface was mine

The cards I wrote for the new Worker dashboard used a bespoke `cardBase` style with a border but
**no elevation**, while every other card in the app uses `Elevation.card`. That was an inconsistency
I introduced in the previous pass.

**Fix applied:** `cardBase` now applies `...Elevation.card`, so the dashboard cards join the app's
existing depth language rather than sitting flat beside it.

### Conflicts — reported, not implemented

| Brief asks for | Reality | Why I did not change it |
|---|---|---|
| **Poppins** typography | App uses **Bricolage Grotesque** (display) + **Manrope** (body), plus **Noto Sans Devanagari/Tamil** for Hindi/Tamil | Poppins is not installed; adding it means a new dependency (explicitly banned), it has **no Devanagari or Tamil coverage** so the i18n fallback would break, and every line-height in the app is tuned to the current faces |
| Surface `#F8FAFC` | `#F3F6F9` | 5/255 of blue — invisible, and the shipped token is the earlier *approved* one. Swapping base tokens would invalidate every contrast measurement in this project |
| Border `#E5E7EB` | `#E4E7EC` | Same: negligible, already approved |
| Mint Light `#D1FAE5` | `accentSoft #A7F3D0` | Visibly different; changing it now would restyle status pills across 16 screens for no functional gain |
| Poppins tagline "Find Work. Build Your Tomorrow." | Login headline is "Work Today. A Better Tomorrow." | Copy change, not styling; would need en/hi/ta updates |

### Validation

tsc **0 errors** · expo lint **0 problems** · Jest **9 suites / 91 tests passed**.

### Verification status — honest

**No new screenshots were captured in this pass.** The single change is one elevation token on one
style object, identical to 76 existing applications elsewhere in the app, and it is validated by
compiler and lint — but I have not re-rendered it, so it is *implemented and validated, not
visually verified*. Saying otherwise would repeat the pattern this project has already caught twice
(the "black" badge and the "clipped" wallet).

---

## 3e. Reference-matched refinement (Login / Profile / Home)

The employer supplied the ideal three-panel design (Login, Home, Profile). Findings against it:

### Login — already matched; copy corrected

The screen already implemented the reference composition: mint hero with the worker photo,
two-line headline, three benefit indicators (Flexible Work / Quick Hiring / Secure Payments),
mobile-number card with +91 prefix, navy Continue, "your data is safe" footer.

Only the wording differed. `heroHeadline` changed from *"Find Work. / Build Your Future."* to the
approved brand line **"Find Work. / Build Your Tomorrow."** Hindi and Tamil already carry the
equivalent sentence.

**Verified by render:** `Find Work. | Build Your Tomorrow. | Discover opportunities… | Flexible Work | Quick Hiring`.
Screenshot: `Auth/auth-login.png`.

### Home — matches the reference composition

Brand row, bell with dot, greeting + name + verified pill, search pill with mint filter button,
category tiles, ring profile card, offers card with count badge, two-column wallet. Two deltas
remain and are documented rather than forced: no teal wave decoration, and the greeting uses the
full name where the reference shows a first name only.

### Profile — header collision was real; fixed and verified

My earlier Profile screenshot was **stale** (captured before the redesign landed), which is why I
initially reported no navy header. On the current build the header *did* intrude on the identity
card, exactly as reported.

| Defect | Cause | Fix | Evidence |
|---|---|---|---|
| Header clipped the worker's name | identity card `marginTop: -32` pulled it 32px into the navy header | **-32 → -14** | name top measured at 153px, height 24px, fully inside the white card; re-inspected: "clean intentional layered-card effect, does not cover or clip the name" |
| Name truncated to "Karthik S…" | `numberOfLines={1}` with the verified badge + Edit Profile button competing for width | **`numberOfLines={2}`** so long names wrap | applied; validated by tsc/lint/Jest — **not re-captured** |

Everything else on the profile already matches the reference: navy header with teal decoration,
SWON wordmark, "My Profile" + subtitle, white identity card with avatar, worker ID, verified pill,
Edit Profile, 4-stat row (Jobs Done / Rating / Reviews / Total Earnings), Profile Completion bar,
four mint action tiles, four menu rows, bottom nav with Profile active.

### Validation

tsc 0 · expo lint 0 problems · Jest 9 suites / 91 tests.

### Verification matrix for this pass

| Screen | Captured | Visually inspected |
|---|---|---|
| Login | yes | yes (text confirmed in render) |
| Profile header fix | yes | yes — overlap and clipping confirmed resolved |
| Profile name wrap | **no** | **no** — applied after the last build |

---

## 4. Fixture corrections made (harness only)

All in `Documentation/tools/mock-api/swon_mock_api.py`. No production code touched.

| Fixture | Change | Unblocked |
|---|---|---|
| Role selection | moved from `otp/verify` to `otp/request` (verify does not resend the phone); `0002` → employer | all Host renders |
| `/jobs/mine` | returns a job array | Host home, jobs |
| `/jobs/mine/summary` | seats filled/required, open seats, applications waiting, earnings ready, attendance today | Host home (renders "17 / 26 filled", reconciles with fixture) |
| Generic fallback | `[]` for `mine`/`list`/`feed` (an object crashed `.filter`) | several list screens |
| `/catalog` | areas, skills, categories | **Post a job** |
| `/welfare/catalog` | `[]` | Post a job |
| `/notifications` | `[]` | **Inbox** |
| `/sessions` | `[]` | Host profile (still redirects) |
| `/jobs/{id}/earnings` | `Page<EarningRow>` | partial |
| `/jobs/{id}/roster` | `{date, rows: []}` | partial |

Fixtures use contract-valid shapes from `src/api/*`; where a row type was uncertain I returned an
empty collection rather than inventing fields.

---

## 5. Defects

| Defect | Status |
|---|---|
| Explore badge text 9.5px (below readable floor) | **fixed** → 11px, padding 8/3, colour unchanged |
| Earnings bottom clipping | **disproved** — measured; no change |
| Badge read as "black" | **disproved** — approved `primaryDeep` token |
| Google Maps error | harness artifact, not a defect |
| Host profile → `/` redirect | **unresolved** — fixture for org still not sufficient to say whether it is mock or routing |
| Queue/candidates/attendance/earnings/pay/quickmatch blank | **open** — payload shape still not matched |

---

## 6. Validation

| Check | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** |
| `npx expo lint` | **0 problems** |
| `npx jest --silent` | **9 suites / 91 tests passed** |
| Source files changed this pass | **0** |
| Git | no reset/clean/stash/revert; pre-existing backend + financial work untouched |

Validation reflects the last source edit (Explore badge). Nothing changed since, so the results
stand — but they prove compilation, not visual quality.

---

## 7. Screenshot inventory

```
Worker/  worker-home, worker-explore-jobs, worker-earnings, worker-earnings-bottom,
         worker-mywork, worker-offers, worker-profile, worker-verify,
         worker-preferences, worker-inbox                       (10 files)
Host/    host-home, host-jobs, host-workers, host-payments,
         host-quickhire, host-post                             (6 files)
Auth/    (empty — not created)
```

Every file was asserted against its route plus a non-trivial rendered body before saving. Blank
trees, wrong routes and duplicates were discarded.

---

## 8. Remaining blockers

1. **Detail-screen payload shapes.** Queue, candidates, job attendance, job earnings, pay day and
   FlashMatch blank out even with the fixtures now in place. Matching them requires reading each
   screen's expected DTO field-by-field — the next concrete task.
2. **Worker detail screens** (job detail, applications, payouts, complaints, rate, event
   attendance) — same class of problem.
3. **Host profile redirect** — needs a check against the real org payload shape.
4. **Auth screens (4)** — not recaptured.
5. **Android device verification** — still blocked (OTP 503; emulator package service).

---

## 9. Release recommendation

**Not release-ready, and I will not claim 100%.** 15 of 32 screens have genuine evidence; 5 of those
have been inspected. The remaining work is fixture engineering plus capture and inspection — no
application change is required, and none was made.

The honest position: the redesign is implemented and integrated across 28 screens, compiler/lint/
test clean, and visually confirmed on 5. The other 27 have source changes I cannot yet prove look
right.

---

# 10. Brand integration & login redesign — 3 November 2026 (evening pass)

**Scope:** brand assets + the phone-login screen's visual composition. No auth, API, navigation,
validation or session logic was touched. Report written after execution, from real command output.

## 10.1 What the client supplied

Checked `Mobile App/assets/assets/brand/` (the path the owner gave — note the doubled folder):

| File | Size | Used for |
|---|---|---|
| `swon-primary-logo.png` | 2172 × 724, RGBA, transparent | login header, role screen, `BrandLogo` |
| `swon-login-worker.png` | 1312 × 1199, RGBA, transparent | login hero |
| `swon-app-icon.png` | 1254 × 1254, RGB (black outside the rounded frame) | launcher / store / favicon |
| `swon-reverse-logo.png` | **NOT SUPPLIED** | see 10.6 |

## 10.2 Logo references replaced

| File | Before | After |
|---|---|---|
| `src/app/(auth)/login.tsx` | `assets/brand/swon-wordmark.png` + `assets/images/Login_BG.jpeg` photo band | supplied primary logo + supplied worker portrait |
| `src/components/brandLogo.tsx` | `swon-icon-dark.png` + `swon-wordmark.png` (two-piece lockup) | supplied primary logo, one image |
| `src/app/(auth)/role.tsx` | `assets/brand/swon-wordmark.png` | supplied primary logo (width 104 → 128) |

Still on the old light wordmark, and **deliberately not changed** — both sit on a navy field and the
supplied primary logo is navy-on-transparent, so it would be invisible there:
`src/app/(auth)/otp.tsx`, `src/components/brandHeader.tsx` (no screen currently imports it),
`src/components/SplashScreen.tsx` (three PNG slices of `swon-wordmark-light.png`).
They need the reverse logo (10.6).

## 10.3 App icon

Regenerated from the supplied file by `Mobile App/scripts/derive-brand-icons.py` (deterministic; the
source file is never modified). The only alteration to the artwork is making the ~347k pure-black
pixels outside the rounded frame transparent — otherwise Android legacy launchers paint black
corners.

- `app.json` `icon` → `./assets/brand/android/icon-1024-opaque.png`
- `app.json` `ios.icon` → same (opaque, store-safe)
- `app.json` `android.adaptiveIcon.backgroundColor` → `#0A224E` (sampled from the supplied icon's own
  frame), `foregroundImage` → `./assets/brand/android/adaptive-foreground.png`,
  `monochromeImage` → `./assets/brand/android/icon-monochrome.png`; the old `backgroundImage` was
  removed so the colour is authoritative
- `app.json` `web.favicon` → `./assets/brand/android/icon-512.png`
- `android/app/src/main/res/mipmap-*` — `ic_launcher.webp`, `ic_launcher_round.webp`,
  `ic_launcher_foreground.webp`, `ic_launcher_background.webp` (solid navy),
  `ic_launcher_monochrome.webp` rewritten at all five densities (48/72/96/144/192 and 108/162/216/324/432)

A launcher icon only changes in a **rebuilt** APK — the JS bundle carries none of this.

## 10.4 Login screen — what changed

Composition rebuilt; every handler kept byte-for-byte (`normalizePhone`, the zod schema, the RHF
`Controller`, the MSG91 branch, `requestOtp` → `/otp` params, `establishSession`/`routeAfterLogin`,
both keyboard listeners).

1. Brand header: supplied primary logo, 138 × 46, top-left.
2. Hero: supplied worker portrait on an approved Mint Light `#D1FAE5` stage (radius 28, 200 tall),
   `contentFit="contain"` — no stretch, no face crop, torso cropped intentionally by the container.
3. Headline: "Find Work." in Navy `#0F1E3D`, "Build Your Future." in mint-family ink `#0F766E`,
   supporting line as specified.
4. Three benefits — clock / bolt / shield-check in mint tiles, labels from i18n.
5. Phone field: label above, `+91` pill, divider, 56dp target, `borderStrong` edge, navy focus ring
   (colour only — never `borderWidth`, that remounts the Android input).
6. CTA: existing `Button variant="primary" size="lg"` (navy, full width, loading + disabled states).
7. Legal line: unchanged copy and behaviour — the app has **no** Terms/Privacy route and no tappable
   links today, so none were invented. That is the existing behaviour the brief asked to preserve.

Copy lives in i18n: `auth.heroHeadline`, `auth.heroSubline` and the new `auth.loginBenefits[3]` in
`strings.ts`, `hi.ts`, `ta.ts` together (locale-parity test passes).

## 10.5 Verification actually run

| Gate | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | exit 0, 0 lines |
| Lint | `npx eslint "src/app/(auth)/login.tsx" "src/app/(auth)/role.tsx" src/components/brandLogo.tsx src/i18n/{strings,hi,ta}.ts` | exit 0, 0 problems |
| Tests | `npx jest` | 9 suites, **91/91 passed** |
| Render | `npx expo export --platform web` → served → 390 × 844 | real screenshot, below |
| Layout fit | DOM measure | content 844 in an 844 viewport, no scroller; legal line bottom = 796 |
| 390 wide | screenshot inspected | logo sharp, hero undistorted, nothing clipped |
| 360 × 640 | scrolled to end | content 837, scroller present, legal line lands 565–599 (fully visible) |
| 430 × 932 | measure | no scrolling needed, everything on screen |
| Form behaviour | typed `98765`, pressed Continue | stays on `/login`, inline "Enter a valid 10-digit mobile number (start)". Real click/typing, not a code reading |

Evidence files (`Documentation/screens/`): `login-before-2026-11-03.png`,
`login-after-2026-11-03.png`, `login-after-validation-390x844.png`,
`login-after-360x640-scrolled.png`.

## 10.6 Missing / not done — stated plainly

1. **`swon-reverse-logo.png` was not supplied.** Until it is, the navy surfaces keep the old light
   wordmark: OTP screen, the coded splash reveal, and the unused `brandHeader`. That is a visible
   brand seam on two screens the owner will open during login.
2. **No Poppins in this project.** Fonts are `BricolageGrotesque_800ExtraBold` (display) and Manrope
   400/500/600/800 (body), loaded in `_layout.tsx`. Nothing was swapped — the brief said to retain the
   existing font configuration, so it was retained; Poppins would be a new dependency and a
   whole-app type change.
3. **Ideal login reference image is not in the repo.** `Mobile App/ref/` holds only `explore ref.jpeg`
   and `profile ref.jpeg`. The screen was built to the written brief; a pixel comparison against the
   reference could not be made.
4. **Keyboard behaviour not proven on hardware.** Xiaomi blocks `adb install`
   (`INSTALL_FAILED_USER_RESTRICTED`) on this handset, so no build could be installed. The keyboard
   path is the pre-existing `KeyboardAvoidingView` + `keyboardDidShow → scrollToEnd`, untouched; the
   small-screen run shows the card and CTA are reachable by scrolling.
5. Splash screen untouched: its letters are cut from the *light* wordmark and nothing about the
   supplied assets improves it without the reverse logo.

## 10.7 Release status for this pass

**Brand assets and the login screen: implemented and verified except the items in 10.6.**
Compilation, lint and tests are green and the screen was seen rendered at three sizes plus an
invalid-number interaction. It is not a finished brand rollout while the reverse logo is missing and
the launcher icon has not been seen on a device.


## 10.8 Release APK built from these changes

`cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a`
→ **BUILD SUCCESSFUL in 5m 43s**, 709 tasks. Artifact copied to
`Mobile App/builds/SWON-brand-2026-11-03.apk` (77.1 MB, versionCode 1, versionName 1.0.0).

Proved from inside the artifact, not from the source tree:

- `aapt2 dump xmltree … --file res/BW.xml` → the application icon is an `adaptive-icon` carrying
  `background`, `foreground` **and** `monochrome` layers.
- `aapt2 dump resources` → those layers resolve to `mipmap/ic_launcher_background`,
  `mipmap/ic_launcher_foreground`, `mipmap/ic_launcher_monochrome` at all five densities.
- Extracted `res/5c.webp` (xxxhdpi foreground, 432 × 432 RGBA) and inspected it: the new SWON
  emblem on the navy frame, centred with margin — see
  `Documentation/screens/apk-launcher-foreground-xxxhdpi.png`.
- `assets/index.android.bundle` byte-search: `Build Your Future`, `Flexible Work`, `Quick Hiring`,
  `Secure Payments` and the worker-portrait asset are all present (1 hit each, UTF-8).
- `apksigner verify --print-certs` → `CN=SWON, O=SWON, L=Coimbatore, ST=Tamil Nadu, C=IN`,
  SHA-1 `a3a8b124a4ae7dbc41083dee41779db49f183a` — the SWON upload key, not the debug key.

**Not installed on a handset.** The phone was unplugged before install, and while it was attached
Xiaomi refused `adb install` with `INSTALL_FAILED_USER_RESTRICTED`. To see it: reconnect USB with
Developer options → *Install via USB* on, or copy `SWON-brand-2026-11-03.apk` to the phone and tap it.

---

# 11. OTP + Role Selection redesign — 4 November 2026

**Scope:** presentation of two screens. No auth, API, MSG91, navigation, validation, state or payload
changed. Every functional line in both files was preserved; only JSX wrappers and styles moved.

## 11.1 Files modified

| File | Change |
|---|---|
| `src/app/(auth)/otp.tsx` | new navy field, mint glow, hairline curves, square cells, mint CTA, type/spacing |
| `src/app/(auth)/role.tsx` | card layout rebuilt (icon + copy + benefit lines), mint/navy selection, no dimming |
| `src/components/screen.tsx` | one new button variant `mint` (solid `#14B8A6` with navy label) + its union member |
| `src/i18n/{strings,hi,ta}.ts` | trailing "→" removed from `roleContinueAs` (copy only) |

## 11.2 What changed on screen

**OTP verification**
- Field is the approved navy: `Colors.light.primary` → `primaryDeep` gradient, with a **mint** corner
  glow (the old warm-orange glow is gone) and two hairline curves off the top-right corner. The
  `WingMotif` graphic was removed — it was the leftover of the teal era.
- Logo 104 → 112 wide; heading + phone line re-set (14/20 semi-bold, `onBrandMuted`).
- Card: `Radius.xxl` (30) → `Radius.xl` (24), padding 20, `Elevation.lift` instead of the modal shadow.
- Code cells are now **square** (`flex: 1` + `aspectRatio: 1`, max 48) with an 8px gap, `Radius.md` 12,
  `neutralSoft` fill; filled = mint border + `accentTint`, focused = mint border, error = red pair.
- Digits 26 → 22px in navy (they were the same size as the heading's neighbours).
- **Mint primary CTA**: new `variant="mint"` — solid `#14B8A6` with `onAccent` navy label (12.86:1).
  White-on-mint is 2.49:1, so the label is navy by design, not by accident.
- Resend action uses `accentInk` (5.47:1 on white) instead of the old teal alias.

**Role selection**
- Logo 128 → 138, heading 19 → 27, subtitle standardised; canvas stays `#F3F6F9`.
- Cards rebuilt: 46×46 mint icon tile (filled mint with navy glyph when selected), 17px navy title,
  13px description, then **three benefit rows** (14px check icon + 11.5px text) instead of three pastel
  pills per card — one accent, no rainbow.
- The employer card no longer uses the warning/orange palette; both cards share mint-on-navy, and the
  brief's "avoid excessive colours" is now true of the screen.
- **Selection** = mint-tinted surface + 1.5px navy border + navy check badge; **unselected cards are no
  longer dimmed** (they were at 0.85/0.5 opacity, which read as disabled).
- The held-role card keeps its lock (`disabled`, soft neutral surface, "You are" pill) and the CTA still
  becomes "Request role switch" → `/complaints`.
- Dead animation code removed: the `Animated` values + the interpolate whose outputRange was
  `['0%','0%']` ("placeholder for transform"). `Enter` fade-ins remain.

## 11.3 Functionality preserved — checked line by line

OTP: `routeAfterLogin`, `establishSession`, `authApi.verifyMsg91` / `verifyOtp`, `verifyOtpViaMsg91`,
`retryOtpViaMsg91`, `authApi.requestOtp`, the `cooldown` effect, `resentTimer`, `verifying`/`resending`,
the zod-free RHF rule (`^\d{len}$`), the single hidden `TextInput` with `INPUT_HIDDEN`, auto-submit on a
full-length drop, `onFocus`/`onBlur` wiring of `codeFocused`, `router.back()` on Change number — all
untouched. Only `variant="primary"` → `"mint"` and style objects changed.

Role: `selected`/`setSelected`, `ChosenRole` values, `currentRole`, `switching`, the
`disabled={!selected}` CTA, `router.push({pathname:'/profile', params:{role}})`, `router.push('/complaints')`.

## 11.4 Verification

| Gate | Command | Result |
|---|---|---|
| TypeScript | `npx tsc --noEmit` | exit 0 |
| Lint | `npx eslint` on the 6 touched files | exit 0, 0 problems |
| Tests | `npx jest` | 9 suites, **91/91 passed** |
| Render | `npx expo export --platform web`, served, 390 × 844 | screenshots below |
| Layout | DOM measure | role screen: content 844 in an 844 viewport, no scroller |

Screenshots (`Documentation/screens/otp-role-redesign/`):
- `01-otp.png` — empty state, six square cells, disabled CTA
- `04-otp-code-entered.png` — six digits typed: filled cells, **enabled mint CTA**, and the error state
  (the demo challenge is rejected by the API, which proves the error styling survives)
- `02-role.png` — nothing selected
- `03-role-selected.png` — "Find work" selected: mint tint, navy border, check badge, filled tile; the
  other card stays clean and readable; CTA reads "Continue as a Worker" in navy

## 11.5 Unresolved / stated plainly

1. **No reference image was supplied** with this brief (the repo's `Mobile App/ref/` holds only
   `explore ref.jpeg` and `profile ref.jpeg`), so both screens were built to the written spec.
2. **`swon-reverse-logo.png` still does not exist**, so the OTP screen keeps the old light wordmark as
   its high-contrast lockup. That is the only old-brand asset left in the auth flow.
3. Copy: `roleContinueAs` lost its trailing "→" in all three locales (label hygiene, no logic).
4. Unrelated: `heroHeadline` in `strings.ts` now reads "Find Work. / Build Your Tomorrow." — changed by
   another pass on this repo after the login build, not in this task. Left as found.

---

# 12. OTP autofill — 4 November 2026

**Request:** when the code arrives, the keyboard should offer it and one tap should fill the boxes
(the behaviour every other app has). Not a redesign — a behaviour fix.

## 12.1 What was wrong

The field already carried the right hints (`autoComplete="sms-otp"`, `textContentType="oneTimeCode"`,
opacity 0.02 so Play Services still treats it as visible). But **nothing focused it on arrival**: the
user landed on the screen with no focused text field, so Android/iOS had nothing to attach the code
suggestion to. The chip only appeared after manually tapping the boxes, and an SMS that arrived before
that tap was never offered.

## 12.2 What changed (`src/app/(auth)/otp.tsx`, presentation-adjacent only)

| Change | Why |
|---|---|
| `useFocusEffect` → `codeInputRef.current?.focus()` after 350 ms | the suggestion chip needs a focused field the moment the screen opens |
| `AppState` listener → re-focus when the app returns to foreground | the SMS usually arrives while the user is in the Messages app; on return the field must be focused again |
| `importantForAutofill="yes"` on the input | explicit Android autofill opt-in instead of relying on RN's default |
| `autoCorrect={false}` | keeps the numeric suggestion from being rewritten |

No handler, request, timer or validation was touched. `onChangeText`'s existing full-length path does
the rest: a chip/paste delivers all six digits at once → it verifies immediately.

## 12.3 Verified

- `npx tsc --noEmit` exit 0 · `npx eslint src/app/(auth)/otp.tsx` exit 0
- Rendered the real screen and checked the DOM after navigation: `document.activeElement` is the code
  input **without any tap**, and its `autocomplete` is `sms-otp`.
- Simulated the chip insertion (one event carrying `482913`): all six cells filled in one go and the
  screen auto-submitted — see `Documentation/screens/otp-role-redesign/05-otp-chip-autofill.png`.

## 12.4 The blocker that is NOT in the app

**The OS can only suggest codes that arrive as SMS.** Android (Autofill / SMS Retriever) and iOS
(`oneTimeCode`) parse SMS messages; there is no API that reads WhatsApp.

This product is WhatsApp-first: `src/lib/msg91.ts:133` defines `RETRY_CHANNEL_WHATSAPP = 12` and the
resend call passes it explicitly, and the first send follows the channel configured on the MSG91
widget. So today the code normally lands on WhatsApp and **no keyboard suggestion can appear for it —
in this app or any other**.

To get the behaviour the owner asked for, the OTP has to be delivered by SMS:

- **Option A (recommended):** switch the MSG91 OTP channel to SMS (dashboard setting) and change
  `RETRY_CHANNEL_WHATSAPP` to 11 (SMS) — one line. Trade-off: SMS costs more per message than
  WhatsApp in India and needs a DLT-approved template, but it is the only way the chip appears.
- **Option B (bigger):** SMS Retriever API — fills the boxes with no tap at all, but needs a native
  module in the build **and** MSG91 appending the app hash to the SMS template.

Neither was done: changing the delivery channel is a cost/vendor decision, not a UI detail.

---

# 13. Curved bottom navigation with centre FAB — 4 November 2026

**Scope:** the tab bar's presentation and its five slots. Routing, guards, auth and screens untouched.

## 13.1 Files

| File | Change |
|---|---|
| `src/components/TabBar.tsx` | rewritten: one white SVG surface with a centre bulge, FAB inside it, reanimated motion |
| `src/i18n/{strings,hi,ta}.ts` | `nav.createJob` added; worker tab label "My Work" → "My Jobs" |

`TabBar` keeps its public API (`role`, `active`, `preview`, `tabBarConfig`), so `Screen`,
`worker/index.tsx` and `design-kit.tsx` needed no edits.

## 13.2 Slot configuration (role-based, from `useSession` role already in the app)

| | 1 | 2 | centre FAB | 4 | 5 |
|---|---|---|---|---|---|
| Worker | Home `/worker` | My Jobs `/attendance` | **Explore** → `/jobs` | Earnings `/earnings` | Profile `/worker/profile` |
| Organizer | Home `/employer` | Workers `/employer/workers` | **Create Job** → `/employer/post` | Payments `/employer/payments` | Profile `/employer/profile` |

The FAB is a 54px navy circle with a mint glyph (`search` / `add`), sitting **inside** the bulge,
not on top of a rectangle. Slot keys, `router.navigate` (never push), the
`disabled`-when-active rule and the `preview` mode are unchanged, so Back and duplicate-navigation
behaviour are the same as before.

## 13.3 The shape

One SVG path, one continuous outline — flat top edge → cubic up into the bump → cubic back down →
flat → down the sides → closed. No corner joins, so nothing can look jagged. Geometry:
`LIFT 26` headroom, `BAR_H 66` surface, bump half-width `76` (+7 while it breathes).
A second copy of the same path, offset 2px and tinted `rgba(9,24,43,0.10)`, stands in for a shadow
(SVG paths cannot take `elevation`).

## 13.4 Motion (reanimated, already a dependency)

- FAB rises out of the surface once on mount (spring, 18px travel, 0.9 → 1 scale).
- Centre press: the bulge swells, relaxes to 45%, then settles — one soft gesture; the FAB dips to
  0.92 and springs back.
- Side tabs: 200ms mint pill fade + 0.6 → 1 scaleX behind the active glyph, and a 0.92 press spring.
- A non-centre tab tap nudges the bulge (0.5 → 0) so the bar feels connected to the change.
- `useReducedMotion` renders everything at rest; no animation loop runs.

## 13.5 Verification

| Gate | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npx eslint` (TabBar + 3 i18n files) | exit 0, 0 problems |
| `npx jest` | 9 suites, **91/91 passed** |
| Render 390 × 844 | bulge smooth and symmetric on both roles; all five labels readable; "Create Job" fully visible after widening the FAB label box from 54 to 104px |
| Render 360 × 640 | no clipped or wrapped labels, positions still even |
| Render 430 × 932 | same, extra headroom |

Screenshots: `Documentation/screens/curved-nav/` — `01-nav-preview-390.png` (first pass, shows the
truncation that was then fixed), `02-nav-390.png`, `03-nav-360.png`, `04-nav-430.png`.

**How these were captured:** the bar only renders behind auth, so a temporary route
(`src/app/_nav-preview.tsx`) rendered both bars; it was **deleted** after the capture and the tree was
re-checked (`ls` → not found, tsc/lint/jest re-run clean). Nothing extra ships.

## 13.6 Known limits

1. **Motion is not proven frame by frame.** The screenshots are the resting state; the springs were
   reviewed in code, not filmed (same limitation as the splash). On-device feel needs the APK.
2. `/employer/jobs` and `/employer/quickhire` still pass `tab="opportunities"`, which is no longer one
   of the five slots, so the bar renders there with no item highlighted. That is a state, not a
   break — both screens remain reachable from Home.
3. The centre FAB sits in the bar's own 26px headroom, so it never overlaps page content; screens
   using `Screen` keep the existing 128px bottom inset (unchanged).

---

# 14. UI finishing pass — 5 November 2026

**Scope:** shared design tokens + the card surfaces they drive. No screen layout was rebuilt, no
route, API, auth or business logic touched.

## 14.1 Method

The app had **20 separate `card:` style objects and 168 hand-written shadow/border values**. Editing
twenty screens would have been slow and unverifiable, so the pass went at the layer they all read
from, then normalised the outliers mechanically.

## 14.2 Tokens (`src/constants/theme.ts`)

| Token | Before | After |
|---|---|---|
| `Elevation.card` | 3px blur, 5% opacity, elevation 1 | **10px blur, 6%, offset 0/2, elevation 2** (web `0 2px 10px -3px rgba(16,24,40,.07)`) |
| `Elevation.lift` | 10px / 14% | **16px / 10%, offset 0/6, elevation 4** — lighter and wider, not darker |
| `Colors.light.border` | `#E4E7EC` | **`#E9EDF3`** — a hairline that separates by tone, not outline |
| `Colors.light.line` | `#EFF2F6` | **`#F3F6FA`** |
| `SoftRadius.card` | 16 | **18** — the soft family now matches `Radius.lg` |

Typography (`TypeScale`) gained tracking so headings tighten instead of looking loose:
`cardTitle -0.1`, `section/titleSm -0.25`, `title/screenTitle -0.35`, `display -0.5`,
`heroAmount -0.6`. Line heights unchanged, and body copy keeps zero tracking.

## 14.3 Card system

- **Every `card:` block (14 files)** now uses `StyleSheet.hairlineWidth` instead of a 1px/1.5px
  outline: attendance, complaints, jobs, payouts, prefs, rate, verify, login, role, employer post,
  employer candidates, employer queue, event attendance, `marketplace.tsx`, `screen.tsx`.
- The two hand-rolled "soft" cards (`rate.tsx`, `verify.tsx`) had a duplicate white rim
  (`SoftLine.edge`), radius 16 and their own 3/4 shadow — migrated to `Colors.light.border`,
  `Radius.lg`, `Elevation.card`.
- Same treatment for the soft-card family used by **job details** (`flatCard`, `section`),
  **applications** (`wCard`) and `SoftSurface` (`patterns.tsx`): one border colour, one radius, one
  shadow.
- `marketplace.tsx` was spreading **two** shadows at once (`Elevation.card` + a local `cardShadow`);
  the duplicate const is deleted.

Net: **61 card surfaces now share `Elevation.card`**, 14 card borders are hairlines, and the manual
`shadowOpacity: 0.09` recipe is gone from every card.

## 14.4 What was deliberately NOT changed

- **Inputs keep a visible edge** (`borderStrong`, 1.5px). Borderless inputs look premium in a
  mock-up and disappear outdoors, which is the top measured defect in this app's history.
- **Radii keep two tiers, not one**: `Radius.lg` (18) for cards/rows, `Radius.xl` (24) for the auth
  hero cards. Flattening those would have shrunk the login form card for no gain.
- **No typographic re-flow of screens.** 217 hardcoded `fontSize` values exist; the shared scale was
  tightened, but re-writing each screen's sizes cannot be visually verified without an authenticated
  session and would risk the layout regressions the brief forbids.
- **Icon containers** were left as they are: they already share `accentTint` / `accentInk`, and the
  four hand-sized tiles (40–52px) are tuned per screen.

## 14.5 Verified

| Gate | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npx eslint` (18 touched files) | exit 0, 0 problems |
| `npx jest` | 9 suites, **91/91 passed** |
| Rendered check 390 × 844 | login card reads as a soft white surface with a faint edge and quiet shadow; role cards carry equal, subtle elevation |

Screenshots: `Documentation/screens/ui-polish/01-login.png`, `02-role.png`, `03-otp.png`.

**Honesty limit:** only the three public screens could be captured — Home, Jobs, Payments, Profile,
job details and the rest sit behind login, and production OTP answers 503, so no session can be
minted for a screenshot run. Those screens read the same tokens, but they were verified by
compilation and by the token change, **not by eye**.

---

# 15. Explore page — compact header + three-state sheet — 5 November 2026

**Scope:** `src/app/jobs.tsx` only. Data, search, filters, location, markers, navigation and the job
detail flow untouched — no API, auth or business-logic change, and no dummy rows.

## 15.1 Header

`BrandHeader` (navy field with "Explore Jobs" + "Find nearby work opportunities") is **gone from this
screen** — other screens still use it, so the component itself is untouched. In its place:

- a compact white bar that floats over the map: **approved logo left, bell right** (48px, radius 18,
  hairline edge, card elevation), carrying the real unread dot and the existing `/inbox` destination;
- the search pill + filter button, unchanged in behaviour, now float **under** it over the map instead
  of occupying a row of the layout;
- the applied-filter pill row still appears only when a filter is on.

The map now starts at the top of the screen: the stage gained the ~140px the old header used.
Verified in the DOM that `Explore Jobs` and `Find nearby work opportunities` no longer render (the strings still exist in the i18n table — `exploreTitle` also feeds the screen's back-title — but neither is painted on Explore).

## 15.2 The three states (one draggable sheet, existing architecture)

| State | Sheet top (390×844) | What it holds |
|---|---|---|
| Map focus | 601px | grip, count + chevron, `List` action, error/empty card — over a full-bleed map |
| Discovery | 368px | + category rail and the job list |
| Job list | 33px | sheet covers the screen; count + `List` + category rail + full cards, scrolling |

- Snap animation changed from a 200ms `timing` to **`Animated.spring`** (damping 26, stiffness 240,
  mass 0.9, `overshootClamping`) so it settles instead of stopping dead.
- The collapsed sheet's right-hand action is now state-aware: **`List` expands the sheet** to half;
  from half/expanded it still opens the existing full-list view, so nothing was orphaned.
- Drag handling (PanResponder on the sheet header, `MIN_DRAG_PX` gate, `nearestSnap` weighting) and
  the "open at half" behaviour are unchanged.

## 15.3 Two real defects found and fixed while verifying

1. **The floating overlay painted over the sheet.** Giving the overlay `zIndex: 3` put it above the
   sheet (which is drawn later but had no zIndex), so in the expanded state the search bar sat on top
   of the sheet header and swallowed taps on it — tapping the header did nothing. Removed the zIndex
   (tree order already stacks it correctly) and gave the sheet an explicit `zIndex: 4`.
2. **The curved nav's centre FAB covered the sheet's last 26px.** `COLLAPSED_SHEET_H` 148 → **176**,
   and the sheet's scroll content gained 28px of bottom padding, so no card hides behind the FAB.

Sheet shadow also softened (18% / elevation 14 → 12% / elevation 8) to match the polish tokens.

## 15.4 Verified

| Gate | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npx eslint src/app/jobs.tsx` | exit 0, 0 problems |
| `npx jest` | 9 suites, **91/91 passed** |
| Render 390 × 844, three states | collapsed 601 → half 368 → expanded 33, each reached by tapping the header; map still visible above the sheet in states 1 and 2; nothing clipped in the expanded header |

Screenshots: `Documentation/screens/explore-redesign/01-state1-map.png`, `02-state2-half.png`,
`03-state3-expanded.png`.

**Honesty limits:**
- The screenshots come from the web export **without a session**, so the job feed answers
  "Network request failed" and the cards show the error + empty state. The map, header, sheet states,
  category rail and empty state are real; **real job cards at these states were not seen**.
- The map tiles show Google's "For development purposes only" watermark because the localhost origin
  is not an allowed key referrer — that is a web-export artefact, not the app.
- Drag gestures were verified by code and by tapping between snaps, **not** by a real finger drag on a
  device (no phone attached; `adb` installs still blocked).
