# Fix plan — SWON app UI/UX (from problem-list.md, 10 Dec 2026)

Rule for the whole plan: **no new modules, no redesign**. Every change lands inside the
screens and `components/` that already exist. Each gate ends with something you can see
on your own phone, and nothing moves to the next gate until you say it looks right.

The app is a native build, so any JS change reaches your phone only through a new APK.
That is why the work is batched: **one rebuild at the end of Gate 4**, not one per fix.

---

## Gate 0 — Make the app testable (prerequisite, ~45 min)

Nothing else can be verified until you can log in. OTP currently fails at MSG91 (503).

- Fix MSG91 send on production (DLT template / config), **or** temporarily allow a
  fixed test code for your number only, as an env flag (`OTP_TEST_PHONES`), removed
  before launch.
- Confirm: request an OTP on your phone, receive the SMS, log in, land on the role screen.

Deliverable: you are inside the app on your own phone with your own number.

---

## Gate 1 — Server-side fixes, no rebuild needed (~40 min)

These are the two items that cost nothing to fix and remove the worst confusion.

| Fix | What changes | Files |
|---|---|---|
| Upload size cap (#4/23) | API accepts photos up to 12 MB (backend already allows 5 MB; nginx was defaulting to 1 MB) | nginx `sites-enabled/swon-api`: `client_max_body_size 12m` + reload |
| Real error copy (#26,27,28) | "Photo is too large (max 5 MB)" instead of "No internet"; timeout and expired session get their own sentences; permission denial says "Allow gallery access in Settings" | `src/api/client.ts` (413 branch, separate kinds), `src/lib/errorCopy.ts` |
| Correct APK on the site (#29) | `swon.in/downloads/swon-android.apk` returns 200 with the 8 Dec build; landing page served | nginx location `/downloads/ → /var/www/swon-landing/downloads/`, upload the APK |

Verify: `curl -I` returns 200 + correct size; upload a 3 MB photo → the server answers
401/200, not 413; wrong-size file shows the new sentence.

---

## Gate 2 — "Feels alive" + "typing works" (~3 h)

The two things you noticed first: stiffness and the keyboard.

### 2A Keyboard (items #1, #2, #14)
- One keyboard-aware wrapper added to `components/screen.tsx` (KeyboardAvoidingView +
  `keyboardShouldPersistTaps="handled"` + `automaticallyAdjustKeyboardInsets`).
- Applied to every input screen: role/profile, skills + area pickers
  (`MultiSelectField`, `AreaSearch`), post-a-job, complaint, rate, invite, attendance
  notes, inbox.
- Suggestion lists get a sticky search field that stays above the keyboard; tapping a
  suggestion keeps the keyboard open.
- Return key chains field → field, "done" closes the keyboard.

### 2B Motion (items #6, #7, #8, #9, #10, #18)
- Navigation: pushed screens slide in from the right (270 ms, `MotionEasing.out`),
  back-swipe enabled; tabs stay on fade.
- One shared entrance: cards rise 8 px + fade, staggered 40 ms, max 6 per screen — used
  on jobs, applications, earnings, complaints, inbox, employer lists.
- Shared `Pressable` with a 0.97 spring on press, replacing the colour-only feedback.
- Haptics: light tap on tab/chip/row, medium on confirm actions (`expo-haptics` added —
  this is the only new dependency, and it is why the rebuild happens).
- Lists no longer pop in whole.

Verify on your phone: open 5 screens, feel the slide; type in three forms with the
keyboard up; every tap gives a small tick.

---

## Gate 3 — Modals, explore map, skills screen, progress bar (~4 h)

| Area | Items | What changes |
|---|---|---|
| Sheets & dialogs | #3, #11, #17, #25 | Rebuilt `Sheet`: spring slide-up, fading backdrop, drag-down to dismiss, max 88% height with internal scroll, safe-area bottom. New compact `Dialog` (centred card, two buttons) for every yes/no confirmation |
| Explore map | #11, #12, #13 | Delete the fake "Current location" chip; keep one recenter button; move it to the bottom-right, 16 px above the sheet, and keep it visible when the sheet is expanded; collapse the header to one row (search + filter), move active filters into the sheet header as a count |
| Skills / role screen | #14, #15, #19, #20 | One list only: categories collapsed, search field, selected skills pinned at the top; equal-width chips, 3 per row; 4th pick disabled with a hint; step dots (Identity · Skills · Area) |
| Profile progress | #16, #21 | Percentage includes photo + KYC and is recomputed after each save; bar animates the fill (400 ms) |

Verify: open each sheet, drag it down, rotate to a long one; explore with the sheet
collapsed/half/expanded; pick skills; add photo and watch the bar move.

---

## Gate 4 — Rebuild, install, and prove it (~1 h + your testing)

- Bump to v1.0.2 (versionCode 3), build the release APK.
- Install on your phone from the PC (not from the website) and run the 15-minute smoke:
  login → role screen → skills → photo → explore → job detail → apply → attendance →
  earnings → complaint → switch role.
- Only after it passes: upload the APK to the download page and confirm
  `https://swon.in/downloads/swon-android.apk` = the file you tested (size + date).
- Backup: the previous APK and the previous web root stay on the server until you sign off.

---

## Order and cost

| Gate | Time | Needs rebuild | Blocked by |
|---|---|---|---|
| 0 Testable login | 45 min | no | MSG91 / your decision on test OTP |
| 1 Server + copy + APK link | 40 min | no | — |
| 2 Keyboard + motion | 3 h | yes (at Gate 4) | Gate 0 to feel it on device |
| 3 Modals + map + skills + bar | 4 h | yes (at Gate 4) | — |
| 4 Build, install, smoke | 1 h | — | 1-3 done |

Total roughly **9–10 hours** of work across those gates, one APK rebuild, no database
changes, no new screens.

## What I need from you

1. Gate 0 decision: fix MSG91 properly, or the temporary test-code flag for your number?
2. The phone you will test on (the app must be the one I build at Gate 4 — the current
   APK on the site is the 7 Dec build).
3. Approval per gate: I stop at the end of each gate and show you the result before
   starting the next.

## What this plan deliberately does not do

- No new design direction, no new colours, no new information architecture.
- No changes to money, KYC, attendance or matching logic — UI only, except the upload
  size limit and the error wording.
- No new third-party UI libraries apart from haptics.
