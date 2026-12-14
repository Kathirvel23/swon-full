# SWON — Final UI Audit Report

**Date:** 3 November 2026
**Type:** Read-only audit. No source file was modified.
**Auditor's headline:** the master redesign is **not complete**. One of 32 screens has been
redesigned. The premise that the task has finished does not survive contact with the source.

---

## 1. Verdict first

| Question | Answer |
|---|---|
| Total screens | **32** |
| Screens redesigned | **1** (Worker Home) |
| Screens visually verified | **1** (Worker Home) |
| Screens with any screenshot evidence | **4** (Worker Home, Login, Role select, Design kit) |
| Screens remaining | **31** |
| Overall readiness | **Not ready.** Design system is sound; the redesign has barely started. |

The earlier master report says this plainly in its own §5 and §10 — "Phases 4–7 not started",
"next recommended phase: Phase 4". This audit confirms that report is accurate about its own
scope. What is untrue is any claim that the *redesign* is complete.

---

## 2. Verification of the master report's claims

Every completion claim was checked against source. Two are wrong, one is overstated.

| Claim in `UI-REDESIGN-MASTER-REPORT.md` | Verified? | Evidence |
|---|---|---|
| Navy + Mint tokens in place | **True** | `theme.ts`: `primary #0F1E3D`, `background #F3F6F9`, `accent #14B8A6`, `primaryDeep #0A162D` |
| 0 hex literals outside `theme.ts` | **True, with debt** | 8 matches exist, **all inside comments** — but they quote the *old* palette (`#0B4540` teal, `#F6F3EC` canvas). No literal is used as a colour; the comments are now misleading. |
| Old duplicates eliminated | **True** | `const rupees` / `function Pay(` / `function StatusPill` / `function ToneTag` / `function SectionHead` / `function BlockTitle` all return 0 |
| `EmptyState` on 5 screens | **True** | applications, employer/payments, inbox, offers, payouts |
| Skeletons on **13** screens | **False** | 11 screens (`grep -rlE '<Skeleton(Line)?s?'`) |
| 9 suites / 91 tests pass | **True** | Re-run this audit: 9/91, `tsc` 0, exit 0 |
| Worker Home redesigned and visually verified | **True** | 4 screenshots at 390 × 844; 8 presentation changes in `worker/index.tsx` |
| Redesign complete | **False** | 1 of 32 screens |

---

## 3. Screen inventory (32 screens)

Columns: **RD** = redesigned, **VV** = visually verified, **Shot** = screenshot on file.
Status uses: *Redesigned* / *Token-only* (Phase 1–2 restyle, no layout redesign) / *Untouched layout*.

### Authentication — 4 screens

| # | Screen | Route | RD | VV | Shot | Remaining visual defects | Status |
|---|---|---|---|---|---|---|---|
| 1 | Login | `/login` | No | Yes | yes | Input border uses the weak `border` token (see §6.1); helper/legal text small | Token-only |
| 2 | OTP | `/otp` | No | No | no | Never rendered; 6-box input styling unverified; stale teal comments | Token-only |
| 3 | Account setup | `/profile` | No | No | no | Long form built on raw `TextInput`s (no shared field) | Token-only |
| 4 | Role select | `/role` | No | Yes | yes | None observed in screenshot | Token-only |

### Worker — 15 screens

| # | Screen | Route | RD | VV | Shot | Remaining visual defects | Status |
|---|---|---|---|---|---|---|---|
| 5 | **Home** | `/worker` | **Yes** | **Yes** | **yes (before/after)** | "Recommended for you" heading sits at the fold with no card visible; zero-value chart bars read as small amounts | **Redesigned** |
| 6 | Explore / Jobs | `/jobs` | No | No | no | No `EmptyState`; filters sheet never inspected | Untouched layout |
| 7 | Job detail | `/job/[publicId]` | No | No | no | 37 raw numeric style values; no `EmptyState` | Untouched layout |
| 8 | My Work / Attendance | `/attendance` | No | No | no | No skeleton, no `EmptyState`; live-status colour logic dense | Untouched layout |
| 9 | Earnings | `/earnings` | No | No | no | Skeleton only; no `EmptyState` | Untouched layout |
| 10 | Offers | `/offers` | No | No | no | Dark empty state present; never rendered | Token-only |
| 11 | Applications | `/applications` | No | No | no | Two empty states present; never rendered | Token-only |
| 12 | Worker profile | `/worker/profile` | No | No | no | 29 raw style values; no loading/empty states | Untouched layout |
| 13 | Verification (KYC) | `/verify` | No | No | no | No skeleton, no `EmptyState`; heavy form on raw `TextInput`s | Untouched layout |
| 14 | Preferences | `/prefs` | No | No | no | Skeleton + retry present; never rendered | Token-only |
| 15 | Payouts | `/payouts` | No | No | no | `EmptyState` present; never rendered | Token-only |
| 16 | Inbox | `/inbox` | No | No | no | `EmptyState` present; never rendered | Token-only |
| 17 | Complaints | `/complaints` | No | No | no | No states; raw `TextInput` | Untouched layout |
| 18 | Rate job | `/rate` | No | No | no | No states; raw `TextInput` | Untouched layout |
| 19 | Event attendance | `/event-attendance/[publicId]` | No | No | no | Never inspected | Untouched layout |

### Host — 13 screens

| # | Screen | Route | RD | VV | Shot | Remaining visual defects | Status |
|---|---|---|---|---|---|---|---|
| 20 | Host home | `/employer` | No | No | no | 31 raw style values; no `EmptyState` | Untouched layout |
| 21 | My jobs | `/employer/jobs` | No | No | no | Off-scale `borderRadius: 5`; no states | Untouched layout |
| 22 | Workers / hiring | `/employer/workers` | No | No | no | Skeleton only; no `EmptyState` | Token-only |
| 23 | Payments | `/employer/payments` | No | No | no | `EmptyState` present; never rendered | Token-only |
| 24 | Post a job | `/employer/post` | No | No | no | No states; raw `TextInput` | Untouched layout |
| 25 | Quick hire | `/employer/quickhire` | No | No | no | No states | Untouched layout |
| 26 | Host profile | `/employer/profile` | No | No | no | 14 raw style values; no states | Untouched layout |
| 27 | Hiring queue | `/employer/queue/[publicId]` | No | No | no | 18 raw style values; raw `TextInput` | Untouched layout |
| 28 | Candidate detail | `/employer/candidates/[publicId]` | No | No | no | Never inspected | Untouched layout |
| 29 | Job attendance | `/employer/attendance/[publicId]` | No | No | no | Never inspected | Untouched layout |
| 30 | Job earnings | `/employer/earnings/[publicId]` | No | No | no | Never inspected | Untouched layout |
| 31 | Pay day | `/employer/pay/[publicId]` | No | No | no | Never inspected | Untouched layout |
| 32 | FlashMatch detail | `/employer/quickmatch/[publicId]` | No | No | no | Raw `TextInput`; never inspected | Untouched layout |

**Developer-only routes** (excluded from the count): `design-kit` (component gallery, screenshot
exists), `dev` (dev hub), root `index` (redirect).

---

## 4. Design-system consistency

### What is right

| Area | Assessment |
|---|---|
| Token source | Single `theme.ts`; all four approved colours exact. |
| Mint discipline | **0** uses of `color: Colors.light.accent` — mint is never used as text, which is correct: white on `#14B8A6` is 2.49:1. It appears only as fill/tint. |
| Button system | Variants × sizes × states, default `outline` (not a mint block). Correct per the brief. |
| Icons | 187 Ionicons references, one library. No mixing. |
| Radii/spacing tokens | `Radius {sm 8 … pill 999}`, `Spacing {half 2 … six 64}` exist and are used by shared components. |
| Contrast | Shared components carry measured values (`borderStrong` 3.23:1, `textMuted` 4.97:1 on white). |

### What is inconsistent

| Problem | Measure |
|---|---|
| **Raw numeric styling bypasses tokens** | **534** values of the form `padding|fontSize|borderRadius|margin: <number>` across `app/` + `components/`. Worst: `marketplace.tsx` 50, `worker/index.tsx` 45, `job/[publicId].tsx` 37, `explore-filters.tsx` 34, `employer/index.tsx` 31. |
| **Shared input bypassed** | **14 files** use raw `<TextInput>`; only **3** use the shared `<TextField>`. The 3 are the least-used path. |
| **Weak border token on controls** | **41** uses of `borderColor: Colors.light.border` (`#E4E7EC`, 1.14:1 on canvas) — the token the theme explicitly says must not be used for control edges. |
| **Off-scale radius** | `borderRadius: 5` in **7** files (attendance, employer/index, employer/jobs, inbox, worker/index, searchRadar, ui). Nearest token is `Radius.sm = 8`. |
| **Dark theme** | A full `Colors.dark` palette is defined but **never switched** — only a few `Colors.dark.success` values are read as constants. Light-only in practice. |
| **Stale comments** | 8 comments still cite the old teal palette (`#0B4540`, `#F6F3EC`) in `otp.tsx`, `role.tsx`, `_layout.tsx`, `marketplace.tsx`, `ui.tsx`. Misleading for the next engineer. |

### State coverage

| State | Coverage |
|---|---|
| Skeleton loading | **11 / 32** screens |
| Empty state | **5 / 32** screens |
| Error + retry | Partial — retry banners exist on the feed and preferences; not audited on the other 29 screens |

---

## 5. Screenshot evidence

| Directory | Contents | What it proves |
|---|---|---|
| `Documentation/ui-redesign-screenshots/` | `before-03`, `before-03b`, `after-03`, `after-03b` — Worker Home at 390 × 844 | The only genuine before/after of the redesign. Confirms flat navy hero, full name, single-line category labels, wallet visible above the fold. |
| `Documentation/ui-phase1-screenshots/` | Login, role select, design kit (before/after) | Token migration landed (teal → navy). Not a redesign. |
| `Documentation/ui-phase2-screenshots/` | Login, role select | Post-consolidation regression check. |
| `Documentation/capture/` | `exact-*.png`, `live-*.png`, JSON dumps | **Prototype-era / older builds.** Do not cite as current evidence. |

**Screens with no screenshot at all: 28 of 32.** Any claim about those screens' visual quality is
currently unsupported by evidence.

---

## 6. Remaining visual defects

### 6.1 Login input border fails WCAG 1.4.11 — *high*

`app/(auth)/login.tsx:375-376` sets `borderWidth: 1.5` with `borderColor: Colors.light.border`
(`#E4E7EC`). Against the white card that is **1.14:1** — well under the 3:1 required for control
boundaries. The theme file itself documents that `borderStrong #7E8A9C` (3.23:1) exists precisely
for this. The same pattern appears 41 times across the app.

This is the single most visible defect on the first screen a user ever sees, and it contradicts
the design system's own rule.

### 6.2 Shared input component is bypassed — *high*

14 files render raw `<TextInput>`; 3 use `<TextField>`. Consequence: input height, radius, border,
padding, focus ring and error styling differ between Login, OTP, Account setup, Verify, Complaints,
Rate, Worker profile, Post a job, Hiring queue, FlashMatch detail, Preferences and Explore.
Any future input change must be made in 12 places.

### 6.3 Token adoption is partial — *medium*

534 hardcoded numeric style values. Radii alone use 5, 8, 12, 18, 20, 24, 999 alongside the token
scale. Visual consequence: card and chip corners vary subtly between screens.

### 6.4 States missing on 27 screens — *medium*

Only 5 screens show an empty state; only 11 show skeletons. Screens such as My Work, Verification,
Complaints, Post a job and the entire Host half will show a blank or frozen surface when data is
absent or loading.

### 6.5 Worker Home residual issues — *low*

- "Recommended for you" + "See all" sit at the fold with no card visible.
- Zero-value days render as short navy bars, which can read as "a small amount earned".
- Header stacks avatar, bell, greeting, verified pill, location pill and the overlapping search
  field; it holds at 390 px but is the densest area in the app.

### 6.6 Dark palette is dead weight — *low*

`Colors.dark` is fully specified but never activated. Either wire it or delete it; today it
implies a capability the app does not have.

---

## 7. Functional-scope compliance

**Method.** Two independent checks: (a) `git diff` against HEAD, (b) file modification times
against the redesign window, which began with `theme.ts` at **2026-11-02 18:00**.

**Result: the redesign touched presentation only.**

| Layer | Files | Last modified | Verdict |
|---|---|---|---|
| API client / contracts | `api/client.ts`, `api/auth.ts`, `api/jobs.ts`, `api/kyc.ts`, `api/attendance.ts` | 27 Oct – 31 Oct | Predates redesign. Not touched by it. |
| Authentication screens | `(auth)/login.tsx`, `otp.tsx`, `role.tsx` | 27 Oct – 1 Nov | Predates redesign. |
| Navigation | `app/_layout.tsx`, `worker/_layout.tsx`, `employer/_layout.tsx`, `(auth)/_layout.tsx` | 11 Oct – 30 Oct | Predates redesign. Route names and handlers unchanged. |
| State | `store/session.ts`, `lib/authFlow.ts` | 11 Oct / 16 Oct | Predates redesign. |
| Business logic | `api/*`, `lib/*` | Oct | Predates redesign. |
| Theme | `constants/theme.ts` | 2 Nov 18:00 | Intended UI change. |
| **Screens** | `worker/index.tsx` | **3 Nov 02:51** | Only file changed in Phase 3. |

**Nothing in the redesign window is outside the UI layer.**

### Flagged for the owner's review — *not* caused by the UI work

The **working tree already contained a large uncommitted body of functional change before this
UI brief began**, from earlier product work:

- `Backend/` — 100+ files, including `src/auth/sms.service.ts` (+90), `auth.module.ts`,
  `prisma/schema.prisma` (+857), ledger/finance modules, and 7 new migrations.
- `Mobile App/src/api/client.ts` (+73), `auth.ts`, `kyc.ts` (+76), plus `store`-adjacent helpers.
- `packages/contracts/src/*`.

None of this was touched during the redesign, and nothing has been reverted. It is flagged only
so that a future reviewer does not attribute weeks of backend/financial work to a UI task — and
so that whoever ships knows the working tree is not a clean UI-only diff.

---

## 8. Recommended corrections, in order

All UI-only. None require functional change.

1. **Fix the login input border** — use `borderStrong` for control edges; audit the other 40 uses of the weak token on interactive elements. (Minutes, high visibility.)
2. **Migrate the 12 raw `<TextInput>` screens to `<TextField>`** — one component, one behaviour. Do this *before* redesigning forms, or every form redesigned first must be revisited.
3. **Replace `borderRadius: 5` (7 sites) and other off-scale radii with `Radius` tokens.**
4. **Add missing states** where data absence is reachable: My Work, Earnings, Employer jobs, Post a job, Complaints. Reuse `EmptyState`/`Skeleton`; do not invent new visuals.
5. **Delete or wire `Colors.dark`**, and clear the 8 stale teal comments.
6. **Then resume screen redesign** in the master report's order: Explore/Jobs → Job detail → My Work → Earnings/Offers → Profile/Verify → Host.
7. **Resolve the Android verification blocker** (§9) before Phase 5, or accept that Host screens will ship web-verified only.

Ordering rationale: 1–3 are system-level and cheap; doing them after 30 screens are redesigned
would mean touching every screen twice.

---

## 9. Blocker restated

Android device verification remains unavailable: `POST /auth/otp/request` returns
`503 SMS login is not configured … MSG91_OTP_TEMPLATE_ID`; the MSG91 widget path needs a real
handset; the emulator's package service fails (`Broken pipe (32)`). Resolving it requires a
functional change (out of scope) or a real device.

**Consequence for readiness:** every screen redesigned from here can be *web-verified* at
390 × 844 through the mock harness, but not *device-verified*. 31 screens currently have neither.

---

## 10. Overall readiness assessment

| Dimension | State |
|---|---|
| Design tokens | **Ready.** Approved Navy + Mint is in place, contrast measured, mint confined to fill. |
| Shared components | **Ready but under-adopted.** The library is good; the app mostly does not use it. |
| Screen coverage | **3%** (1 of 32). |
| Visual evidence | **1 screen.** 28 screens have no screenshot. |
| Functional safety | **Clean.** No functional change inside the redesign window. |
| Device verification | **Blocked.** |

**Verdict: not ready to call complete.** The foundation is genuinely done and worth protecting.
The redesign itself is one screen deep. The highest-value next move is not another screen — it is
items 1–3 above, because they make every subsequent screen cheaper and stop the inconsistency from
being copied forward.

This audit changed no source file.
