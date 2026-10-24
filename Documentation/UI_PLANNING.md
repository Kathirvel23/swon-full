# SWON UI Remodeling Plan — Competitor-Informed, Functionality-Preserving

**Document:** `UI_PLANNING.md`  
**Purpose:** Remodel the existing SWON mobile app UI using the supplied Ziggers screenshots as a layout and component reference while preserving SWON's existing green/teal theme, product identity, functionality, backend integration, navigation semantics, and current business rules.

**Execution mode:** UI-only implementation. Do not begin until the coding agent has audited the current codebase and produced a screen-to-component mapping.

---

## 1. Mission and non-negotiable scope

Remodel the existing SWON React Native / Expo application so that its screen arrangements, component patterns, information hierarchy, card layouts, forms, profile sections, empty states, wallet layout, settings layout, and navigation presentation are strongly inspired by the supplied Ziggers screenshots.

This is **not** a theme replacement. Ziggers is the reference for *layout and component arrangement only*. SWON must retain its existing classic green/teal visual identity.

### Absolutely preserve

- SWON brand name, wordmark/logo, app identity, product terminology, and existing content unless a layout adaptation requires moving content.
- Existing primary green/teal palette and semantic color tokens. Do not replace the SWON palette with Ziggers' brown, cream, black, or gold palette.
- Every existing screen and route.
- Current authentication and OTP behavior, including MSG91 integration and the existing API contracts.
- Current role selection, worker and employer account model, role switching, and role-specific navigation.
- Existing API calls, request/response formats, server validation, state management, persistence, session handling, and error handling.
- Existing job discovery, filtering, applications, assignments, attendance, proof-of-work, earnings, payouts, bank verification, KYC, referrals, notifications, profile, settings, help, and admin functionality wherever implemented.
- Current navigation routes, deep links, tab destinations, back behavior, and access control.
- Existing accessibility behavior, localization hooks, and test coverage.
- Current production configuration and environment variables.

### Do not

- Rewrite business logic or refactor backend/API layers as part of this task.
- Change endpoints, HTTP methods, payloads, database schema, authentication rules, OTP provider, security rules, permissions, or payment flows.
- Add fake functionality, demo-only screens, fake API data, hardcoded success responses, or fabricated statistics.
- remove, rename, merge, or silently hide existing screens or actions.
- Copy Ziggers' logo, name, proprietary wording, exact brand assets, or distinctive branding. Use SWON assets and SWON copy.
- replace SWON's green/teal theme with the reference app's brown/gold/cream theme.
- treat a screenshot as evidence that a capability exists in SWON. Map reference UI patterns to actual existing SWON capabilities.
- claim the app has been tested or completed unless tests and runtime checks actually pass.

**If a proposed layout appears to require a functional change, stop and document the conflict. Keep the existing behavior and ask for approval rather than changing it.**

---

## 2. Source materials and evidence hierarchy

Use the following in this order:

1. **Current SWON source code** — source of truth for functionality, routes, permissions, API behavior, validation, and actual available capabilities.
2. **`Current-App-UI-Prototype.html`** — supplied interactive prototype representing approximately the current SWON UI. It declares that it represents 37 mobile routes plus an admin console and uses SWON design tokens, screen chrome, tab bars, and copy. Treat it as a visual/navigation aid, not as authority to change runtime behavior.
3. **Ziggers screenshots supplied by the product owner** — reference for visual composition and component placement only.
4. **This plan** — implementation boundaries and audit requirements.

The supplied Ziggers screenshots currently cover these visible screens/states:

- Phone number entry / registration start, with optional referral code.
- OTP entry / verification.
- Worker home with profile-completion prompt, available balance, quick actions, map/nearby jobs, and bottom navigation.
- My Zigs with Applied, Active, and History tabs, including empty states.
- Wallet with balance, available/pending amounts, bank verification panel, and recent transactions empty state.
- Worker profile with rating, job count, KYC summary, profile actions, account links, role switching, and logout.
- Edit Profile with avatar/banner, basic information, contact details, DOB, gender, address, professional summary, skills, about section, portfolio URLs, and save action.
- Refer & Earn with reward explanation, earnings/network metrics, referral code, share action, and reward history.
- Settings with language, role switching, worker KYC, employer business/KYC, push notifications, promotional offers, nearby job alerts, location access, and support.
- My Performance with earnings, completed jobs, active/total/hours metrics, trust score, rating, on-time rate, and cancellation rate.

These screenshots do **not** establish the full Ziggers screen inventory or prove that each reference feature exists in SWON. Inspect the actual SWON routes and source before mapping.

---

## 3. Required first step: audit before editing

Before modifying any file:

1. Confirm repository root and inspect `git status`, current branch, and existing uncommitted changes. Do not discard, reset, stash, overwrite, or reformat unrelated work.
2. Read project instructions such as `AGENTS.md`, README, architecture notes, and existing UI guidelines if present.
3. Confirm the app's current framework/version and identify:
   - navigation library and route definitions;
   - shared screen/layout components;
   - tab bars and headers;
   - design tokens/theme files;
   - shared buttons, cards, fields, chips, status badges, dialogs, bottom sheets, and empty states;
   - authentication and OTP screens;
   - worker and employer screen groups;
   - profile, wallet/earnings, referrals, settings, KYC, notifications, and support screens;
   - existing tests and screenshot/e2e tooling.
4. Read the supplied HTML prototype and record its screen IDs, navigation destinations, reusable UI patterns, and any differences from the actual source code.
5. Build a **screen inventory** of every existing route, including route name, role, current component/file, key actions, data dependencies, and current status.
6. Capture baseline screenshots of all accessible existing SWON screens before changing them. If a route cannot be reached, document why rather than fabricating a screen.
7. Create a mapping table from each existing SWON screen to the closest applicable reference layout and list any SWON-specific sections that must remain.
8. Only after this audit, begin implementation.

Do not pause to ask the owner to re-confirm information that is already present in the codebase or supplied materials. If something is genuinely ambiguous and affects functionality, document the uncertainty and ask a focused question.

---

## 4. Visual direction: preserve SWON's existing theme

### 4.1 Theme rules

Use the current theme source as the authority. The supplied prototype currently identifies these light-theme tokens:

- Primary: `#0F766E`
- Primary dark: `#115E59`
- Primary deep: `#0B4540`
- Primary light: `#CCFBF1`
- Tint: `#EFFCF9`
- Canvas: `#F6F3EC`
- Card: `#FFFFFF`
- Line: `#EFEAE0`
- Border: `#E4DDD0`
- Text: `#10201E`
- Muted text: `#4F5F5C`
- Success: `#15803D`
- Warning: `#B45309`
- Danger: `#B91C1C`
- Info: `#1D4ED8`

**Verify these values against the current theme file before using them.** Do not copy the values blindly if the current runtime theme has changed since the prototype was made. Do not scatter raw hex values throughout screen components. Reuse the existing tokens and semantic status colors.

### 4.2 Preserve design-system characteristics

- Keep SWON's green/teal identity, current typography system, logo, icon style, semantic status colors, and current light/dark behavior.
- Reuse existing spacing, radius, elevation/shadow, and typography tokens where they remain suitable.
- Adapt reference layouts to SWON tokens: reference dark cards become SWON-primary/dark-teal cards; selected tabs use SWON primary; status indicators retain SWON semantic colors.
- Maintain strong contrast, readable labels, comfortable touch targets, keyboard-safe forms, and scrollability on small Android screens.
- Do not add gratuitous gradients, colors, or new font families simply to imitate the competitor.
- Do not use competitor assets or copy its exact branding.

### 4.3 Layout inspiration to apply

Use the reference app's component *patterns*, adapting them to SWON:
- clearer top-level screen titles and back navigation;
- compact profile headers with role labels;
- prominent primary task cards;
- grouped summary metrics;
- consistent card padding and rounded corners;
- clear status chips;
- well-defined empty states with an icon, explanation, and relevant action;
- segmented tabs for Applied / Active / History where SWON has equivalent states;
- grouped account/profile action rows with icons and chevrons;
- consistent form sections with labels and correctly typed controls;
- explicit pending/available/paid distinctions for financial data;
- clear CTA hierarchy;
- consistent bottom navigation for each role;
- proper safe-area handling and responsive vertical scrolling.

Do not force every reference pattern onto every screen. Apply only when the pattern fits the existing SWON route and capabilities.

---

## 5. Screen-by-screen remodeling requirements

The following are layout requirements, not requests to change functionality. For every screen, first locate its existing SWON implementation and map the reference pattern to actual supported data/actions.

### A. Login / phone entry

Reference pattern:
- Brand area at the top.
- Clear headline and short supporting message.
- Phone-number field with country code visually separated from the number input.
- Optional referral code in an expandable row if SWON already supports referral entry at this point.
- Large primary CTA.
- Appropriate legal/consent links and supporting trust information if currently available.

SWON implementation requirements:
- Keep the SWON logo and current green/teal theme.
- Preserve the existing phone validation, country-code handling, OTP request, loading state, error messages, rate limits, and API call.
- Do not hardcode a phone number.
- Do not add Google/Apple/Facebook sign-in unless it already exists and works.
- Make the keyboard, safe area, loading and disabled states look intentional.

### B. OTP verification

Reference pattern:
- Back control.
- SWON brand mark/title and concise security description.
- Clear message identifying the destination phone number, using the existing masked/unmasked behavior.
- Digit boxes or current OTP control presented cleanly.
- Resend countdown and resend action.
- Helpful failure/expired-code messages.

SWON implementation requirements:
- Preserve the existing OTP length, input behavior, autofill behavior, resend timer, rate limiting, provider integration, verification API, navigation, and error states.
- Never display a development OTP, real OTP, Authkey, token, or secret in the production UI.
- Do not alter MSG91 or any other authentication logic.
- Do not add fake verification or bypass authentication.

### C. Role selection and onboarding

Reference pattern:
- Clear role cards, descriptive labels, and concise explanation of each role.
- Profile-completion form grouped into sensible sections.
- Clear progress or step indication when the existing onboarding is multi-step.

SWON implementation requirements:
- Preserve SWON's actual roles and their terminology. The HTML prototype uses Worker and Host; the live product may use Worker and Employer. Confirm the codebase's source of truth and do not rename roles for visual similarity.
- Preserve onboarding fields, validation, upload behavior, role permissions, and submit API.
- Do not turn a one-role account into a multi-role account or vice versa.
- Make incomplete-profile requirements visible without blocking unrelated actions unless the existing rules already block them.

### D. Worker home

Reference pattern:
- Compact profile greeting and notification action.
- Search field that navigates to the existing job search route.
- Profile/KYC completion banner when relevant.
- Prominent balance/earnings summary, but only if those data already exist and are intended for home.
- Quick-action tiles for existing worker routes.
- Nearby jobs/map area only if SWON already provides location-based discovery.
- Nearby/recommended job list with pay, location, date/shift, and current status where available.
- Bottom navigation aligned with the current worker navigation model.

SWON implementation requirements:
- Keep all current SWON home sections and actions, including the current "Your Flock" or other existing SWON copy unless product copy is separately approved.
- Preserve the data source and permissions for map/location features.
- Do not invent worker counts, balance figures, recommendations, or job data.
- Do not make the map merely decorative if it currently supports interactions.
- Maintain scroll behavior and ensure the bottom tab bar does not cover content.

### E. Job discovery / Explore

Reference pattern:
- Search input at the top.
- Category chips or horizontal category filters where equivalent filters already exist.
- Location and filter actions.
- Readable job cards with title, employer, location, compensation, schedule, and relevant status/metadata.
- Bookmark/save affordance only if the app already supports it.
- Clear loading, no-results, error, and retry states.

SWON implementation requirements:
- Preserve existing filter parameters, query state, pagination/infinite scroll, sorting, saved-job behavior, and navigation into job details.
- Do not invent new job categories or filters without matching backend support.
- Keep the existing worker tab destinations and route names.
- If the actual SWON design has an Explore route separate from the Jobs route, respect the codebase's existing navigation rather than duplicating a screen.

### F. Job details and application

Reference pattern:
- Prominent job title and employer/host.
- Compensation and shift information easy to scan.
- Location, date/time, duties, skills, dress code, and other requirements grouped clearly.
- Primary CTA visually distinct from secondary actions.
- Application/assignment status clearly visible.

SWON implementation requirements:
- Retain every existing field, eligibility rule, application action, confirmation, cancellation/withdrawal rule, and error state.
- Preserve the actual lifecycle/status values used by the backend.
- Do not convert an application into a confirmed assignment just because the reference app uses different wording.
- Preserve any existing job detail map, contact/privacy behavior, and attendance requirements.

### G. My Work / assignments

Reference pattern:
- Segmented tabs equivalent to Applied, Active, and History when supported by SWON.
- Clear active tab indication.
- Assignment cards/status rows.
- Purposeful empty states with relevant action to find work.
- Distinguish application, assigned, active, completed, cancelled, rejected, and other states using actual backend status values.

SWON implementation requirements:
- Map tabs to the existing SWON work/application/attendance routes and statuses.
- Preserve query filters, status logic, refresh behavior, and data fetching.
- Empty states must be driven by real data, not a hardcoded empty array.
- Avoid duplicating the same assignment across incompatible status tabs.

### H. Attendance / check-in / check-out / proof of work

Reference pattern:
- Current assignment context, date/shift, status, and the next allowed action clearly visible.
- Clear location/permission status and explanatory messages.
- Proof upload area with current upload state.
- Strong primary action for the currently valid transition.

SWON implementation requirements:
- Do not change attendance lifecycle, GPS/geofence rules, permission prompts, check-in/check-out APIs, proof requirements, timestamps, or duplicate-submission prevention.
- Keep all server-side validation and authorization.
- Do not fake GPS success or show a completed state before the backend confirms it.
- Make offline, denied permission, upload failure, and invalid state messages clear without changing their underlying behavior.

### I. Earnings / payouts / wallet

Reference pattern:
- Prominent balance card.
- Distinct Available and Pending amounts.
- Bank account verification status and action.
- Recent transactions section with a clear empty state.
- History link or list where supported.

SWON implementation requirements:
- Preserve SWON's actual ledger/payment model, available/pending/paid calculations, payout rules, bank verification process, transaction IDs, refresh behavior, and payment-provider integration.
- Never calculate or display financial totals using UI-only assumptions.
- Do not change whether funds are available, pending, approved, held, or paid.
- If SWON does not have a feature present in the reference wallet, do not add a fake control for it. Document the gap.

### J. Profile

Reference pattern:
- Profile header with avatar, name, role, rating and job count where those metrics exist.
- Profile completeness/KYC summary.
- Grouped navigation rows with icons and chevrons.
- Clearly separated destructive/logout action.

SWON implementation requirements:
- Preserve all existing profile information, edit actions, KYC links, settings, help, referral, payment history, role switch, logout, and other routes.
- Keep the current role-specific account permissions.
- Use live data from the current user/profile state.
- Do not expose personal data unnecessarily in headers or summaries.

### K. Edit Profile

Reference pattern:
- Avatar/banner area.
- Grouped sections such as Basic Information, Personal Details, Address, Professional Information, Skills, About, and Portfolio, adapted to SWON's actual fields.
- Properly labeled inputs, date pickers, selectors, multiline fields, and upload controls.
- Save action with clear validation and progress state.

SWON implementation requirements:
- Preserve existing field names, required/optional rules, validation constraints, upload storage, save endpoint, error handling, and profile-refresh behavior.
- Do not add DOB, gender, address, skills, portfolio, or other fields unless they already exist in the actual SWON data model or have separately been approved.
- Do not remove existing SWON fields merely because they are absent from the reference screenshot.
- Preserve keyboard avoidance, scroll-to-focused-field behavior, and save button accessibility.

### L. Refer & Earn

Reference pattern:
- Clear reward explainer.
- Referral earnings and network metrics.
- Referral code in a copyable area.
- Share action.
- Rewards/history navigation.

SWON implementation requirements:
- Preserve the current referral eligibility, attribution, reward amounts, limits, invite links/codes, share-sheet behavior, and backend calculations.
- Never copy the competitor's reward amounts or referral conditions.
- Do not display placeholder earnings/network counts as real data.
- Keep code copying and share actions functional.

### M. Settings

Reference pattern:
- Group settings by section, such as Language, Preferences, and Support.
- Each row has a clear label, current value/status, and chevron or toggle.
- Role switching and KYC entries are easy to find.
- Notification and location toggles clearly indicate their current state.

SWON implementation requirements:
- Preserve all current settings, persisted values, permission behavior, notification preferences, language handling, and support routes.
- A toggle must reflect actual persisted/system permission state; do not build decorative toggles.
- If language choices are implemented, keep the existing supported languages only. Do not add new translations as part of this UI-only task.
- Role switching must use the existing flow and permissions.

### N. Performance / trust metrics

Reference pattern:
- Main earnings/completed-work summary.
- Compact metric tiles.
- Trust/rating/on-time/cancellation metrics in a grouped card with labeled progress bars where appropriate.

SWON implementation requirements:
- Only display metrics that exist and are returned by the actual data source.
- Preserve calculation rules and empty/unknown values.
- Do not show 100% trust, 5.0 rating, or 0% cancellation by default if those are merely sample values.
- Provide accessible textual labels for all chart/progress indicators.

### O. Notifications, help, transactions, KYC, role switch, and remaining screens

- Apply the same reference principles consistently: clear title/header, grouped content, consistent cards, readable statuses, purposeful empty states, and clear action hierarchy.
- Preserve all existing SWON screens, including any not represented in the Ziggers screenshots.
- Do not skip admin or desktop routes if they are part of the app scope. The HTML prototype includes an admin console; confirm whether it is part of this remodeling assignment and keep its current functionality unchanged.
- Document screens that lack a suitable competitor analogue and improve them using SWON's own design system rather than forcing an unrelated layout.

---

## 6. Reusable component strategy

Prefer improving shared components over copying styling into every screen.

Audit and, where useful, standardize existing components for:

- Screen container and safe-area handling
- Screen header / back button / title / subtitle
- Role-aware bottom tab bar
- Primary, secondary, ghost, and destructive buttons
- Text inputs, phone input, OTP input, select controls, date picker, multiline input
- Standard card and highlighted summary card
- Metric tile
- Job card
- Assignment card and status badge
- Section heading
- Segmented tabs
- Profile/avatar header
- Settings/action row
- Empty state
- Loading skeleton/spinner
- Inline error/warning/success banner
- Confirmation dialog and bottom sheet
- File/photo upload row
- Transaction row
- Accessible progress bar

Rules:
- Reuse current components and APIs if they already meet requirements.
- Do not create duplicate component libraries with slightly different behavior.
- Avoid an app-wide rewrite if localized component updates can achieve the design.
- Keep shared component props backward-compatible unless every call site is deliberately updated and verified.
- Keep semantic status colors centralized.
- Avoid hardcoded dimensions that break on different screen sizes.
- Keep icons consistent with the existing icon package.
- Do not introduce a new UI library or dependency unless necessary; if needed, explain why and get approval before adding it.

---

## 7. Implementation order

Work in small, verifiable phases. Do not make a giant unreviewed change across all files.

### Phase 0 — Baseline and inventory
- Inspect repository, instructions, routes, tokens, components, tests, and prototype.
- Capture baseline screenshots.
- Create screen inventory and mapping matrix.
- Record all existing uncommitted changes.

### Phase 1 — Shared visual primitives
- Align shared spacing, cards, buttons, headers, fields, chips, empty states, and role-aware tabs with the layout direction.
- Preserve theme tokens and all existing props/behaviors.
- Verify representative worker and employer screens.

### Phase 2 — Authentication and onboarding UI
- Login, OTP, role selection, profile setup.
- Test actual OTP flow and existing navigation without modifying authentication logic.

### Phase 3 — Worker core UI
- Home, Explore/jobs, job detail, application, My Work, attendance, proof-of-work, earnings/wallet, profile, edit profile, performance, referrals, settings, KYC, notifications, support, and remaining existing routes.

### Phase 4 — Employer core UI
- Home/dashboard, job creation/edit, opportunities/job list, applicants/workers, assignment/attendance views, payments, profile, KYC, settings, notifications, and remaining existing routes.

### Phase 5 — Remaining screens and polish
- Apply consistent layout to every other existing screen and empty/loading/error/modal state.
- Confirm the admin console separately if in scope.

### Phase 6 — Regression and evidence
- Run type checks, lint, unit tests, and relevant integration/e2e tests using the project's existing scripts.
- Launch the app in the supported development environment.
- Capture screenshots of the remodeled screens and compare them to baseline.
- Test representative workflows end to end.
- Fix UI regressions without changing business behavior.

The agent may adjust the phase order to match repository architecture, but must document the reason and maintain the same scope boundaries.

---

## 8. Required functionality-preservation safeguards

Before and after each phase, verify the following:

### Authentication
- Phone validation and OTP request still work.
- OTP resend, expiry, incorrect-code, loading, and network-error states remain intact.
- Session restoration and logout still behave as before.
- No authentication secrets are placed in client-visible code.

### Navigation
- Every current route remains reachable according to existing permissions.
- Back navigation and tab navigation behave as before.
- Worker and employer tabs open the correct existing routes.
- No dead buttons or visual-only controls are introduced.

### Data and state
- Existing API requests and payloads remain unchanged.
- Form validation and server error display remain intact.
- Loading, empty, success, retry, and error states are preserved.
- Refresh, pagination, filters, and persistent preferences continue to work.
- Financial and performance values come from existing sources.

### Security and permissions
- Existing authorization and role gating remain unchanged.
- Sensitive personal, KYC, payment, and location information is not exposed in new places.
- Location and notification permissions are requested and represented according to existing logic.
- No bypasses or development-only shortcuts are introduced.

### Compatibility
- Test small and large Android screen sizes where possible.
- Check status bar, navigation bar, keyboard, safe areas, scroll areas, and bottom tab overlap.
- Check long names, long job titles, missing avatars, large text, empty lists, and error banners.
- Keep existing accessibility labels and touch targets; add labels where UI refactoring requires them.

---

## 9. Acceptance criteria

The task is complete only when all applicable criteria are met:

1. Every existing SWON screen has been inventoried and assigned an explicit decision: remodeled, retained with reason, blocked, or not currently implemented.
2. The UI uses Ziggers-inspired layout patterns without copying its theme or brand.
3. SWON's green/teal palette and semantic design tokens remain intact.
4. Existing functionality, API contracts, navigation, authentication, role permissions, business rules, and data behavior are preserved.
5. No existing action has been removed, disabled, or replaced with a fake action.
6. Empty, loading, error, success, and populated states are handled consistently.
7. All relevant existing automated tests pass, or failures are clearly documented with evidence and cause.
8. The app builds and launches in the expected development environment.
9. Representative worker and employer journeys pass regression checks.
10. Before/after screenshots and an implementation report are delivered.
11. The final report lists files changed, reusable components updated, routes checked, tests run, failures or limitations, and any unresolved questions.
12. No unrelated files, configuration, secrets, or business logic were changed.

Do not report full success if only some screens were implemented or testing could not be performed.

---

## 10. Required deliverables

Create or update documentation under the project's existing documentation convention. If no convention exists, use a suitable `Documentation/UIRemodel/` directory.

Required files:

- `UI_PLANNING.md` — this plan, updated with repository-specific findings.
- `screen-inventory.md` — all current routes, roles, components, and states.
- `reference-mapping.md` — Ziggers reference pattern → existing SWON screen/component → planned UI change → functionality that must remain.
- `implementation-report.md` — files changed, work completed, tests, screenshots, blockers, and remaining work.
- `screenshots/before/` and `screenshots/after/` — screen captures where feasible.
- `regression-checklist.md` — workflows and outcomes.

If the project uses a different established documentation structure, follow it and document the paths. Do not duplicate the same document in several locations.

---

## 11. Coding-agent execution prompt

Use the following as the task prompt after saving this plan in the repository:

> **Task: Remodel SWON's existing mobile UI using the supplied Ziggers screenshots as layout references, while preserving SWON's current green/teal theme and all functionality.**
>
> Read `UI_PLANNING.md` completely before editing. Inspect the repository instructions, `git status`, navigation/routes, shared components, design tokens, tests, and `Current-App-UI-Prototype.html`. The current HTML prototype is a visual/navigation reference; actual source code is authoritative for functionality.
>
> This is a UI-only task. Do not change API contracts, endpoints, payloads, backend code, database schema, authentication/OTP/MSG91 behavior, session handling, navigation semantics, permissions, role rules, payment calculations, KYC rules, job/application/attendance lifecycles, validation, data persistence, or business logic. Preserve every existing route and action. Do not fabricate features or data.
>
> Use the supplied Ziggers screenshots only for layout and component inspiration. Preserve SWON's current brand, green/teal color system, theme tokens, typography and semantic status colors. Verify current tokens in source before use; do not copy Ziggers' brown/cream/gold theme or brand assets.
>
> Start with an audit. Record existing git changes and do not overwrite unrelated work. Inventory every route and its role, current component/file, actions, data dependencies, and states. Capture baseline screenshots where possible. Map each existing screen to a reference pattern or explain why it has no suitable analogue. Save the inventory and mapping before implementation.
>
> Then implement incrementally, prioritizing reusable shared components and working in small phases. Use the screen-specific requirements and safeguards in this plan. Keep existing props and behavior compatible. If a visual request conflicts with existing behavior, preserve behavior and document the conflict; do not make a silent functional change.
>
> After each phase, run relevant checks. At the end, run the project's existing type checks, lint, tests, build, and app launch checks as available. Test authentication, worker navigation, employer navigation, job discovery/application, assignment/attendance, wallet/payout, profile/KYC, role switching, and other relevant flows without changing production data or triggering irreversible financial actions. Use test accounts and safe test data.
>
> Deliver `screen-inventory.md`, `reference-mapping.md`, `implementation-report.md`, `regression-checklist.md`, and before/after screenshots following the documentation conventions described in the plan. Report precisely what was tested and what was not. Do not claim success for unverified screens.
>
> **Stop and ask for approval before adding dependencies, changing backend behavior, changing data models, altering authentication/payment/KYC logic, or implementing a reference capability that SWON does not currently support.**

---

## 12. Final instruction

The objective is **a comprehensive UI remodeling of the existing SWON app, not a rewrite of the product**. First understand the existing implementation, then reorganize and restyle its UI using the reference patterns, retain SWON's green/teal theme, and verify that the original app still works.

---

## 13. Repository-specific findings (added 2026-10-19, Phase 0 audit)

Recorded by the coding agent after auditing this repository. Full detail in `Documentation/UIRemodel/`.

1. **Stack (verified):** Expo `~57.0.27`, React Native `0.86.3`, expo-router `~57.0.25`, reanimated `4.5.1`; new architecture, Hermes and edge-to-edge all enabled. Navigation is expo-router file routes under `Mobile App/src/app/`, with role-aware bottom tabs in `src/components/TabBar.tsx` (worker: Home `/worker`, Explore `/jobs`, Work `/attendance`, Earnings `/earnings`, Profile `/worker/profile`; host: Home `/employer`, Opportunities `/employer/jobs`, Workers `/employer/workers`, Payments `/employer/payments`, Profile `/employer/profile`).
2. **Theme verified, not assumed:** every §4.1 token matches `Mobile App/src/constants/theme.ts` (plus `Spacing`, `Radius`, `Touch.min = 48`, `Elevation`, and a dark variant). Use those tokens; no raw hex in screens.
3. **Route count:** 37 route files — 21 shared/auth, 3 worker-owned + 12 employer-owned, 2 dev-only (`/dev`, `/design-kit`). Full table in `screen-inventory.md`.
4. **Reference images missing:** the Ziggers screenshots are **not in the repository**. The prototype `Documentation/Current-App-UI-Prototype.html` is present. Per §3.8 this is recorded as a limitation: layouts follow the §4.3 pattern list and the prototype, and must be re-checked if the images arrive.
5. **No referral screen exists** — §5L cannot be implemented without inventing a capability (§1 "Do not" / §11 stop-and-ask). Logged as a gap.
6. **Existing tests:** 4 mobile test files (`src/lib/__tests__/*.test.ts`, `src/store/__tests__/session.test.ts`); checks available are `npx tsc --noEmit` and `npx expo lint`.
7. **Build environment constraint:** the host has ~7.2 GB RAM. Packaging the ~115 MB release APK failed with `java.lang.OutOfMemoryError: Java heap space` under the previous `-Xmx2048m`. Mitigation: `android/gradle.properties` heap raised to `-Xmx3072m -XX:MaxMetaspaceSize=768m`, and the emulator should be stopped during release builds. This is build configuration only — no app behaviour changed.
8. **Pre-existing uncommitted work:** 299 entries before this task (backed up; listed in the Phase 0 backup). None discarded, reset or reformatted.
9. **Verification environment:** Android emulator `swon16` (`emulator-5554`) runs the production build for before/after screenshots; the backend is the deployed `api.swon.in`. Baseline captures live in `Documentation/UIRemodel/screenshots/before/`.
