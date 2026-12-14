# SWON app — UI/UX problem list (10 Dec 2026)

Scope: every finding below was read out of the app source (`Mobile App/src`) and the
production server; nothing here is a guess about "how apps usually are". Each item has
the file/line that causes it. No fixes applied yet — this is the list you asked for.

Severity: P0 = blocks a client demo · P1 = obviously cheap-looking, client will notice ·
P2 = polish · P3 = nit.

---

## 1. Motion — "the app feels stiff"

| # | Sev | What you see | Cause | Fix |
|---|-----|--------------|-------|-----|
| 1 | P1 | Switching any screen is a flat cross-fade, no depth, no sense of travel | Every route is `animation: 'fade'`, `gestureEnabled: false`, 270 ms (`app/_layout.tsx:111-121`, `worker/_layout.tsx:14`, `employer/_layout.tsx:14`) | Use `slide_from_right` for push, `fade` only for tabs, and enable the back-swipe gesture |
| 2 | P1 | Only one page felt alive (worker home); everything else is flat | The worker home is the only screen with internal entrance animation; every other screen mounts fully-formed | Add one shared entrance primitive (fade + 8 px rise, staggered 40 ms) used by screen cards |
| 3 | P1 | Tapping things gives no physical feedback | `expo-haptics` is **not installed** (`package.json`) — no tap/impact feedback anywhere | Add haptics: light on tab/chip, medium on confirm actions |
| 4 | P2 | The bottom tab bar is the only polished part — inconsistent | `TabBar.tsx` has a spring pill + press scale; no other component does | Match the rest of the app to the tab bar, not the other way round |
| 5 | P2 | Buttons go flat when pressed; no spring | Press feedback is a `pressed` style swap only (e.g. `jobs.tsx:820`) | Shared `Pressable` with scale 0.97 spring, 120 ms |
| 6 | P2 | Lists appear all at once | No entering/stagger animation on list rows or cards | `FadeInDown` stagger, 40 ms, cap 6 per screen |

## 2. Modals — "worse than a basic template"

| # | Sev | What you see | Cause | Fix |
|---|-----|--------------|-------|-----|
| 7 | P0 | Sheets look plain, slide in from the bottom with no easing, and the backdrop just snaps | `Sheet` = RN `<Modal animationType="slide">`, plain scrim (`components/feedback.tsx:29-42,180-198`) | Reanimated sheet: spring translateY, backdrop fade, drag-to-dismiss |
| 8 | P1 | Long sheets run off the screen, buttons hidden | `styles.sheet` has **no maxHeight and no ScrollView** (`feedback.tsx:188-198`) | `maxHeight: 88%` + internal ScrollView |
| 9 | P1 | Sheet content sits under the home indicator | `paddingBottom: Spacing.four` fixed, no safe-area inset (`feedback.tsx:197`) | `useSafeAreaInsets().bottom + 16` |
| 10 | P1 | Confirmation dialogs are full-width sheets, not dialogs | Same component used for yes/no (`Sheet` everywhere) | Add a compact `Dialog` (centred card, two buttons) for confirmations |
| 11 | P2 | Filter panel jumps open | `explore-filters.tsx` uses the same Modal path | Same sheet rework |

## 3. Keyboard — "what I type disappears under the keyboard"

| # | Sev | What you see | Cause | Fix |
|---|-----|--------------|-------|-----|
| 12 | P0 | Typing in the skills search / area search / job form hides the field | `KeyboardAvoidingView` exists **only** in `(auth)/login.tsx` and `(auth)/otp.tsx`. No other screen has it | Wrap every input screen in `KeyboardAvoidingView` (`behavior: padding` on Android with status-bar offset) |
| 13 | P0 | Tapping a suggestion while the keyboard is open dismisses the keyboard instead of selecting | No `keyboardShouldPersistTaps="handled"` on the scroll containers | Add it to every ScrollView/FlatList that holds inputs or suggestions |
| 14 | P2 | No "next/done" chaining between fields | Inputs don't set `returnKeyType`/`onSubmitEditing` | Chain fields, dismiss on last |

## 4. Explore map — "congested, two current-location things"

| # | Sev | What you see | Cause | Fix |
|---|-----|--------------|-------|-----|
| 15 | P0 | Two location affordances: a "Current location" chip **and** a recenter button | Chip is a label (`jobs.tsx:850-870`, `pointerEvents="none"`) that looks like a button; the button is the real control (`jobs.tsx:834-847`) | Delete the chip; keep one recenter FAB |
| 16 | P1 | Recenter sits jammed under the filter button | It renders in a second row directly after `styles.controls` with no gap (`jobs.tsx:836`, style `mapControlRow` has only `paddingHorizontal`) | Move it to the bottom-right of the map, 16 px above the sheet, with `bottom` driven by the sheet offset |
| 17 | P1 | Header feels crowded: search pill (48 px) + filter button + pills + banner all on the map | `styles.controls`, `ActiveFilterPills inline`, elevated surfaces stacked (`jobs.tsx:791-832`) | Collapse to one row; move active filters into the sheet header as a count |
| 18 | P2 | Recenter disappears when the sheet is expanded | `snap === 'expanded' ? null` (`jobs.tsx:835`) | Keep it, move it up |

## 5. Role selection / skills — "three-by-three, twice"

| # | Sev | What you see | Cause | Fix |
|---|-----|--------------|-------|-----|
| 19 | P1 | The same skills appear twice: a 3-per-row shortlist, then the full catalogue in groups after "see all" | `quickSkills` (shortlist + selected) renders, then `workerSkillGroups` renders the whole catalogue — same chips twice (`(auth)/profile.tsx:382-408`) | One list only: categories collapsed, with a search field; selected chips pinned at the top |
| 20 | P1 | Grid looks uneven, rows of 3 then 2 | Chips are variable-width `flexWrap` (`profile.tsx:709-712`) | Fixed-width chips (3 per row) or a tidy wrap with equal gaps |
| 21 | P2 | "2/3" counter doesn't stop a 4th pick | Server caps at 3, UI doesn't disable the rest | Disable unselected chips at 3, with a hint |
| 22 | P2 | Whole onboarding is one long scroll with no sense of progress | `(auth)/profile.tsx` single step card | Sticky step dots (1 Identity · 2 Skills · 3 Area) |

## 6. Profile progress + photo upload

| # | Sev | What you see | Cause | Fix |
|---|-----|--------------|-------|-----|
| 23 | P0 | Pick a photo from the gallery → "No internet connection", though the phone is online | Two faults: (a) the API vhost has **no `client_max_body_size`**, so nginx uses the 1 MB default while the backend accepts 5 MB — a normal camera photo is 2-4 MB; (b) any transport failure is labelled offline (`api/client.ts:150-155`, `lib/errorCopy.ts:122`). nginx logs show **no** `/me/photo` request from your phone, so the upload dies before the server sees it | Set `client_max_body_size 12m` on the api vhost, pre-check size client-side, and show "Photo is too large (max 5 MB)" instead of "no internet" |
| 24 | P1 | Progress bar doesn't move after adding the photo / documents | `profileCompletePct` is server-computed from profile fields only (`Backend/src/profiles/completeness.ts`, `profiles.service.ts:356-382`); photo/KYC carry little or no weight | Decide the weights, include photo + KYC, and re-fetch `me` after each save so the bar animates |
| 25 | P2 | Bar jumps instead of filling | Value is not animated | Animate width 400 ms `MotionEasing.out` |

## 7. Copy and error handling

| # | Sev | What you see | Cause | Fix |
|---|-----|--------------|-------|-----|
| 26 | P1 | "No internet connection" for things that are not the internet (413, timeout, failed refresh) | `kind: 'network'` is used for all three (`client.ts:150,172,275`; `errorCopy.ts:122`) | Separate kinds: `offline`, `timeout`, `too_large`, `session` |
| 27 | P2 | 413 shows the generic "Something went wrong" | `kindForStatus` has no 413 branch (`client.ts:50-58`) | Explicit 413 → "That file is too large" |
| 28 | P2 | Photo permission denial says "photo upload failed" | `(worker)/profile.tsx:298-301` | "Allow gallery access in Settings to add a photo" |

## 8. Build and delivery (not UI, but it will waste your testing time)

| # | Sev | Issue |
|---|-----|-------|
| 29 | P0 | The APK on the site is the **7 Dec** build; the newest (8 Dec, v1.0.1) never left your PC, and `swon.in/downloads/swon-android.apk` returns **404** (nginx serves the PHP site, not the landing folder). Whatever you are testing on your phone may be an older build than the code |

---

## Suggested order of work

1. Keyboard (12, 13) — it makes every form feel broken.
2. Photo upload (23, 29) — decide which APK you are testing first.
3. Motion foundation (1, 2, 3, 5) + one shared entrance primitive.
4. Sheets/dialogs (7, 8, 9, 10).
5. Explore map (15, 16, 17).
6. Skills/role screen (19, 20, 21, 22).
7. Progress bar (24, 25) and copy (26, 27, 28).

Estimated effort if done in this order: 3 focused passes, roughly a day of work, no new
modules — all edits inside existing screens and `components/`.
