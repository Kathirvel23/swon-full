# Switch role / conversion — current-state audit

Date: 2026-11-28
Scope: worker and employer profile → "Switch role" → role screen → "Request role switch".
Method: read the current source, then drove the real web export against the mock-API
harness (headless Chrome) as both a worker and an employer.

Screenshots in this folder:

| File | What it shows |
| --- | --- |
| `01-worker-home.png` | Worker home after sign-in |
| `02-worker-profile-top.png` | Worker profile, top |
| `03-worker-profile-switch-role.png` | Worker profile, "Switch role — Currently: Worker" row |
| `04-role-worker-held.png` | Role screen for a worker (worker card locked, CTA disabled) |
| `05-role-worker-select-employer.png` | Same screen with "Hire workers" selected, CTA enabled |
| `07-employer-home.png` | Employer home after sign-in |
| `08-employer-profile-top.png` | Employer profile, top |
| `09-employer-profile-bottom.png` | Employer profile, bottom (Account + Sessions) |

## 1. Flow as it exists today

```
Worker profile
  └─ row "Switch role"  (sub: "Currently: Worker")
       └─ /role   (role picker, onboarding screen reused)
            ├─ held card locked, labelled "You are"
            ├─ other card selectable
            └─ CTA "Request role switch"
                 └─ /complaints        ← generic complaint list
```

- There is **no "why do you want to switch?" popup**. `role.tsx` never opens a
  sheet/modal; the repo has a reusable bottom `Sheet` (`src/components/feedback.tsx`)
  but the role screen does not use it.
- There is **no conversion screen**. The CTA has no form, no target-role payload and
  no confirmation step. It calls `router.push('/complaints')`
  (`Mobile App/src/app/(auth)/role.tsx:180-182`).
- The **employer profile has no "Switch role" row at all**. Its Account section is
  Business verification, Company profile, Payment records, Notifications; the
  Sessions block only has "Signed in as Employer" + "Log out" + "Back".
- The backend has **no role-change/conversion endpoint**. `POST /me/onboarding`
  refuses any account that already has a role or profile
  (`Backend/src/profiles/profiles.service.ts:124-126`, `STATE_INVALID`), and
  `PATCH /me` only edits profile fields. So today there is nothing the app could
  submit a switch request to.

## 2. Direction check

### Worker → Employer
- Entry point: **works** (profile row is present and routes to `/role`).
- Role screen: **works** — worker card is locked, employer card is selectable,
  CTA enables after selection.
- Submit: **dead end** — lands on `/complaints` (verified: URL became `/complaints`).
  No reason is collected, no request is recorded, nothing changes.

### Employer → Worker
- Entry point: **missing** — no row in the employer profile.
- Even if the screen were reached, it is symmetric by code (`currentRole` locks
  whichever role is held), but there is no UI path to it and no request path
  behind it.

## 3. UI / alignment findings on the current role screen

1. **Onboarding copy is reused for a switch flow.** Heading still reads
   "Welcome to SWON / How do you want to use SWON today?" and the note says
   "You can only pick one per account (support can change it later)" — directly
   under a button that says "Request role switch". Contradictory and confusing.
2. **No back / close affordance.** `/role` is pushed from the profile with no
   header. Android back works, iOS swipe works, but there is no visible control
   and the web build has no way back. A conversion flow needs an explicit close.
3. **"You are" pill is ambiguous and low-contrast.** It sits on the locked card in
   grey-on-grey and never names the role; the role is only implied by the card.
4. **Top-right indicators can collide with content.** `checkBadge` and
   `lockedPill` are absolutely positioned at `top/right: Spacing.mid` while
   `cardContent` has no reserved right padding (`role.tsx:320-347`). Longer
   titles/descriptions (Tamil, Hindi) can run underneath them.
5. **Three different check treatments on one screen**: 14px teal circles in the
   benefit rows, a 22px navy circle for the selected card, and a grey pill for
   the held card. It reads as visual noise rather than one selection language.
6. **The disabled CTA is unexplained.** Before a target is picked the button is a
   grey "Request role switch"; it does not say "Select a role to continue", so the
   disabled state looks broken rather than intentional.
7. **Held role is visually the weakest card.** The role the user currently owns is
   greyed out while the role they don't have is white/elevated. That is correct for
   "not pickable", but wrong for "this is your account" — it de-emphasises the
   most important piece of context.
8. **No step/progress context.** The screen does not say this is a request, what
   happens next, or that support reviews it; the note at the bottom is the only
   hint and it contradicts the CTA.
9. **Bottom dead space.** Content ends around 60% of a tall phone; the CTA/note
   float mid-screen with no footer or next-step panel. Fine for onboarding, weak
   for a conversion flow.

## 4. What is missing to deliver the requested behaviour

- A "Why do you want to switch?" modal on the profile row (before or after the
  role screen — needs a decision), with reason input + submit.
- A dedicated conversion screen that receives `{ fromRole, toRole, reason }` and
  shows the consequence (what changes, what is kept, review/approval state).
- A `Switch role` entry on the employer profile (mirror of the worker row).
- A backend endpoint + contract for role-change requests (even if it just records
  a support ticket), or an explicit decision that the request is stored as a
  complaint with a structured payload.
- Decision: instant switch vs. approval queue. Today's "one role per account"
  rule means an instant switch would also need a data-migration story for the
  existing worker/employer profile rows.

## 5. Verification notes

- Worker flow driven end-to-end: `/login` → OTP → `/worker` → Profile tab →
  "Switch role" → `/role` → select "Hire workers" → "Request role switch" →
  `/complaints`.
- Employer flow driven end-to-end: `/login` → OTP → `/employer` → Profile tab →
  scrolled to bottom; rendered DOM contains no "Switch role" text.
- The `/complaints` capture is blank because the harness complaint fixture is
  stale (it has no `events` array, which the screen maps over). The route change
  itself is confirmed by the URL; this is a harness-data issue, not evidence that
  the production complaints screen is blank.
