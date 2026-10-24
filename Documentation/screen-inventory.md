# SWON — Screen Inventory

**Project:** SWON (WorkBridge)
**Status:** Living document — created 2026-10-11 during the full-product audit
**Last Updated:** 2026-10-11
**Source of truth:** the Expo router tree in `Mobile App/src/app/**` (37 route files) plus the admin console (`Admin/src`). Status legend follows `Documentation/SWON-FRONTEND-AUDIT.md` §4 (`[IMPLEMENTED]` = renders real API data with loading/empty/error states; `[INTERNAL]` = developer-only). Every screen below was re-confirmed against the code during the 2026-10-11 audit; fixes applied in that pass are noted in the Notes column.

## 1. Mobile — shared/auth screens

| Route (file) | Screen | Role | Purpose | Status | Notes (2026-10-11) |
|---|---|---|---|---|---|
| `/` `index.tsx` | Root redirect | all | Token hydrate → route to /login, /role, /worker, /employer, /dev | [IMPLEMENTED] | unchanged |
| `(auth)/_layout.tsx` | Auth stack | guest | Bare stack for the auth group | [IMPLEMENTED] | unchanged |
| `(auth)/login.tsx` | LoginScreen | guest | Phone → POST /auth/otp/request → /otp | [IMPLEMENTED] | P0 keyboard-flap fix (`softwareKeyboardLayoutMode: resize`, tel autofill) + hierarchy polish |
| `(auth)/otp.tsx` | OtpScreen | guest | 6-digit verify, resend cooldown, token store | [IMPLEMENTED] | oneTimeCode autofill hint added |
| `(auth)/role.tsx` | RoleScreen | guest | Pick worker/employer (one role per account) | [IMPLEMENTED] | visual consistency pass |
| `(auth)/profile.tsx` | ProfileScreen | guest | Onboarding form → /me/onboarding | [IMPLEMENTED] | visual consistency pass |
| `jobs.tsx` | Explore (map-first) | worker | Map + bottom-sheet discovery, filters, search | [IMPLEMENTED] | frozen map work preserved; fixed `?q=` param staleness + unsafe tab-context back |
| `job/[publicId].tsx` | Job detail | worker | Full detail, eligibility, welfare, Apply | [IMPLEMENTED] | P1 double-submit fix: stable idempotency key + single-flight Apply |
| `applications.tsx` | My applications | worker | Application list + statuses | [IMPLEMENTED] | unchanged |
| `offers.tsx` | Quick Match offers | worker | Accept/decline flash offers | [IMPLEMENTED] | unchanged (known: shared pending state across cards — see remaining-issues.md #17) |
| `attendance.tsx` | Check-in/out | worker | Event attendance actions | [IMPLEMENTED] | busy-guard added on mark() |
| `earnings.tsx` | My earnings | worker | Earnings list + statuses | [IMPLEMENTED] | unchanged |
| `verify.tsx` | KYC & verification | worker | Submit KYC, consent, status | [IMPLEMENTED] | unchanged (no skeleton yet — remaining-issues.md #19) |
| `rate.tsx` | Ratings | worker/host | Ratings & reputation view | [IMPLEMENTED] | unchanged |
| `complaints.tsx` | Support | shared | Raise + track complaints | [IMPLEMENTED] | unsafe tab-context back fixed |
| `inbox.tsx` | Notifications | shared | Notification inbox | [IMPLEMENTED] | unsafe tab-context back fixed |
| `prefs.tsx` | Preferences | shared | Notification prefs, account settings | [IMPLEMENTED] | Tamil runtime wiring still owner-gated (remaining-issues.md #10) |
| `event-attendance/[publicId].tsx` | Event attendance | shared | Roster view + per-worker attendance | [IMPLEMENTED] | unchanged |
| `worker/_layout.tsx` | Worker stack | worker | Worker area container | [IMPLEMENTED] | P0: role guard added (redirects unauthenticated/mismatched) |
| `worker/index.tsx` | Worker home | worker | Search, categories, rails, week earnings, shortcuts | [IMPLEMENTED] | hardcoded section titles → i18n; mislabelled Retry fixed |
| `worker/profile.tsx` | Worker profile | worker | Edit profile, sessions, logout | [IMPLEMENTED] | flash-timer cleanup |
| `employer/_layout.tsx` | Host stack | host | Host area container | [IMPLEMENTED] | P0: role guard added |
| `employer/index.tsx` | Host dashboard | host | Live jobs, formation snapshot, shortcuts | [IMPLEMENTED] | unchanged (known: formation picks first crew job — remaining-issues.md #20) |
| `employer/jobs.tsx` | My jobs | host | Job lifecycle management | [IMPLEMENTED] | unchanged |
| `employer/post.tsx` | Post job | host | Create job from server catalogs | [IMPLEMENTED] | welfare chips now load (backend /welfare/catalog re-registered) |
| `employer/queue/[publicId].tsx` | Application queue | host | Review, shortlist, hire, reject | [IMPLEMENTED] | P1 duplicate-decision fix (useMutation + disabled buttons) |
| `employer/candidates/[publicId].tsx` | Candidate detail | host | Worker profile in hiring context | [IMPLEMENTED] | unchanged |
| `employer/workers.tsx` | Crew/Formation | host | Crew roster management | [IMPLEMENTED] | unchanged |
| `employer/attendance/[publicId].tsx` | Job attendance | host | Roster attendance + approvals | [IMPLEMENTED] | unchanged |
| `employer/earnings/[publicId].tsx` | Job earnings | host | Per-job earnings + approve | [IMPLEMENTED] | backend approve path now contract-validated |
| `employer/payments.tsx` | Payments | host | Payout records + mark paid | [IMPLEMENTED] | backend mark-paid path now contract-validated |
| `employer/quickmatch/[publicId].tsx` | Quick Match | host | Create/manage flash matches | [IMPLEMENTED] | unchanged |
| `employer/quickhire.tsx` | Quick Hire | host | Direct-hire flow | [IMPLEMENTED] | unchanged |
| `employer/profile.tsx` | Org profile | host | Employer profile + sessions | [IMPLEMENTED] | unchanged |
| `dev.tsx` | Dev tools | internal | Dev-only utilities | [INTERNAL] | unchanged |
| `design-kit.tsx` | Design-kit gallery | internal | Component gallery | [INTERNAL] | unchanged |
| `_layout.tsx` | Root layout | all | Providers, fonts, splash, OfflineBanner | [IMPLEMENTED] | unchanged |

Tab bars: worker = home / explore / work / earnings / profile; host = home / opportunities / workers / payments / profile. `TabBar.tsx` now uses `router.navigate` (no duplicate stack growth).

## 2. Admin console (`Admin/src`, single-page, no router)

| Page | Purpose | Endpoints | Status |
|---|---|---|---|
| Sign-in | Admin OTP sign-in | POST /auth/otp/request, /auth/otp/verify | [IMPLEMENTED] — 2026-10-11: real OTP-entry flow added (dev auto-verify kept for dev) |
| Dashboard | Live counters, donut/bar charts | GET /admin/stats, GET /health (60 s poll) | [IMPLEMENTED] |
| KYC review | Review queues, document preview, decisions | GET /admin/kyc, /admin/kyc/:id, /:docType (blob), POST /admin/kyc/:id/decision | [IMPLEMENTED] — 2026-10-11: stale-pane reset, blob-URL revoke, per-document error+retry |
| Accounts | Search, detail, suspend/reinstate | GET /admin/accounts, POST /admin/accounts/:id/sanctions, reinstate | [IMPLEMENTED] — 2026-10-11: debounced search + stale-response guard |
| Jobs | Search, hide/restore | GET /admin/jobs, POST hide/restore | [IMPLEMENTED] — 2026-10-11: debounced search |
| Complaints | Queue + decisions | GET /admin/complaints, POST /admin/complaints/:id/decision | [IMPLEMENTED] — 2026-10-11: legal-transition list, per-case status reset |
| Payments | Overview, release hold | GET /admin/payments/overview, POST release-hold | [IMPLEMENTED] |
| Config | Platform config flags | GET /admin/config, PUT /admin/config/:key | [IMPLEMENTED] — 2026-10-11: edits reset after save |
| Audit log | Audit search | GET /admin/audit | [IMPLEMENTED] — 2026-10-11: debounced search |

Admin access control is enforced server-side (`@Roles('admin')` on every admin route + global guards in `Backend/src/auth/auth.module.ts`); client checks are additive UX only.

## 3. Screens discovered but not implemented as routes

- Android back handling, deep links: `predictiveBackGestureEnabled: false`; typed routes experiment on. No universal-link config — deep links are NOT IMPLEMENTED.
- Dark mode, language switcher UI: plan items, still PROPOSED (see `UI_IMPLEMENTATION_PLAN.md`, remaining-issues.md #10).
