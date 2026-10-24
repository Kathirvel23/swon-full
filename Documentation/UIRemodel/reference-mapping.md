# Reference mapping — Ziggers layout patterns → SWON screens

Companion to `UI_PLANNING.md` and `screen-inventory.md`.

**Basis used:** the plan's §4.3 pattern list + the SWON prototype (`Documentation/Current-App-UI-Prototype.html`), because the Ziggers reference images were **not supplied** with the approval. Everything below maps a *layout pattern* onto an *existing SWON capability*; no capability is invented.

**Global rules applied to every row:** SWON tokens only (`src/constants/theme.ts`), no raw hex in screens, no new dependencies without approval, no API/route/validation/auth change, no screen removed or renamed, all existing actions preserved.

## Shared primitives (Phase 1)

| Pattern to standardise | Current source | Planned change | Must remain |
| --- | --- | --- | --- |
| Screen container + safe area | `components/screen.tsx` | consistent top spacing, scroll + bottom-tab inset so content is never covered | existing props, `Screen` title behaviour |
| Screen header (title/subtitle/back) | `screen.tsx`, per-screen headers | one header component: title, optional subtitle, back affordance | route titles/copy |
| Buttons (primary/secondary/ghost/destructive) | `screen.tsx` `Button`, `ui.tsx` | align heights/padding/disabled visuals to the pattern | variants + `onPress` semantics |
| Fields (text/multiline/select/date) | `inputs.tsx`, `PillField` in `(auth)/profile.tsx` | one labelled-field look: label, helper, error, focus ring | validation messages, keyboard behaviour |
| Cards / summary cards | `marketplace.tsx`, screen-local styles | consistent radius/padding/hairline | content |
| Status chip / badge | `marketplace.tsx`, screens | one chip with semantic colours | status values from the backend |
| Empty / loading / error states | `feedback.tsx` | one pattern: icon + explanation + action | server-driven data (never hardcoded arrays) |
| Segmented tabs | screen-local (applications, queue) | shared segmented control | existing filter/status mapping |
| Action row (icon + label + chevron) | profile/settings screens | shared row | every existing destination |
| Progress/trust bars | `worker/profile.tsx`, `employer/profile.tsx` | shared accessible bar (text label + role) | real metric sources |
| Bottom tab bar | `components/TabBar.tsx` | keep 5+5 tabs, refine selected state | hrefs, role gating |

## Screen groups

| Plan § | SWON screens | Layout change | Functionality that must remain |
| --- | --- | --- | --- |
| §5A Login | `(auth)/login.tsx` | cleaner brand → headline → phone field (country code split) → CTA → legal links | phone validation, MSG91 widget init/send, loading/disabled/error states, rate limits |
| §5B OTP | `(auth)/otp.tsx` | back control, destination number line, 6-digit control, resend state | OTP length/autofill, resend timer, error mapping, never show dev/real OTP |
| §5C Role + onboarding | `(auth)/role.tsx`, `(auth)/profile.tsx` | role cards + grouped form sections, clear required marks | one-role-per-account, `POST /me/onboarding` payload, validations |
| §5D Worker home | `worker/index.tsx` | compact greeting, completion prompt, action tiles, nearby list, tab inset | data sources, location permission use, existing copy |
| §5E Discovery | `jobs.tsx` | search + chips + scannable cards + result states | filters, pagination, sorting, navigation to detail |
| §5F Job detail | `job/[publicId].tsx` | scannable pay/shift/location/duties, clear CTA | eligibility rules, apply/cancel, status values, map/privacy |
| §5G My Work | `applications.tsx`, `employer/queue/[publicId].tsx` | segmented Applied/Active/History where SWON has those states | status logic, filters, refresh |
| §5H Attendance | `attendance.tsx`, `employer/attendance/[publicId].tsx`, `event-attendance/[publicId].tsx` | context block, status, next action, permission/upload state | GPS/geofence rules, check-in/out APIs, proof requirements, TTL/QR |
| §5I Earnings/wallet | `earnings.tsx`, `employer/payments.tsx`, `employer/earnings/[publicId].tsx` | balance card + available vs pending + transactions/empty state | ledger/approval rules, provider integration, no UI-side maths |
| §5J Profile | `worker/profile.tsx`, `employer/profile.tsx`, `employer/workers.tsx` | header (avatar/name/role/rating), KYC summary, grouped rows, separate logout | every existing row/destination, roles, live data |
| §5K Edit profile | `worker/profile.tsx` edit surfaces, `employer/post.tsx` | grouped form sections + labelled controls | field set, validation, upload path, save endpoint |
| §5L Refer & earn | *(no dedicated SWON route found in this audit — referral entry exists only as an optional field on `/login` if present)* | — | do **not** build a new referral screen; documented as not-implemented |
| §5M Settings | `prefs.tsx` | grouped rows with real toggle state + chevrons | persisted prefs, permission state, supported languages only |
| §5N Performance | `employer/profile.tsx` trust block, `worker/profile.tsx` metrics | grouped metric tiles + labelled bars | real metric sources only |
| §5O Remaining | `inbox.tsx`, `complaints.tsx`, `offers.tsx`, `rate.tsx`, `verify.tsx`, `employer/quickhire.tsx`, `employer/quickmatch/[publicId].tsx`, `employer/candidates/[publicId].tsx` | apply the same header/card/empty-state/CTA discipline | every endpoint, action and state |
| Dev surfaces | `dev.tsx`, `design-kit.tsx` | untouched (`dev.tsx` is explicitly not production) | — |

## Conflicts / gaps to flag rather than "fix"

1. **No Ziggers images** — layout fidelity cannot be verified against the reference; recorded (see inventory).
2. **No SWON referral screen** — plan §5L cannot be implemented without inventing a capability (forbidden). Left as a documented gap.
3. **Wallet "bank verification"** in the reference: only remodel it if SWON already exposes it (`earnings.tsx` / payout surface). Audit at Phase 3; do not add a fake control.
4. **Category chips in discovery** must come from the real category catalog; no invented categories.
