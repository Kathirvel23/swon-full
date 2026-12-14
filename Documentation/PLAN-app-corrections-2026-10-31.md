# Plan — five app corrections (2026-10-31)

Written before any code. Nothing implemented yet. Grounded in the current files.
Each task: what changes for the user, the files involved, the risk, and what I need from you.

## Task 1 — Switch role must not offer the role you already have

Today: `worker/profile.tsx:484` renders a "Switch role" action; nothing stops a worker from picking
"worker" again, and the picker shows both options.

Change: the picker shows the current role disabled (greyed, ticked, "You are a worker") and only the
other role selectable. Same for an employer. If switching is not actually supported by the backend —
and it is not (one role per account, no self-service change) — then the honest control is not a picker
at all: "Want to hire too? Contact support" and no role list.

Risk: none to data; it is a UI gate. Effort: small.
Need from you: keep "Switch role" as a disabled current-role + other-role picker, or replace it with
"Contact support to change role"? I recommend the second, because the backend refuses the switch anyway.

## Task 2 — Verification badge in the dashboard header

Today the hero's third line reads "Signed in as Worker" — developer copy in the most visible spot.

Change: replace it with a badge: **Verified worker** (green), **Verified hirer** (green), or
**Verification pending** (amber), driven by the real KYC status from `/kyc` (not a guess).
Tapping it opens the KYC screen when not verified.

Files: `worker/index.tsx` hero, employer home hero, one shared `VerificationBadge` component,
`api/kyc.ts` already exposes the status. Risk: none; it shows only what the server says.
Effort: small. Need from you: nothing.

## Task 3 — Wallet card above Recommended, and it should look like money

Today "This week" sits below the Recommended rail: the money is off-screen when a worker opens the app.

Change: move it up (directly under the offers strip), rename the section to **Wallet**, and restyle:
one card carrying (1) this week's approved amount as the hero number, (2) "waiting for approval" and
"paid so far" as two small figures, (3) the 7-day chart as a quiet strip, (4) a chevron to Earnings.
Read-only — no withdrawal button, because payouts are not wired.

Files: `worker/index.tsx` (order + new card), i18n en/hi/ta for "Wallet", "Waiting for approval",
"Paid so far". Risk: layout only. Effort: medium (mostly design).
Need from you: confirm "Wallet" wording (or "My money" / "Earnings"), and whether you want the
"waiting for approval" figure — it is real data and it is the number a worker chases.

## Task 4 — One-page worker sign-up, with an age rule and a real area list

Today the worker sign-up is three steps (Info → Skills → Work Type) and asks for bio and work type,
but not age or email. Coimbatore/Tiruppur are the only areas, because only 25 areas are seeded.

4a. Single page: full name, date of birth, email (optional), bio (optional), skills, area. No steps,
    no work-type picker.
4b. Date of birth with a hard 18+ rule — enforced on the phone AND on the server (the server is the
    one that must refuse; a phone-only check is bypassable). This needs a new column
    (`worker_profile.date_of_birth`) + a migration + validation.
4c. Skills: show a shortlist of the main trades instead of the full catalogue, with "see all" if wanted.
4d. Area: replace the work-type block with the area picker, fix "use my current location", and show
    cities across Tamil Nadu, not two.

Why "current location" does nothing today: the permission is granted, but the detected place is then
matched against the 25 seeded areas — Coimbatore/Tiruppur only — so a match usually fails and the
field stays empty. Two things to fix: match by nearest area within a radius instead of exact name,
and seed more cities.

Effort: the largest of the five (backend column + migration + API + one rebuilt screen + area data).
Risk: the migration is additive (new nullable column) — safe; the 18+ rule only applies to new sign-ups.
Need from you:
 - the city list (my proposal: Chennai, Coimbatore, Madurai, Trichy, Salem, Tiruppur, Erode, Vellore,
   Thoothukudi, Dindigul, Karur, Hosur, Thanjavur, Nagercoil, Cuddalore — with 6–10 areas each),
 - whether email must be verified or is just contact info,
 - whether existing accounts without a date of birth must be asked on next open.

## Task 5 — Slow the splash down

Today the whole reveal runs ~1.95s (pop 0.24s, spin 0.7s, letters 0.4s each, then a 1.75s gate).
On a fast phone it reads as a flash.

Change: stretch the beats — pop 0.36s, spin 1.0s, letters 0.55s, tagline at 1.5s, gate at 2.4s —
about 2.6s end to end, and keep the reduced-motion path instant.
Effort: small (timing constants only). Risk: none, but 2.6s is close to the point where a returning
user feels held; I would not go past 2.8s.

## Order of work and why
1. Task 1 and 5 (smallest, zero risk) — then Task 2 (badge), then Task 3 (wallet), then Task 4,
   which is the only one that touches the database.
2. Task 4's migration is additive and same-day reversible; the app build comes after all five so you
   get one APK, not five.

## How I will verify each one (no guessing)
- tsc 0, lint 0, jest green for every change.
- Task 1/2/3/4: a real rendered screen at phone size, with a verified account, a pending account and an
  unverified one, so the badge and the disabled role can be seen in all three states.
- Task 4: create a worker with a birth date under 18 and show the server refusing it; then one over 18
  succeeding; then "use my location" inside Coimbatore resolving to an area.
- Task 5: stopwatch from cold start on the built APK, plus the frame timings from the animation.
- One APK at the end, installed on your phone for the final look.

## Decisions I need before starting
1. Task 1: disabled picker, or "contact support"?
2. Task 3: "Wallet" or another word, and include "waiting for approval"?
3. Task 4: the city list, email verification yes/no, and whether existing users must supply a birth
   date on next open.
