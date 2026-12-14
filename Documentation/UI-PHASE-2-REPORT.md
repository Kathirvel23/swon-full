# SWON UI — Phase 2: Component Consolidation & Screen Readiness

**Date:** 2026-11-02
**Scope:** internal consistency only. No screen was redesigned. No API, auth, navigation, workflow or calculation was changed.
**Files changed:** 29 · **New files:** 2 (`src/lib/format.ts`, `src/lib/__tests__/format.test.ts`) · **Deleted files:** 0 (all removals were duplicate code inside existing files)

---

## 1. Outcome in numbers

| Metric | Before | After |
|---|---|---|
| `rupees()` implementations | 8 (two different roundings) | **1** |
| Inline `₹${Math.round(paise/100)}` display sites | 18 | **0** (all call `rupees()`) |
| `dayLabel` formatters | 2 | **1** (`formatDayLabel`) |
| Section-heading implementations | 4 | **1** (`SectionHeading`, 11 call sites) |
| Status-pill implementations | 5 | **1** (`StatusChip`, 20 call sites across 16 files) |
| Money-row (`Pay`) implementations | 3 (byte-identical) | **1** (`PayLabel`, 4 call sites) |
| Screens with a shared `EmptyState` | 0 | **5 screens / 7 states** |
| Screens with skeleton loading | 9 | **13** |
| App screen code | 18,908 lines | 18,550 (**−358**) |
| Component code | 6,779 lines | 6,957 (+178 — PayLabel, EmptyState onDark tone, the formatter) |

Net **−180 lines while adding empty and loading states to six screens.**

---

## 2. Consolidation mapping

### 2.1 Money formatting

The eight copies were not equivalent — three rounded to whole rupees, three printed `paise / 100` raw, so the same earning could read `₹451` on one screen and `₹450.5` on another.

| Was | Where | Now |
|---|---|---|
| `const rupees = (paise) => ₹${Math.round(paise/100).toLocaleString('en-IN')}` | `earnings.tsx`, `employer/index.tsx`, `employer/payments.tsx`, `event-attendance/[publicId].tsx`, `employer/earnings/[publicId].tsx` (×2, in nested scopes) | `rupees()` from `@/lib/format` |
| `const rupees = (paise) => ₹${(paise/100).toLocaleString('en-IN')}` | `employer/pay/[publicId].tsx`, `payouts.tsx` | same |
| Inline `₹${Math.round(X / 100).toLocaleString('en-IN')}` ×18 | applications, attendance, worker home, job detail, employer attendance, jobs, offers, earnings, payments | same |

**Two behaviours collapsed into one approved rule.** Choosing "preserve paise" is a *display* change on 3 screens that previously rounded (e.g. an earning of 45050 paise showed `₹451`, now shows `₹450.50`). No stored value, calculation or API field was touched.

### 2.2 Section headings

| Was | Consumers | Difference found | Now |
|---|---|---|---|
| `SectionHeading` (`patterns.tsx`) | worker profile | — | **kept, extended with an `icon` slot** |
| `SectionHead` (`worker/index.tsx`) | 2 | display face 18px, no `accessibilityRole="header"`, no `hitSlop` | deleted |
| `SectionHead` (`employer/index.tsx`) | 3 | display face 17px, `marginHorizontal: 2` | deleted |
| `BlockTitle` (`employer/profile.tsx`) | 2 | icon tile 26px + 15px text, uppercase literals | deleted; `icon` prop covers it |

`SectionHeading` prop signature was already identical to both `SectionHead`s, so nothing had to move. The `icon` slot is the only addition.

### 2.3 Status pills

| Was | Consumers | Difference found | Now |
|---|---|---|---|
| `StatusChip` (`ui.tsx`) | 16 files | pastel derived border, `size`, `HIRING → "Bond"` label map | **kept, gained an optional `label` prop** |
| `StatusPill` (`complaints.tsx`) | 1 | solid `fg` border, explicit label | deleted |
| `StatusPill` (`job/[publicId].tsx`) | 1 | identical to the above | deleted |
| `ToneTag` (`employer/attendance`) | 2 | `statusColors` + `fg` at 40% alpha border, 11.5px text | deleted |
| `ToneTag` (`employer/queue`) | 2 | `toneFor()` was a **passthrough to `statusColors`** — same semantics, so safe | deleted |

The explicit-label need is why `label?: string` was added: `STATUS_LABELS` still wins when no label is passed, so nothing regressed.

### 2.4 Money row

`Pay` was **byte-identical** in three files (only the stylesheet variable differed), with two size variants:
- `md`: 17/20, tracking −0.17, unit 14/18 → host home, host job list
- `sm`: 16/19, unit 13/17 → quick hire

`PayLabel` carries both as `size="md" | "sm"` using the original measurements.

### 2.5 Deliberately NOT consolidated

| Item | Why |
|---|---|
| `BlockTitle`'s uppercase literals ("ACCOUNT", "SESSIONS") | the words are copy; changing them is a copy decision, not a component one. Flagged for Phase 3. |
| `explore-filters` `₹${step}+` labels | these are **filter thresholds**, not transaction amounts — a paise-aware `₹450.50+/day` would be meaningless |
| `clock()` in two files | same name, **different semantics** (minutes→mm:ss vs ISO→time). Not a duplicate. |
| `MoneyDisplay` numeric contract | `amount` accepts rupees *or* a pre-formatted string; changing it would break design-kit and 6 call sites. Left as is; call sites that had focused rupees now pass `rupees(...)` strings. |
| `KycFlag` / `KycIndicator` / `VerificationBadge` | three different *purposes* (inline row flag, roster badge, header identity badge), not three copies of one |

---

## 3. Rupee formatter — `src/lib/format.ts`

```
rupees(paise: number | null | undefined): string
hasMoney(paise): paise is number
formatDayLabel('2026-11-02') -> '02 Nov'
```

**Approved rule implemented:** paise preserved when they exist, no pointless zeros, Indian grouping.

| Input (paise) | Output |
|---|---|
| `0` | `₹0` |
| `45000` | `₹450` |
| `45050` | `₹450.50` |
| `45125` | `₹451.25` |
| `125000` | `₹1,250` |
| `125075` | `₹1,250.75` |
| `12500000` | `₹1,25,000` |
| `-5000` | `-₹50` |
| `-5050` | `-₹50.50` |
| `5` | `₹0.05` |
| `null` / `NaN` / `Infinity` / `'45000'` | `—` |

**Financial safety:** the rupee/paise split is integer arithmetic (`%` and subtraction), never `paise / 100` in floating point, so no drift can reach a figure a worker reads. The function is display-only — it never rounds a stored value, never feeds a calculation, and the API/DB unit is unchanged. A fractional paise input is rounded to the nearest **paise** (the storage unit) for display; a genuinely malformed value renders `—` rather than a fake `₹0` or the old `NaN`.

**Sign convention:** `-₹50` (sign before symbol) so ledger/adjustment rows read naturally. Documented because the alternative `₹-50` also exists in the wild.

**Tests:** `src/lib/__tests__/format.test.ts` — **18 tests, all passing**, covering whole rupees, paise, the 99/100/101 boundary, negatives incl. `< ₹1`, negative zero, float-safety, large values, invalid input, `hasMoney`, and the IST day-label rule.

---

## 4. Empty and loading states

| Screen | Before | Now |
|---|---|---|
| **Worker payouts** (`payouts.tsx`) | spinner + a `Card` doing duty as an empty state | 3 card-shaped skeletons; `EmptyState` (wallet icon, title, body, Back action) |
| **Inbox** (`inbox.tsx`, both roles) | hand-rolled icon+text block, **no loading state at all** | `EmptyState` + 3 row-shaped skeletons + empty suppressed on error |
| **My applications** (`applications.tsx`) | one flat text box for both cases | `EmptyState` ×2: **no applications** (no action — the header already has "+ New") vs **filtered to nothing** (Clear action resets the filter). Loading skeletons already existed and were kept. |
| **Offers** (`offers.tsx`) | private dark empty block with 3 raw colour literals | `EmptyState tone="onDark"` (dark-surface variant added so a white card is not forced onto the navy gradient); 2 card skeletons added |
| **Host payments** (`employer/payments.tsx`) | two bare `<Text>` lines as "empty" | `EmptyState` ×2: **no jobs yet** → "Post a job" action; **no earnings yet** → no action |
| **Preferences** (`prefs.tsx`) | nothing while loading; error was a bare red line with no retry | 2 card skeletons; error is now a card with **Retry**. No empty state — it is a settings form, not a list, so an "empty" state would be misleading. |

Every state is now gated so the three do not overlap: `isError` → error, `isPending` → skeleton, `isSuccess && empty` → EmptyState. No screen shows an empty state while loading or after a failure.

**Pull-to-refresh:** none existed anywhere (`RefreshControl` = 0 across the app), so nothing was removed or added.

---

## 5. A bug this phase introduced, caught, and fixed

Bulk-replacing `₹${Math.round(x / 100).toLocaleString('en-IN')}` with `rupees(x)` left nine call sites **inside template literals**, so they became the literal string `rupees(job.payAmountPaise)` instead of an interpolation. It type-checks and lints clean — the screens would have printed the function name.

- Found by: lint flagging the now-unused `rupees` import in three files.
- Fixed: all nine sites re-verified; a grep guard (`\`rupees(`) now returns **0**.
- Prevention: the render pass (below) and a `grep -rn '`rupees('` check before declaring the money work done.

This is why the report does not claim "type-checks therefore correct".

---

## 6. Validation

```
npx tsc --noEmit   → 0 errors
npx expo lint      → 0 problems (0 errors, 0 warnings)
npx jest           → 8 suites / 80 tests passed   (was 7 / 62; +18 formatter tests)
```

**Structural checks**

```
leftover `const rupees`        : 0
leftover `function Pay(`       : 0
leftover StatusPill / ToneTag  : 0 / 0
leftover SectionHead / BlockTitle : 0 / 0
leftover `const dayLabel`      : 0
literal `rupees(` in backticks : 0
rupees() call sites            : 53 across 14 files
```

**Render pass** (static web export, 390×844, real bundle — not a mock):

| File | What it shows |
|---|---|
| `Documentation/ui-phase2-screenshots/01-login.png` | shared `Button`/`Screen` render intact after all Phase 2 edits |
| `Documentation/ui-phase2-screenshots/02-role-select.png` | same |

Both screens produce **identical text length to the Phase 1 capture** (217 and 377 chars), confirming no content was lost. The login render was inspected visually: navy primary button, white card, no `undefined` / `NaN` / `rupees(` artifacts.

**Honest limit:** the six screens this phase changed are all behind authentication, so they were **not** rendered. Verify them on a device — that is the one gate this phase cannot close from the code.

---

## 7. Changed files (29)

**New (2)**
```
src/lib/format.ts                        one rupee/day formatter (53 call sites)
src/lib/__tests__/format.test.ts         18 tests
```

**Components (3)**
```
components/ui.tsx                StatusChip gained an optional `label` prop
components/patterns.tsx          SectionHeading gained an `icon` slot; EmptyState gained `tone`
components/marketplace.tsx       + PayLabel (absorbs 3 copies)
```

**Screens (21)**
```
app/applications.tsx                     rupees, EmptyState x2
app/attendance.tsx                       rupees
app/complaints.tsx                       StatusPill -> StatusChip
app/earnings.tsx                         rupees def removed, MoneyDisplay gets paise-exact strings
app/employer/index.tsx                   rupees def removed, SectionHead -> SectionHeading, Pay -> PayLabel
app/employer/jobs.tsx                    Pay -> PayLabel x2, rupees
app/employer/payments.tsx                rupees def removed, EmptyState x2, lede style removed
app/employer/profile.tsx                 BlockTitle -> SectionHeading(icon)
app/employer/queue/[publicId].tsx        ToneTag + toneFor -> StatusChip; pastelBorder kept for ConflictRow
app/employer/quickhire.tsx               Pay -> PayLabel size="sm"
app/employer/earnings/[publicId].tsx     both rupees defs removed
app/employer/attendance/[publicId].tsx   ToneTag -> StatusChip, rupees, formatDayLabel
app/employer/pay/[publicId].tsx          rupees def removed
app/event-attendance/[publicId].tsx      rupees + dayLabel defs removed
app/inbox.tsx                            EmptyState, skeletons
app/job/[publicId].tsx                   StatusPill -> StatusChip, rupees
app/jobs.tsx                             rupees, PayLabel, OpportunityCard pay gets paise-exact string
app/offers.tsx                           EmptyState tone="onDark", skeletons, rupees
app/payouts.tsx                          EmptyState, skeletons, rupees def removed
app/prefs.tsx                            skeletons + retryable error
app/worker/index.tsx                     SectionHead -> SectionHeading, rupees, MoneyDisplay string
```

**i18n (3)** — one new key `payments.emptyTitle` in `strings.ts`, `hi.ts`, `ta.ts` (locale-parity test enforced all three).

**Untouched:** `src/api/*`, `src/store/*`, `src/lib/{alert,authFlow,dob,geolocation,mapRegion,msg91,useRoleGuard}.ts`, every route path, every query key, every form handler and validation rule, and `constants/theme.ts`.

---

## 8. Unresolved issues

| # | Issue | Status |
|---|---|---|
| 1 | **Six changed screens were not rendered** (auth required). Skeleton/empty/error gating is verified by code and type-checking only. | Needs one device pass |
| 2 | Renaming the SECTION literals "ACCOUNT"/"SESSIONS" to sentence case | Copy decision, deferred to Phase 3 |
| 3 | `MoneyDisplay.amount` still accepts rupees **or** a string — an ambiguous contract that allowed the original drift | Phase 3 candidate: split into `amountPaise` / `label` |
| 4 | `STATUS_LABELS` maps `HIRING → "Bond"` | "Bond" is an invented term the client asked to remove (the approved vocabulary is "Hiring"). Copy change, not made in this phase. |
| 5 | `explore-filters` pay thresholds use whole rupees by design | Not a defect; documented so it is not "fixed" later |
| 6 | Per-screen raw type sizes (24 distinct values, some 9–11px) remain | Phase 3, per screen |
| 7 | 3 `Pay`-style money rows elsewhere (`EarningLine`, `EarningRowLine`, `PayoutCard`) still differ from each other | Not in this phase's list; candidates for Phase 3 |
| 8 | Third-party logos in `assets/jobs/warehouse.jpg` (Oxfam) and `delivery.jpg` (Grab) | Still open, legal |

---

## 9. Recommendation for Phase 3

The foundation and the shared vocabulary are now real: one formatter, one heading, one pill, one money row, and states that are distinguishable. What remains before redesigning screens is small and mechanical:

1. **Finish the formatter's reach** — split `MoneyDisplay` into an explicit paise prop so no screen can re-introduce `Math.round(paise/100)`. ~30 minutes, removes the last chance of display drift.
2. **Adopt the remaining three money rows** (`EarningLine`, `EarningRowLine`, `PayoutCard`) on `MoneyDisplay`/`PayLabel`.
3. **Then** start the worker-screen redesign, one screen per pass, with the section headings and pills now shared.

**One decision needed first:** the `HIRING → "Bond"` label is user-visible vocabulary the client asked to retire. Fix it with the wording pass before screens are restyled, or the redesign will bake it in.
