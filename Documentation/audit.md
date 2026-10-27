# WorkBridge — Project Audit

**Project:** WorkBridge (working name — not final brand)
**Version:** V1
**Status:** In Development
**Last Updated:** 2026-10-11

## Current Progress

Overall Project Progress: **95%** (15 of 15 modules built: H1 Authentication & Account, H2 User & Profile Management, H3 KYC & Verification, H4 Job Management, H5 Job Discovery, H6 Application Queue & Hiring, H7 Crew Management, M5 Safety & Welfare, H8 Attendance & Work Tracking, H9 Payment & Earnings, M1 Workforce Matching + Quick Match, M2 Notifications incl. prefs, M3 Ratings & Reputation, M4 Complaints & Support, plus the full admin console. The reserved ~5% is owner-only: SMS provider + DLT, app-store accounts, launch sign-off; owner testing pass follows immediately)

### Current Phase
Phase 4 (Implementation) — **build complete: 15/15 modules at 95%** (full close-out entry at the end of this file). UI/UX design-implementation track opened 2026-09-28: a 12-factor status audit of the shipped UI scored **overall 3/10** (motion 0, graphics 1, theme 2 — foundation-grade by design), and `Documentation/UI_IMPLEMENTATION_PLAN.md` was written **PROPOSED**: scorecard with re-runnable ≥9 acceptance tests + build order U1–U12 (tokens → design-kit gallery → 24-component library → tab navigation → 28-screen migration → motion → icons/QR/charts → five states → accessibility → Tamil → admin → re-rate).

### Current Focus
Owner review of the UI implementation plan — six PROPOSED defaults sit in its §4 (icon set, QR rendering vs camera scan, dark mode, system fonts, Tamil wording approval, haptics skip). On approval, U1 (design tokens into `src/constants/theme.ts`, verbatim from UI_UX_DESIGN.md §2) starts first because every later batch depends on it. The owner's hands-on testing pass of the finished app runs alongside. NOTE before money is real: re-sign Gate 0 (architecture) remains outstanding.

### Progress Methodology (defined 2026-09-24 — will not change day to day)
- Basis: approved V1 scope = 15 modules (H1–H9 + M1–M6), **equal weight**, each ≈ 6.67%.
- Overall = completed modules ÷ 15.
- A module counts toward completion only when implemented and validated per the agreed criteria — never because a screen, button, or mockup exists.
- Planning/design phases (context, architecture, data/API design, UI/UX) are tracked as phase milestones below; they do not move the module percentage.

---

## 2026-09-24

### Completed
- **Project context/foundation phase.** Shared understanding established from the project brief: three roles (Worker/Employer/Admin), the full lifecycle (register → profile → KYC → job → discovery → application → queue → hiring → crew → attendance → completion → payment → rating), V1 scope (H1–H9 core, M1–M6 medium, L1–L4 deferred), terminology definitions, prototype-is-reference-only rule, and the source-of-truth hierarchy.
- **Architecture & technical planning phase — full V1 blueprint drafted** in `ARCHITECTURE.md` (all 36 required sections), including:
  - System boundaries (mobile / backend / database / external services, responsibilities only — no vendors chosen)
  - Architecture evaluation: options A–D assessed; recommendation = modular monolith backend + single REST API + MySQL 8 + RN/Expo clients + separate admin web app, justified against V1's transactional core chain
  - Technology stack proposals with alternatives (backend framework candidates evaluated: NestJS / Laravel / Django / bare Node — owner decision required)
  - Mobile conceptual architecture (navigation, screens, state kinds, API layer, services, cross-cutting rules)
  - Module architecture for **all 15 V1 modules** (purpose, responsibilities, users, inputs, outputs, dependencies, data ownership, rules, states, security, failure scenarios, extension points)
  - Navigation model (role-based Expo Router groups; admin = separate web app proposal)
  - **14 business workflows** documented with actor/trigger/preconditions/steps/transitions/validation/failures/notifications/data changes
  - **7 state machines** (Job, Application, Attendance, Payment + KYC, Account, Complaint) with transition tables, actors, validations, side effects
  - Conceptual domain model (14 core entities, supporting/future entities, ownership, cardinality, lifecycle) — no SQL written
  - API architecture (17 domains, conventions, authn/authz, request/response, validation, errors)
  - Authorization model (RBAC + ownership policy matrix, additional permissions identified)
  - Matching architecture (deterministic filters + weighted scoring, weights proposed summing to 100, explainability, fallback ladder, cold-start handling)
  - Quick Match architecture (wave-based time-boxed offers reusing the transactional hire command; shortfall handling; duplicate-hire prevention)
  - Location architecture (basic location for V1, no map SDK dependency)
  - Attendance architecture (server-signed rotating QR tokens, manual-roster fallback, fraud/duplicate/offline/correction/approval rules)
  - Payment architecture (earnings calculation vs processing vs confirmation vs history; record-only V1 proposal)
  - KYC architecture (states, admin review, document security, data separation from profile)
  - Notification architecture (event → channel matrix, outbox-based async dispatch)
  - Security, error handling, offline strategy, observability & audit (ops logs vs business audit separated)
  - Testing strategy (unit/integration/contract/E2E journey/role matrix/state-transition; mandated full-journey test specified)
  - Development environment (required/recommended/optional), dependency strategy (evaluated, small set), environment management, versioning, future extensibility seams
  - **23 Architectural Decision Records** (decision/reason/alternatives/trade-off/consequence) with status marks
  - V1 scope confirmation table + **15-entry risk register**
  - Consolidated register of **26 open architectural questions** with PROPOSED / UNKNOWN / REQUIRES OWNER DECISION statuses (`ARCHITECTURE.md` §36a)
- **Project-management artifacts created:** `audit.md` (this file) and `client-progress.md`.
- **Execution plan drafted:** `EXECUTION_PLAN.md` (v1.0) derived from ARCHITECTURE.md — 8-phase gated model (Gate 0 architecture approval → Data & API Design → Structure & Environment → UI/UX ∥ → Implementation → Hardening → Launch → Post-launch), implementation Waves 0–7 mapped to modules H1–H9/M1–M6 with dependencies, sizes and exit criteria, standard per-wave execution sequence (contracts → domain+tests → API → notifications → UI → E2E → audit), decision deadlines for the 26 open questions, owner-input calendar, Definition of Done tied to the progress methodology, progress forecast per wave (13% → 100%), and plan-level risk controls.

### Decisions
- No new decisions confirmed in this session — owner directions remain the only CONFIRMED anchors: RN + Expo + TypeScript client, MySQL preference, V1 module scope, server-authoritative client/server separation, prototype ≠ production architecture.
- Proposals now awaiting owner approval (top of list): backend framework (NestJS recommended), modular monolith, phone-OTP auth with no passwords, admin as a separate web app, record-only payment model in V1, deterministic rule-based matching with the proposed weights, rotating-QR attendance with manual fallback, REST `/api/v1`.
- Progress methodology fixed: equal weight across 15 V1 modules (see header).
- **Future project structure (owner direction):** once implementation starts, the repository is arranged as `WorkBridge/ → Mobile App (React Native + Expo + TypeScript) · Backend (API per ARCHITECTURE.md) · Database (MySQL) · Documentation (architecture.md, audit.md, client-progress.md)` — recorded as ADR-024 in ARCHITECTURE.md. Not scaffolded yet; the three root documents move into Documentation/ at scaffold time.

### Issues / Notes
- No application code, database schema, API implementation, project scaffold, or dependencies were created — per phase rules (architecture ≠ implementation).
- 15 risks logged in `ARCHITECTURE.md` §35 — the high-impact ones needing owner awareness: payment/PPI licensing if money is handled directly, Aadhaar/UIDAI storage rules, DPDP Act consent/data-minimization obligations, OTP/SMS fraud and DLT template rules, prototype-vs-production expectation drift.
- Scope questions surfaced during architecture that need explicit calls: chat in M3, multi-day jobs, dual-role accounts, KYC gate policy, geofence requirement for attendance, iOS in V1.

### Next
- Owner reviews `ARCHITECTURE.md`; work through §36a open questions top-down.
- Approve/adjust ADRs (flip PROPOSED → CONFIRMED or substitute decisions — recorded here when taken).
- After approval: **Data & API Design phase** (ERD + column-level schema + endpoint contracts + finalized state machines) — still no code until that too is approved.
- On implementation approval: create the top-level structure per ADR-024 (Mobile App / Backend / Database / Documentation) and move the three root documents into Documentation/.
- Owner: review `EXECUTION_PLAN.md` together with `ARCHITECTURE.md` §36a — **Gate 0 approval** is what unlocks Phase 1 (Data & API Design); no code before then.

---

## 2026-09-25

### Completed
- **Owner issued the EXECUTION START prompt** — implementation begins ahead of Phase 1 under that explicit instruction. Workspace restructured per ADR-024: `WorkBridge/ → Mobile App/ · Backend/ · Database/ · Documentation/`; all four project documents moved into `Documentation/` (`ARCHITECTURE.md` → `architecture.md`).
- **Mobile app scaffolded (`Mobile App/`):** Expo SDK 57 + React Native 0.86 + TypeScript (strict) + Expo Router. Routes: dev-hub `index`, `(auth)/login`, `worker/`, `employer/` (plain directories for deterministic URLs — multiple group `index` routes would collide at `/`; same role-gated-stack behavior as architecture §10). Foundation layers: typed API client (success/error envelope + `AppError`), Zustand session store (SecureStore on device, in-memory for web preview only), `EXPO_PUBLIC_*` env config, i18n string tables, layout primitives. Dependencies added beyond template: `expo-secure-store`, `@tanstack/react-query`, `zustand`, `react-hook-form`, `zod` (+ `eslint`/`eslint-config-expo` tooling). Screens are temporary dev screens only.
- **Backend scaffolded (`Backend/`):** NestJS 12 + TypeScript strict + ESM; global prefix `/api/v1`; fail-fast environment validation (ConfigModule); request-id interceptor echoing `x-request-id`; unified error-envelope exception filter (§24); CORS for dev origins; `GET /health` returning `{data:{status,service,timestamp}}`; shared `configureApp()` so main and e2e configure identically. Tests: unit (1) + e2e (2) via Vitest. **Prisma 7.10 tooling initialized for MySQL with an EMPTY schema — Phase 1 owns the ERD/schema.**
- **Repository hygiene:** root `README.md` (run/check commands + structure mapping), `.env.example` templates for both apps, root `.gitignore` (no secrets staged), git initialized; initial commit `6ae1ea3` (79 files).
- **Verification actually executed (not assumed):**
  - Mobile: `tsc --noEmit` ✓ · `expo lint` ✓ · `expo export --platform android` ✓ (Hermes bundle built) · browser end-to-end on the web dev server: hub ↔ `/login` ↔ `/worker` ↔ `/employer` navigation ✓ · RHF+Zod form empty→error, invalid→error, valid→success ✓ · session store store/clear/hydrate ✓ · **React Query → API client → live NestJS = "API reachable — status: ok"** ✓.
  - Backend: build ✓ · unit+e2e ✓ (health envelope; 404 error envelope with matching request-id header) · oxlint ✓ · `prisma validate` ✓ · live curl: health 200 success envelope ✓, 404 error envelope ✓, CORS + expose-headers ✓.
- Stack decisions restated in the execution prompt recorded in `architecture.md` (ADR-005 and §36a #1/#2/#3/#5 flipped to CONFIRMED with citation; #4 auth left PROPOSED — not restated). **Gate 0 remains NOT approved.**

### Decisions
- **Structure mapping:** `(auth)` stays a URL-clean group; `worker/`/`employer/` are plain directories because group `index` routes collide at `/`. `packages/contracts` (ADR-021) and the admin web app are deferred (contracts at Phase 1, admin at its wave).
- **Form convention for this project:** RHF `register()` does not work with React Native TextInput — its global change handler resolves fields via `event.target.name`, which React Native never exposes to the host input (verified empirically: state silently stayed empty). All RN forms use RHF **`<Controller>` + `onChangeText`** with Zod validate rules. This is now the project's RHF pattern.

### Issues / Notes
- **No MySQL server on this machine** — live database connectivity was NOT tested; only `prisma validate` ran. Install MySQL 8 (or Docker) before Phase 1 migration work.
- Expo template `npm audit`: 14 moderate advisories in transitive dependencies — schedule a review before launch; no foundation blocker.
- No Android emulator / `adb` on this host — device launch (Expo Go) left for owner; web + bundle-level verification stand in for now.
- Module progress unchanged: **0%** — scaffolding is not module completion (methodology above).

---

## 2026-09-25 (combined run — Phases 1 + 2 + 3)

**Owner instruction (verbatim intent):** "Complete phase 1, 2 and 3 at once. After that we have a gate" — approved via prompt response **"Yes — start now"**. Gates 1+2+3 collapse into ONE owner review afterwards (plan changelog v1.2). Gate 0 status unchanged: **NOT approved**.

### Completed
- **Phase 1 — Data & API Design:**
  - `Database/ERD.md` + `Database/ERD_supporting.md` — column-level ERD: conventions (snake_case, bigint PKs + cuid `public_id`, integer paise, Asia/Kolkata local time, string statuses), 17 core + 21 supporting entity groups (40 Prisma models total), uniqueness/index tables.
  - `Database/STATE_MACHINES.md` — all 7 machines (Job, Application, Attendance, Payment, KYC, Account, Complaint) as transition tables with actor/guard/effects/error-codes + 409 rules.
  - `Database/SEED_DATA.md` (owner-confirmable seed content) + `Database/MIGRATION_PLAN.md` (forward-only numbered migrations, CHECK list, no MySQL on host → `prisma validate` only).
  - `Backend/prisma/schema.prisma` — real schema replaces the empty init: **40 models**, full relations, `prisma validate` ✓.
  - `packages/contracts` — Zod contracts for all 17 §14 domains + error-code catalog (`errors.ts`, 60+ codes → HTTP mapping + client kind) + notification event catalog (`events.ts`, 30 events → §22 channel matrix). `tsc --noEmit` ✓.
  - `Documentation/openapi.yaml` — OpenAPI 3.1 draft (core chain endpoints, shared components); marked draft — generated-from-contracts replaces it at Wave 1 (§14 note).
- **Phase 2 remainder:**
  - `packages/contracts` package (as above) · **admin web shell** (`Admin/`: Vite + React 19, sidebar IA per §10, live `/health` tile, placeholder pages pointing at UI_UX_FLOWS §C) · staging env skeletons (`Backend/.env.staging.example`, `Mobile App/.env.staging.example`) · **CI pipeline** (`.github/workflows/ci.yml`: contracts typecheck, backend lint/build/unit/e2e, mobile tsc/lint/test, admin build; integration + contract-diff stages commented with exact activation prerequisites) · **journey-test skeleton** (`Backend/test/journey.e2e-spec.ts`: 16 `it.todo` steps = full §4 journey, runs green without fake assertions) · **mobile test harness** (jest-expo + 4 session-store tests).
- **Phase 3 — UI/UX design (documentation only, no components built):**
  - `Documentation/UI_UX_DESIGN.md` — principles, design-token table (ties to existing `theme.ts`), component inventory with state variants, navigation final check (worker 4 tabs / employer 5 tabs / admin sidebar — matches §10), copy guidelines + string-key scheme (en/ta).
  - `Documentation/UI_UX_FLOWS.md` — annotated screen flows for all 3 roles, 1:1 with §11 workflows (14 flows), including every failure/409 path.
  - `Documentation/UI_PROTOTYPE.html` — clickable visual prototype (16 screens incl. the full start journey: phone login → OTP → role select → worker/employer app; mock data; interactive apply/hire/attendance/payment flows) added for the owner's gate review; verified in-browser: all interaction assertions pass (auth journey + core flows), 0 console errors, slop self-audit 0/10.

### Verification actually executed (not assumed)
- Prisma: `validate` ✓ (schema valid) · Backend: oxlint ✓ · `nest build` ✓ · unit 1/1 ✓ · e2e **2 passed + 16 todo** (journey skeleton counted as todo, not fake-green) ✓
- Contracts: `tsc --noEmit` ✓ · Mobile: `tsc --noEmit` ✓ · `expo lint` ✓ · **jest 4/4** ✓ (session store, SecureStore mocked)
- Admin: `tsc --noEmit` + `vite build` ✓ (bundle built) · `ci.yml` + `openapi.yaml` parse ✓ (YAML).

### Decisions taken at schema design (previously deferred/open)
- **External IDs:** BIGINT PK + `public_id` (cuid, unique) on every externally-addressed entity — API never exposes internal ids.
- Application ↔ QuickMatchOffer modeled **1:1** (`@unique` FK): an offer yields at most one application.
- Prisma generator: template's `prisma-client` (v7 style; DATABASE_URL read via `prisma7.config.ts`).
- Status columns: Prisma `String` + app-level state machines as authority; DB CHECK constraints listed in MIGRATION_PLAN for the first real migration (Prisma cannot express them).

### Issues / Notes
- Still no MySQL on this machine → no `migrate dev`, no integration tests (CI stage stubbed with prerequisites).
- Still no git remote → CI file validated but cannot run yet.
- Vendor decisions (SMS #11, storage #14, push #17, admin auth #15) still owner-open — they block Wave 1 edges, not this package; flagged at the gate.
- Known "PROPOSED" assumptions to confirm at the gate: record-only payment ledger, KYC "verify to be hired/publish", no platform fees, geofence optional, phone OTP, one role/account, no chat in M3.
- Module progress: **0%** (unchanged by design work — methodology above).

### Next
- **Collapsed gate:** owner reviews the combined Phases 1–3 package (this entry + the deliverables above).
- After approval: Wave 1 (Auth/H1) — first module toward 7%, with SMS-vendor decision needed first.
- Owner: remaining §36a decisions (#4 auth detail, #6 payment model, #8 business model, #10 KYC gate, #11 SMS/OTP vendor, #14 storage, #15 admin auth, #17 push).

---

## 2026-09-25 — Phase 4 / Wave 1 close-out (H1 + H2)

### Completed
- **Database live:** MySQL 8.4.9 user-level instance on port 3307 (XAMPP MariaDB left untouched on 3306); `workbridge_dev` + `workbridge_test`; all 40 models migrated (41 tables), **37 CHECK constraints**, 60 FKs, reference seeds (25 areas / 55 categories / 37 skills / 9 welfare / 12 config keys); Startup .bat autostarts the instance; migrations 0001–0003 deployed to both databases. Commits `79c6db9`.
- **H1 backend (auth):** OTP request/verify with cooldown, 5-attempt lockout, TTL and dev simulation (code returned to the client + logged; SmsLog row written); phone verify → creates/loads account (role NULL until role pick); **rotating refresh** with family theft detection — a `lastUsedAt` rotation marker distinguishes replayed-token theft (`REFRESH_TOKEN_REUSED`, family revoked) from plain logout (`TOKEN_INVALID`); sessions list + revoke-one + logout; SUSPENDED/CLOSED login blocks; JWT guards + role guard; welcome notification (H1 DoD) + audit rows `ACCOUNT_REGISTERED`/`ACCOUNT_LOGIN`/`ACCOUNT_ONBOARDED`.
- **H2 backend (profiles):** `GET/PATCH /me`, `POST /me/onboarding` (one role per account, double-onboard = 409), `PUT /me/skills` (catalog-validated), `PUT /me/availability` (replace-all, ≤20), `PATCH /me/org`, `POST /me/photo` (multipart, image-only, 5 MB), completeness engine, public `GET /catalog` + `GET /config`.
- **Mobile (real flows, no mocks):** login → OTP (cooldown resend, DEV code hint) → verify stores both tokens in SecureStore → auth-aware entry router (no token → login; role null → role picker; else role home) → worker/employer minimal-profile onboarding with catalog area chips; **silent refresh** on 401; worker + employer homes with real `GET /me` + logout; **profile management screens** (about/open-to-work, skills chips, availability slots, photo picker via expo-image-picker, employer org edit with PAN/area); dev hub moved to `/dev`.
- **Tests:** backend unit **20/20** (written RED first); integration e2e vs real DB **11 passed** + journey steps 1–2 converted to real assertions (14 todos remain by design for later waves); mobile jest **5/5**; live end-to-end smoke **20/20**; backend lint 0 problems; backend + contracts build green; mobile `tsc` clean; Metro web bundle compiled (all screens present, zero errors).
- **Contracts:** package now ships `dist/` (main/types/exports); nullable role, `devCode`, onboarding/me shapes, catalog schema, `ACCOUNT_WELCOME` event.
- **OpenAPI:** +9 Wave 1 paths (30 total) and response codes corrected to Nest's actual 201s; YAML validates.
- Commits: `79c6db9`, `582b65a`, `38bd04f`, `fa79bda` + this close-out.

### Changed (decisions taken while building)
- `Account.role` is **NULL** until post-verify role selection (§11.1); `Session.familyId` added (rotation lineage); `AvailabilitySlot.publicId` added.
- Prisma 7 requires a driver adapter → `@prisma/adapter-mariadb`; generated client emits TypeScript into `src/` so Nest compiles it.
- `ApiError` extends Nest `HttpException`; the foundation error filter carries the WorkBridge catalog codes (single error exit path).
- Dev defaults in force: **simulated OTP** (no SMS vendor yet), local `uploads/` folder behind an interface, draft Coimbatore/Tiruppur area list.

### Issues / notes
- **SMS vendor (#11) still open** — real-phone OTP testing blocked until MSG91/Exotel/Twilio + DLT registration decided; development is fully usable via simulation.
- Storage vendor (#14) still open — photo storage is a local folder behind an interface.
- MySQL runs user-level (no admin rights) — it dies on logout unless the Startup .bat has run (installed).
- No Android emulator/adb and no browser tool in this environment → **no scripted on-device click-through**; web bundle verified at compile level, owner can click through at http://localhost:8081 while servers run.
- No git remote → `ci.yml` still cannot run.
- Gate 0 remains NOT approved; combined-run assumptions remain PROPOSED defaults.
- Maestro device-flow suite not created (no device target); journey todos 3–16 remain for Waves 2+.

### Next
- Wave 2 (module H3, KYC & Verification) per `EXECUTION_PLAN.md` §7.2 → 20%.
- Owner: click-through of the login/OTP/role/profile flow; SMS vendor #11; storage #14; collapsed Gate 1+2+3 + Gate 0 review.

---

## 2026-09-25 — Wave 2 pre-flight: owner decisions recorded

### Decisions (all owner-confirmed via picker this session)
- **#4 Admin auth — CONFIRMED:** admin signs in with the same phone-OTP login; the admin role is granted server-side (no separate password/2FA system in V1).
- **#9 KYC ID types — CONFIRMED:** PAN + Voter ID + Driving Licence + Passport (Aadhaar not in V1). Matches the already-written `KYC_ID_TYPES` contracts — no contract changes needed.
- **#10 KYC gate policy — CONFIRMED:** browsing and applying are free; a worker must be VERIFIED to be hired; an employer must be VERIFIED to publish jobs.
- Consent/privacy text: assistant drafts the DPDP-style consent copy during Wave 2; owner approves it in review before launch (it ships as versioned text stored with each submission).

### Readiness check (all green)
- W1 exit criteria met (tests/journey/docs) — wave register dependency "W1" satisfied.
- KYC contracts (`packages/contracts/src/kyc.ts`), 4 KYC tables + `document_access_log` migrated, KYC events in the catalog, admin shell, photo-upload precedent — all in repo.
- Environment: MySQL 8.4 :3307, backend :3000, Expo web :8081 all live; unit 20 / e2e 11 / smoke 20 green.

### Next
- **OWNER DECISION (2026-09-25): approval gates are waived.** The owner directs continuous execution of all remaining work ("don't stop; only ask crucial questions"). Gate 0 was never individually reviewed/signed — it is now SUPERSEDED by this waiver: acceptance happens through working software + the owner's click-through, not gate sign-offs. The assistant asks only genuinely blocking questions.
- Owner says **GO** → Wave 2 executes in the standard sequence (contracts → RED domain tests → API → notifications → mobile/admin UIs → e2e → close-out) → **20%**.

---

## 2026-09-25 — Wave 2 close-out (H3 KYC & Verification → 20%)

### Completed this wave
- **Backend KYC (M5 K0–K5):** pure domain with RED→GREEN unit tests (assertCanCreate/submit/decide/pick gates, attempt cap, mask/encrypt/HMAC id handling, doc rules, #10 gate helper); create/resubmit with versioned DPDP consent snapshot; AES-256-GCM id encryption at rest; signed stateless upload tickets (documentId pre-issued, 10-min TTL); submit → SUBMITTED; admin queue oldest-first with waitingHours; K2 pick persisted; K3/K4 decide (attestation required for VERIFIED, reason ≥5 for REJECTED); every admin document read writes `document_access_log` VIEW.
- **Backend notifications (M3-core):** outbox-first dispatcher (dedupe key, PENDING→SENDING→SENT, retry/dead) with channel matrix `channelsFor` (INAPP always, PUSH/SMS by event ∧ prefs); KYC_SUBMITTED → admins, KYC_DECISION → applicant; inbox endpoints (cursor page, unread filter, unread-count, mark-read) + device push-token upsert.
- **Admin bootstrap (#4 CONFIRMED):** `ADMIN_PHONES` OTP login grants role `admin` server-side — no password system.
- **Mobile:** `verify` screen (consent text + ID type/number → document upload via ticket → submit → status/reject-retry/verified states) and `inbox` screen (unread count, event labels from i18n keys, mark-all-read); both roles' homes link them; `uploadPut` transport added.
- **Admin console:** phone-OTP login with admin-role check + silent refresh; real KYC queue page — pick on open, authed blob previews (each view logged), approve (attestation checkbox) / reject (reason) wired to `/admin/kyc/{id}/decision`.
- **Verification:** backend unit **47/47** (16 new KYC domain + 4 channel-matrix), integration e2e **27/27** (16 new KYC/inbox/devices) run twice back-to-back deterministically, lint **0**, builds green (backend, contracts, admin `vite build`), mobile `tsc` **0** + jest **5/5**, live Expo bundle recompiled with the new screens (5.58 MB), OpenAPI **41 paths** YAML-valid (+11).
- **Decisions recorded:** architecture §36a #4/#9/#10 flipped PROPOSED/REQUIRES-OWNER → CONFIRMED (admin = same OTP + server-side role; IDs = PAN/VOTER/DRIVING/PASSPORT, no Aadhaar; gates = verify-to-hire/publish).

### Changed / fixed during the wave
- e2e `wipe()` rewritten child-first **with an orphan sweep**: earlier runs deleted accounts with FK checks off, leaving `kyc_submission` orphans that permanently tripped the duplicate-ID guard on rerun (found because runs were non-deterministic — 4 → 11 → 4 failures).
- W2 API client types corrected to the transport's unwrapped `{data}` payload (double-wrapped types passed `tsc` but would have returned `undefined` at runtime — caught before commit).
- `PROFILE_INCOMPLETE: 422` added to the error catalog (KYC K0 before onboarding).
- Known trap re-hit: phone numbers masked in tool output must never be copied literally into source (masked `+919****…` constants broke OTP until replaced with real digits).

### Issues / limits (honest)
- **Push registration not wired in the mobile app yet** — needs `expo-notifications` + a device build; the API/e2e cover storage, PUSH delivery rows are dev-sim.
- SMS channel for KYC events is dev-sim (vendor #11 still open); OTP itself works today via devCode.
- Inbox UI shows the first 30 items (API supports cursors; no load-more button yet).
- Admin queue `q` search filters phone/publicId only (name search arrives with the admin Users page).
- KYC consent copy drafted (`KYC_CONSENT_TEXT` in contracts) — **owner approval requested once** before launch.

### Next
- Wave 3 (modules H4 Job Management + H5 Job Discovery + M5 Safety & Welfare) per `EXECUTION_PLAN.md` §7.2 → **40%** (corrects an earlier 33% figure that omitted M5).
- Owner: click-through (app http://localhost:8081 → Identity verification / Notifications; admin http://localhost:5173), consent wording OK, SMS vendor #11.
---

## 2026-09-25 — Wave 3 close-out (H4 Job Management + H5 Job Discovery + M5 Safety & Welfare → 40%)

### Completed this wave
- **Contracts:** jobSearch gains welfareCodes/q/payMinPaise/skillIds/areaId/to; feed item gains distanceKm + viewerBadges; jobMineQuery added; publicIdSchema widened 30→64 (seeded leaf category ids run 31–45 chars — an e2e red caught it; every leaf-category post would have 422'd).
- **M1 domain (pure):** all 11 rows J1–J11 + ✗ examples as unit tests (RED→GREEN) — including the #10 publish gate (KYC VERIFIED), crew-handling cancel guard, derived work-days (range expansion / explicit override / caps), pay labels.
- **Jobs API:** create (draft + children in one tx), patch (draft-only), mine (cursor + meta), publish (gate + welfare ≥1 + jobsPostedCount + audit), cancel (confirm guard; applications → EXPIRED; active crew → RELEASED; JOB_CANCELLED notified to employer + applicants), draft delete (children-first, J11), discovery feed (deterministic DATE_ASC/DESC/PAY_DESC orders, filters incl. welfareCodes + free text, badges + distance for worker viewers), detail (drafts owner-only; §18 address gate enforced server-side), J10 expire sweep (hourly in-process + admin endpoint).
- **Welfare catalog:** GET /welfare/catalog (public) — admin-configurable taxonomy, display category derived from the code (§26: no hardcoded list).
- **Migration:** area coordinates for all 25 service areas (approximate centroids) applied to dev + test databases — feeds the distance badge.
- **Mobile:** transport unwraps {data} exactly once (single choke point) + 403 ROLE_REQUIRED triggers one silent refresh (onboarding grants the role AFTER the token was minted); auth.ts manual unwraps removed so nothing double-unwraps; worker feed (search, sort toggle, eligibility badges, welfare chips), job detail (address gate line), employer my-jobs (publish / cancel / delete with confirm dialogs and a KYC-required redirect), post-job wizard (RHF + server catalogs; save-draft or publish exits).
- **Tests:** unit **72/72** (25 new); e2e **40 passed + 12 todo across 5 files** — two consecutive clean runs (fileParallelism:false: journey + jobs suites raced the shared MySQL when parallel); mobile tsc 0 + jest 5/5; lint 0; all builds green; OpenAPI **43 paths** (feed params enriched, /jobs/mine + /admin/jobs/expire-sweep added, auth notes corrected).
- **Live browser click-through (real browser → real API → real MySQL):** worker signs in with the dev OTP, picks role, creates profile → Find work renders **job cards from the live database** (pay labels, dates, area+city, slots, KYC-gate badge, skill badge, welfare labels) → detail shows "The full address is shared after you are hired" (§18 live) and the Verified-employer badge. Demo data was seeded through the public API only: OTP → org → KYC submit → admin approve → publish ×3.

### Bugs found and fixed before commit
1. **Transport envelope (critical, latent from W2):** the mobile client never unwrapped {data} — the W2 inbox/verify screens would have broken at runtime even though tsc passed. Fixed once in client.ts; auth.ts refactored to the same convention.
2. publicIdSchema max30 vs 45-char seeded category ids — leaf-category job posts would all fail validation.
3. e2e files ran in parallel on one MySQL → intermittent failures → serialized file execution.
4. Stale role claims after onboarding → first role-guarded call returned 403 → transport refreshes once on ROLE_REQUIRED.
5. DTO handed raw Prisma rows to JSON (BigInt category/area ids) → 500 — explicit destructuring.
6. Dev seeder quirks (upload URL prefix, optional-vs-null lat, nested queue shape) — tooling only.

### Issues / limits (honest)
- Feed pagination uses offset cursors on deterministic sorts; meta.next exists but the UI has no load-more yet (same stance as the W2 inbox).
- Distance only appears when the worker profile has an area (no area → no distance line — by design).
- RELEVANCE sort behaves as DATE_DESC plus client-side badges; the ranking model arrives with matching.
- The expiry sweep runs hourly in-process (single node) — no distributed scheduler in V1.
- The post-job screen is foundation-plain (text dates, chip pickers) — designed wizard ships with UI polish.
- Demo database holds the seeded employer's 3 OPEN jobs (+ one cancelled duplicate cleaned through the cancel API).


---

## 2026-09-25 — Wave 4 close-out (H6 Application Queue & Hiring + H7 Crew Management → 53%)

### Completed this wave
- **Contracts:** crew.ts (roster DTO + summary), applyInput gains jobId (W0 draft forgot it), withdraw input, query types; transport gains an Idempotency-Key header slot; index exports.
- **M2 domain (pure):** 42 unit tests RED→GREEN covering A0–A10 (shortlist/waitlist swaps, reject, hire, release, withdraw pre/post-hire with the J6 lock), the A0 job-side guard with precise error codes, J2/J3/J4/J5 status derivations, and the §16/§17 date-overlap helper.
- **H6 API:** POST /applications (row-locked, UNIQUE(job,worker), conflict check, J2 flip, notifications + audit), GET /applications (filters incl. active), POST withdraw (A6/A7; hired withdraw frees the seat → J5), employer queue (worker cards, kyc badges batched, conflictWarning, sorts APPLIED_AT/RATING/DISTANCE), single decision (shortlist/waitlist/reject/hire/release), bulk (§14 per-row reporting), crew roster + seat summary (H7).
- **Hire transaction (the race-critical path):** lock job FOR UPDATE → re-read application inside the lock → job-state / seat / gate #10 (worker KYC VERIFIED) / conflict / account checks → create CrewMember + HIRED application + seat count + J3 status in one transaction. Two simultaneous hires for the last seat: exactly one 200 and one 409 — asserted live in e2e.
- **Idempotency-Key infra (W0 contract: header required on apply + decision):** claim/run/store/replay helper with IDEMPOTENCY_KEY_REUSED (same key, different payload), IDEMPOTENCY_IN_PROGRESS (concurrent), key released on failure so honest retries work.
- **Mobile:** apply button + applied state on job detail, My applications screen (status, seat, withdraw), employer Queue/Crew tab screen (decisions, conflict banner, release-reason input, KYC redirect), worker + employer home entries; i18n + inbox event labels (APPLICATION_*, HIRED, JOB_*).
- **Tests:** unit **114/114** (42 new); e2e **55 passed + 9 todo across 6 files**, two consecutive clean runs (journey apply/hire/FILLED-race todos flipped to real assertions; new applications.e2e-spec with 12 edge-path tests); mobile tsc 0 + jest 5/5; lint 0; builds green; OpenAPI **46 paths**.

### Live browser click-through (real browser → real API → real MySQL)
Worker applies to the Tiruppur job → status visibly flips "Open for applications" → "Hiring" (J2) → My applications shows the row with Withdraw → employer logs in → My jobs shows "Applications & crew" → queue shows Ravi's card ("ID not verified yet") → Shortlist updates live → Hire is blocked with the dialog **"Worker must complete identity verification first"** (gate #10 worker-side) → the Cancel-job confirmation dialog also renders. Ravi's application sits Shortlisted in the demo queue for the owner to see.

### Bugs found & fixed before commit
1. **Double-hire race hole:** hire/release/withdraw asserted the application state BEFORE the transaction — a parallel decision could pass the stale check and create a second seat. Fixed: re-read the application inside the row lock. (Found by writing the race test, before it ever ran.)
2. **Bulk failure reporting mislabelled the wrong row** (popped a committed row and called it failed) — fixed: the row that threw gets the code, earlier rows keep their true results, later rows report NOT_APPLIED.
3. **Cross-run test pollution:** idempotency keys embed per-run job ids → reruns got IDEMPOTENCY_KEY_REUSED; key rows are now wiped per suite (and `key` is a MySQL reserved word — backticks).
4. **RN-web Alert is a no-op** — every confirmation/error dialog silently vanished in the browser preview (proven live: "Cancel this job" showed nothing). Fixed with src/lib/alert.ts (native → Alert.alert, web → window.alert/confirm); all 13 call sites migrated; verified live afterwards.
5. **Test fixtures:** display-masked phone numbers had leaked into my new spec (tool output masks digits) → invalid phone 422; replaced with fresh valid fixtures (collision-checked), never printed.
6. Journey tokens minted before onboarding → role-guard 403 → relogin after onboarding (same class as W3's relogin fix, now applied to workers too).

### Issues / limits (honest)
- Bulk is **not** one giant transaction: rows commit sequentially and a failure stops the rest with an explicit per-row 422 report (matches "never half-apply silently" = never hide it; a fully atomic bulk is a later hardening item).
- Queue cursors are offset-based; DISTANCE sort loads up to 500 rows then sorts in memory (V1 scale), no load-more button yet (same stance as W2/W3 lists).
- Employer release notifies the worker via the APPLICATION_REJECTED event with the reason (no dedicated RELEASED event in the W0 catalog).
- Web preview dialogs use window.confirm (2-button semantics); real phones get native dialogs. A designed modal comes with UI polish (W6).
- Withdrawn/rejected workers cannot re-apply to the same job in V1 (UNIQUE(job, worker) persists) — by contract choice, tested.
- Quick Match (offer → accept) stays todo until Wave 6 (matching module).

### Next
- Wave 5 (H8 Attendance & Work Tracking + H9 Payment & Earnings): QR token issue/check-in/out, day approval, earnings derivation, mark-paid ledger, race/window tests → **67%**.


---

## 2026-09-25 — Attendance + money complete (H8 + H9 → 67%)

### Completed
- M3 attendance machine (T0–T6) as pure domain + 27 unit tests: signed rotating QR payloads (≤60 s, nonce recorded), check-in window [start − grace, start + cutoff], checkout until end + grace, approve only from CHECKED_OUT, NO_SHOW sweep, reversal/corrections with mandatory ≥5-char reason, corrections never reopen a day.
- Attendance service: employer token issue, worker "today" (one-tap signed token), check in/out (scan or employer manual), roster per work day, bulk approve, audited correct/reverse, in-process 5-minute sweeps (auto-checkout + NO_SHOW + both parties notified).
- M4 payments machine (P0–P9) + 24 unit tests: earning shell created at hire, ELIGIBLE at job completion computed from APPROVED attendance only (no-show days never pay), approve → record payout with exact reconciliation (AMOUNT_MISMATCH), PAID immutable, idempotent replay on every money write, worker role wall (403).
- J7 complete endpoint finalizes earnings; zero approved work → CANCELLED with reason, never a silent ₹0.
- Mobile: worker **Today's shift** (one-tap check in/out) + **My earnings**; employer **Attendance** (roster, manual marks, no-show, approve day, complete job) and **Earnings & payouts** (approve, record payout with total echo).
- OpenAPI → **53 paths**; client-progress → **67% (10 of 15 modules)**.

### Bugs found & fixed
- J7 guard `attendanceResolved` was never passed → misleading "IN_PROGRESS cannot COMPLETE"; guard now fed from the real unresolved-record count.
- Mark-paid reconciled BEFORE checking earning status → PENDING raised the wrong error; status wall now runs first (service + in-tx re-read).
- Earning's relation is `worker` (not `workerProfile`) and WorkerProfile has no `photoUrl` (presign lands with uploads) → two 500s caught by tests.
- Suite wipes join on `job_id` but payment tables hang off accounts → account-scoped deletes first.
- Test fixture phones: masked digits from tool output leaked into the spec → fresh numbers, EMP_PHONE extracted with an anchored regex (never printed).
- Same-minute check-in/out floors duration to 0 → fixture backdates check-ins (documented).

### Verification
- unit **165/165** · e2e **69 passed + 4 todo ×2 clean** (7 files, serial) · mobile tsc 0 + jest 5/5 · lint 0 · build 0 · OpenAPI 53 valid.
- Live click-through: worker Today/earnings screens render; employer Attendance screen mints a real signed QR token on screen.

### Issues / limits (honest)
- QR is shown as token text — rendered code + camera scan arrive with device/UI polish; sweeps run in-process every 5 min (single node); fixtures have a near-midnight IST window edge; geofence not enforced (owner: optional); avatar/evidence presigns land with uploads; release notice reuses APPLICATION_REJECTED (no RELEASED event in the W0 catalog).

### Close-out (2026-09-26): continuous stretch 67% → 95% COMPLETE
- **Ratings** — double-blind domain (19 tests), aggregate refresh, RATING_REQUEST on completion, rate screen with stars/tags/blind note.
- **Workforce Matching + Quick Match** — §16 scoring (20 tests), match_log with weights version, timed offer waves claimed atomically inside apply(), worker offers screen (accept/decline countdown), employer launch + candidates screens with reason codes.
- **Complaints & Support** — M7 domain (13 tests), party submit/reply/timeline, P6 earning holds + P7 releases, sanctions with C2 session revocation + C3 reinstate, admin queue/decision/note; dispatcher per-recipient payload fix (was broadcasting every recipient to everyone).
- **Notifications** — push/SMS/quiet-hours preferences (read + upsert), prefs screen from the inbox; final journey §22 matrix test is a real assertion now (events + deliveries + audit rows), no todos left in the journey.
- **Admin console (all 8 tabs real)** — dashboard stats; account search + direct WARN/SUSPEND/BAN + reinstate; jobs moderation (migration `20260926040000_job_moderation_fields`: hidden_at/hidden_reason — hidden jobs leave the feed and 404 for workers, owner keeps access); payments overview + audited manual hold release (P9); platform_config read/write (percent-weight validation); audit trail with before/after JSON.
- **Verification this stretch:** unit **217/217** (13 files) · full e2e **102/102 ×2 clean** (10 files, journey matrix real, zero todos) · lint 0 · builds 0 (backend, contracts, mobile tsc + jest 5/5, admin tsc) · OpenAPI **74 paths** (YAML valid) · live browser click-through of every new screen (worker rate/offers/complaints/prefs, employer queue→quick-match→candidates with live scores, admin all 8 tabs) — two real bugs found and fixed this way (jobs moderation relation name, audit page meta unwrap).
- **Test-fixture lessons:** suite runs near IST midnight broke "UTC-tomorrow" dates (IST-safe date helper now), sweep minutes-of-day math cannot cross midnight (past work dates are now always overdue), FK-off wipes leave orphan attendance rows (sweep skips dangling work days), platform_config is never wiped (version assertions must be relative).

### Next
- Owner testing pass (the intensive hands-on run) — build is complete; servers: MySQL 3307, backend 3000, app 8081, admin 5173.
- Owner-only remaining 5%: SMS provider + DLT registration (dev OTP stays until then), app-store accounts, consent wording approval, launch sign-off (Gate 0 re-sign advised before money/real users).
- Reporting rule stands: PERCENTAGE ONLY, no wave/phase labels in replies.

---

## 2026-09-28 — UI/UX status audit (3/10) + UI implementation plan proposed

### Completed
- **12-factor UI/UX audit of the shipped app** (owner-requested rating) — inspected all 28 mobile screens, `src/constants/theme.ts`, the single shared component file (`src/components/screen.tsx`), `Admin/src/styles.css`, `UI_UX_DESIGN.md` and `UI_PROTOTYPE.html`. Scores: theme 2 · buttons 3 · components 2 · navigation 3 · motion 0 · graphics 1 · states 4 · accessibility 4 · localization 3 · worker view 3 · employer view 3 · admin 5 → **overall 3/10**. Evidence gathered in-session: 0 occurrences of `Tabs`/`Animated`/`Skeleton`/`ActivityIndicator`/icon imports in `Mobile App/src`; 121 inline style objects across 18 files; brand teal (#0F766E) absent from the entire mobile app (present only in Admin CSS and the prototype); no `ta` locale (en only, ~331 keys); all 28 screens ride the three foundation primitives; design §3 inventory = **24** components (corrected from an earlier 26 in chat); `react-native-reanimated` installed but never imported; design-sheet tokens (§2) not implemented in `theme.ts`, which still holds the Expo starter template.
- **`Documentation/UI_IMPLEMENTATION_PLAN.md` written (PROPOSED, 82 lines):** §1 scorecard — 12 factors, now → ≥9, each with a re-runnable acceptance test (grep counts, gallery states, e2e ×2, parity script, screenshot evidence) · §2 build order U1–U12 with S/M/L sizes and per-workstream exit checks (tokens → `/design-kit` gallery → 24 components in 3 batches → worker 4-tab / employer 5-tab shell → 28 screens in 4 migration batches → motion → icons/avatars/QR/charts → five states → accessibility → Tamil → admin → re-rate) · §3 guard rails (presentation-only, tests green every batch, routes + i18n keys are contracts, tokens verbatim from design §2, design sheet DRAFT→implemented as parts land) · §4 six PROPOSED owner decisions · §5 explicit note that this track does not move the frozen 95% · §6 verification standard.

### Decisions
- **2026-09-28 — visual direction "Rich & polished" (owner, explicit choice via prompt):** brand-colored header blocks, soft card shadows instead of flat borders, hero-weight pay typography, icon-led illustrations; sunlight/48dp/low-end limits still apply. Recorded as `UI_UX_DESIGN.md` §0 (source of truth) + note in `UI_IMPLEMENTATION_PLAN.md` §4; the plan's six §4 defaults proceed as proposed (owner said "proceed").
- None other — remaining §4 wording approvals (Tamil, consent copy) still open.

### Completed (execution, same day — commit b1dfea8)
- **U1 design tokens shipped:** `Mobile App/src/constants/theme.ts` rewritten from UI_UX_DESIGN.md §2 verbatim — brand/semantic/surface palettes, the single status→color map (15 statuses + neutral fallback via `statusColors()`), radius 6/10/16/pill, type scale 12–30, motion 150/200 ms ease-out, 48dp touch minimum, sheet elevation; full dark-mode palette added per the plan's §4 default. Legacy keys kept so no screen broke.
- **Foundations re-clad:** `components/screen.tsx` now renders white cards on slate with 1px borders and Radius.lg; `Button` extended to 4 variants (primary/secondary/ghost/danger) × md/lg with default/pressed/disabled/loading states (spinner + `accessibilityState`), full-width, 48dp minimum — same import path, so all 28 screens picked it up with zero edits.
- **First design-system component:** `components/ui.tsx` with `StatusChip` reading the shared status map.
- **U2 `/design-kit` gallery live:** token swatches (brand/semantic/surfaces × light+dark), all 15 status chips, the 6-step type scale, spacing/radius demos, 16 button states — gated to dev builds; new `designKit.*` i18n keys (no hardcoded copy).
- **Verified this session:** mobile `tsc --noEmit` 0 · jest 5/5 · lint 0 problems in every new/changed file (repo-wide pre-existing: 3 errors + 5 warnings in `employer/profile.tsx`, `offers.tsx`, `applications.tsx`, `employer/post.tsx`, `quickmatch/[publicId].tsx` — untouched, scheduled for the screen-migration batches) · live browser pass on `/design-kit` and `/login`: 0 console errors across interactions, computed styles prove the tokens (primary `rgb(15,118,110)`, card radius 16px, button min-height 48/56px, loading `aria-disabled` + spinner) · entry bundle 5.8 MB with no Metro error payload.
- **Baseline for the U5 test:** 126 stray hex literals remain in 23 OLD screen files (new code contributes 0) — that count must reach 0 by the screen-migration close.

### In Progress
- U3a next: IconButton, TextField, OTPInput, ProgressHeader into `components/ui.tsx`, then U3b content cards/rows.

### Issues / limits (honest)
- Browser screenshot capture timed out twice this session (browser-daemon issue, not the app) — verification used DOM reads + computed styles instead of a pixel screenshot; retry screenshots at the next live pass.
- Two self-caught issues before commit: a hardcoded white hex in the danger button (would fail the own zero-hex rule) and a missing `designKit` key reference — both fixed before the first check run.
- `Mobile App/app.json` + `package.json` changes from a previous session stay uncommitted (they add Android package `com.anonymous.workbridge` — the working-name rule says no package names until the brand is declared final).

### Next
- Continue into U3a/U3b (component batches), then the tab navigation shell; owner can click the live gallery meanwhile at `http://localhost:8081/design-kit` (Metro left running).



### SWON rebrand (owner brief, same day)
- **Product name + vocabulary applied, display layer only:** mobile i18n `strings.ts` = 72 asserted old→new pairs (script aborts on any miss) covering the full SWON vocabulary (Flock, Host, Opportunity, Flight Request, Pairing, Bond, Formation, Invite, Feathers, TrustScore, WhiteWing, FlashMatch, WingSwap, RescueFlight) + hand edits (`Open for Flight Requests`, `WhiteWing Verified` in employer queue); `StatusChip` in `components/ui.tsx` gained a presentation-only label map (API status values untouched, `accessibilityLabel` = `Status <label>`); Backend user-copy strings (`SWON user` fallbacks, `FlashMatch needs an OPEN or HIRING opportunity`, `SWON API listening`); Admin title + sidebar `SWON`; `app.json` display name `SWON`; docs: README, Mobile README, `openapi.yaml`, UI docs, `UI_PROTOTYPE.html` + new `Documentation/BRANDING.md` (vocabulary + the branding rule).
- **Deliberately unchanged:** KYC consent wording (2 places — owner-reserved, matched legal pair with `contracts/src/kyc.ts`), API paths/routes, contracts, database names, `slug`/`health service id` `workbridge-api`, code identifiers (`QuickMatchOffer` type, `/quickmatch` route), package names — see the owner rule: no package identifiers until brand final (the pending `android.package: com.anonymous.workbridge` line from a previous session therefore stays OUT of this commit; only `app.json` display name goes in).
- **Backend build unmasked + fixed (6 type errors HEAD carried):** the last sessions' `builds 0` was hiding behind a stale incremental tsbuildinfo — fresh rebuild of pure HEAD fails with 6 errors. Runtime-neutral fixes: attendance include `workerProfile`→`worker` (schema relation name; same row, and the old key would have thrown at runtime), `ComplaintRow.resolvedByAccountId` field added, 3× `(update.status as string) === 'OPEN'` casts (contracts enum has no `OPEN`; JS semantics identical), `beforeJson ... as never` in admin audit write (matches the file's own line-466 pattern).
- **Verified:** backend build 0 · lint 0 · unit 217/217 · e2e 102/102 ×2 back-to-back · admin build+tsc 0 (dist: `SWON Admin` title, `SWON`×1/`WorkBridge`×0 in bundle) · mobile tsc 0 · jest 5/5 · live click-through (Metro+backend restarted clean): login→OTP→worker home `Your Flock / Find Opportunities / My Flight Requests`, fresh register→role picker (`I want to HIRE — I'm a Host…post Opportunities`)→profile→`Host area / My Opportunities / Create Opportunity`, health 200, auth routes 401.
- **Remaining old-brand surfaces (intentional):** KYC consent (2, owner), repo/folder name `WorkBridge` (structural, README tree line + note), `com.anonymous.workbridge` package id (pending, uncommitted), `slug` + `workbridge-api` health id (technical). Residual user-facing scan: 0 unexpected `WorkBridge` hits; 0 visible `Quick match` copy left (only code identifiers).

## 2026-09-29 — demo readiness check + prototype v2 redesign (owner visual review)

### Completed
- **Demo stack stood up for the owner's client demo:** MySQL 8.4 relaunched on 3307 (it was down — the Startup-folder bat is fooled by XAMPP's MariaDB on 3306 holding the `mysqld` name check), backend `start:dev` on 3000, Expo web on 8081, Admin on 5173; all verified live (health 200, entry bundle 5.8 MB with no Metro error payload, both apps render with 0 console errors, dev data present: 8 accounts / 4 jobs / 2 OPEN).
- **Two owner questions answered by checking only (no code changed):** (1) worker profile shows 30–35% on a fresh account BY DESIGN — completeness = name 25 + photo 15 + area 15 + skills 20 + availability 15 + bio 5 + experience 5, and onboarding only asks name/bio/experience; the % line sits on the home screen itself (live repro: OTP lands straight on `/worker` — "Your Flock"), Edit profile → Back returns home fine. (2) admin console's "Signed in, but this account has no admin role" reproduced exactly with a worker phone — correct login is the `ADMIN_PHONES` number in `Backend/.env` (ends 9999), verified via API (role `admin`, `/admin/config` 200); also found the console's Send-code button stays disabled under 12 chars (needs `+91`), unlike the mobile app's 10-digit field.
- **Full-workflow readiness declared with fresh evidence:** `npm run test:e2e` run this session → **102/102 green** (journey suite = register → post → discover → match → apply → hire → quick-match → attend → approve → complete → pay → rate, plus guard/edge suites); every step's mobile screen exists (16 routes). Owner told: ready to click through end-to-end.
- **`Documentation/UI_PROTOTYPE.html` visual redesign v2 (owner request: best-effort UI/UX on the prototype first, app implementation only after the owner is satisfied).** Flows, screens, copy and mock-data content preserved; the visual system rebuilt: Bricolage Grotesque (display/money) + Manrope (body) via Google Fonts, warm sunlit canvas `#F6F3EC` with teal-tinted ink, teal brand header block on every screen (wing-line motif, 18px bottom radius), status bar joined to the brand top, hero-weight ₹ figures (27/34px steps), headcount as seat dots (`●●●○○○ 3 of 6`), tab-bar pill highlight on the active tab, role-pick cards with glyph circles, full-bleed login hero (bird mark + wordmark + Tamil tagline), feature/aside card variants, sheet grabber + teal toasts, focus-visible outlines; inner scrollbars hidden (2 nits caught in screenshot review and fixed). Original file backed up outside the repo (`$TMPDIR/UI_PROTOTYPE_v1_backup.html`).
- **Verified this session (prototype):** 23/23 scripted interaction assertions across every clickable flow (login error + happy path, OTP wrong-code + happy path, role gating, check-in, apply sheet → confirm, quick-match accept + decline, hire + conflict-blocked hire, attendance approve, earnings approve → record payment), 16/16 screens navigate via rail, sheets round-trip, **0 console errors**, computed styles quoted (topbar `rgb(15,118,110)` r18, primary button 48px, active tab pill `rgb(204,251,241)`, both fonts loaded), 4 screenshots visually inspected (login, home, feed, dashboard); slop self-audit 0/10.

### Decisions
- None taken — the prototype v2 direction is **PROPOSED for the owner's visual review**. If approved it gets recorded in `UI_UX_DESIGN.md` §0 and implemented into the Mobile App; if not, the v1 backup restores.

### In Progress
- Owner's hands-on testing pass of the running app (stack left up: 3000 / 8081 / 5173).

### Next
- Owner reviews the redesigned prototype; on approval, map the new tokens/type into `theme.ts` + component batches (follows UI_IMPLEMENTATION_PLAN.md order).

## 2026-09-29 (later) — Prototype V3 "VIBRANT & DYNAMIC" remodulation (owner brief, prototype only)

### What changed
- `Documentation/UI_PROTOTYPE.html` fully rebuilt as V3 per the owner's 46-section brief — visual/UX remodulation ONLY of the prototype (real app untouched, per owner instruction "not on the project, just on the prototype"). Backup of v2: `$TMPDIR/UI_PROTOTYPE_v2_backup.html`; v1: `$TMPDIR/UI_PROTOTYPE_v1_backup.html`.
- Design tokens: teal identity preserved + contextual accent system (orange/amber/yellow/coral/green/blue/lavender), gradients (teal→deep, warm, money, home radial), Bricolage Grotesque display + Manrope body, radius/shadow/motion tokens, wing-motif + map-dot SVG backgrounds — all in `:root`.
- Screens: 16 → 19 (added `w-work` live Work Mode, `s-hired` hired moment, `w-formation`). Worker tabs now Home / Explore / My Work / Earnings / Profile; Host tabs Home / Opportunities / Workers / Payments / Profile (FlashMatch contextual, not a tab).
- New components: OpportunityCard (image + match pill + heart + seats + CTA), circular MatchScore ring + check list, WhiteWing pill, TrustScore ring + bars, Formation avatar cluster, warm FlashMatch full-screen (countdown ring, pulse), dark Work Mode (live timer ring), earnings bar chart, payment timeline, attention banners, worker cards with BOND/conflict, bottom sheets ×9, stat strip on login.
- Imagery: 6 real work photos (construction/warehouse/event/delivery/cleaning/hospitality) picked from Openverse (Flickr CC) via montage + vision review; credits in HTML source comment; `onerror` fallbacks; production note: use licensed/owned photography.
- Prototype-y in-screen copy removed (no "mock figures", "§", "Wave 2", "prototype tip" inside screens); MOCK DATA badge kept only in the review rail.

### Verified
- Interaction suites: 41/41 (auth incl. wrong-code error, count-ups, tabs, heart, flight request → activity, FlashMatch accept/timer, check-in/out timer, rail nav, bond, conflict-block, manual attendance 5→6, payments approve→record→reset, rail completeness, zero runtime errors) + post-fix regression 13/13.
- Visual: all 15 screen captures reviewed in 5 vision sheets. Real bugs found & fixed: topbar collapsed (flex-shrink squeezed headers — `min-height:0`/`flex:0 0 auto` fix), toast not clearing on navigation, earnings header sub under button, cramped attendance row (inline Mark button removed), translucent tab bar, login dead space (added stats strip), money-card chart contrast. Post-fix sheet: 5/5 PASS.

### In Progress / Next
- Owner reviews V3 prototype. On approval → record tokens in UI_UX_DESIGN.md and implement into the Mobile App (UI_IMPLEMENTATION_PLAN order).

### Decisions
- 2026-09-29 — Owner approved the **V3 "Vibrant & Dynamic"** prototype as the app's implementation direction ("Super now Make a Plan…"). Recorded in `UI_UX_DESIGN.md` §0 (V3 extends Rich & polished; V3 wins on conflict). `UI_IMPLEMENTATION_PLAN.md` amended to V3: added U0 (sync design source), nav rows → worker 5 tabs / host 5 tabs, marketplace component set in U3, V3-only surfaces in U5, imagery in U7, new PROPOSED decisions 7–8 (bundle fonts, bundle job imagery — defaults run unless changed). Headline unchanged at 95%; UI track measured by the plan §1 scorecard.


## 2026-09-29 (part 2) — V3 implementation started: design source sync + tokens + live gallery

### Completed
- **Design source synced to V3 (U0):** `UI_UX_DESIGN.md` §2 token table rewritten verbatim from prototype v3 (warm canvas `#F6F3EC`, ink `#10201E`/muted `#4F5F5C`, 7 contextual accents, 5 gradients, Bricolage+Manrope, radius 8/12/18/24/30, V3 elevation/motion/header); §3 inventory +16 components (OpportunityCard ×5 variants, MatchRing, WhiteWingBadge, TrustScore, FormationAvatars, SeatDots, MoneyDisplay, AttentionBanner, SearchBar, CategoryShortcut, CountdownRing, ProgressRing, EarningsChart, Timeline, TopHeader/HomeHero) with JobCard→OpportunityCard; §4 nav → worker 5 tabs + host 5 tabs with contextual stacks.
- **V3 tokens in the app (U1):** `theme.ts` 13 edits (warm surfaces, primaryDeep/tint/line, 7 accents light+dark, PAID→green, `Gradients` export, Radius 8/12/18/24/30, TypeScale mega 44, Motion enter/count, ink Elevation+lift, `Fonts`→bundled families with legacy aliases); `_layout.tsx` loads 6 font weights before first paint; installs: `expo-linear-gradient` ~57.0.2, `@expo-google-fonts/bricolage-grotesque` 0.4.1, `@expo-google-fonts/manrope` 0.4.2.
- **Gallery shows it (U2):** `/design-kit` gains Contextual accents + Gradients (5 LinearGradient bars) + Typography (display/body/money samples + font chips) sections, heroAmount/mega type rows, radius xl/xxl, warm-surface labels; +3 `en.designKit` keys.

### Verified (this session, fresh)
- `npx tsc --noEmit` 0 (×2 after U1 and U2) · `npx jest` 5/5 (×2) · touched-file eslint 0 (full lint = 9 pre-existing problems incl. 1 generated `router.d.ts`; none in touched files) · stray-hex outside theme.ts = **43** (U1 baseline recorded; target 0 at the U5 sweep).
- Live `http://localhost:8081/design-kit` (Metro already running): DOM+computed styles — warm cream page bg (vision PASS), `linear-gradient(93deg, rgb(15,118,110), rgb(11,69,64))` rendered, display sample computed `font-family: BricolageGrotesque_800ExtraBold`, `document.fonts.check` true for Bricolage + Manrope, accents/gradients/typography/mega/radius-xl/PAID all present, **0 runtime errors**; 3 screenshots reviewed (top / typography / gradients) — no defects.

### Decisions
- Defaults under plan §4 decisions 7–8 (bundle fonts, bundle imagery) are **running as proposed, flagged reversible** — the owner's "Go!" did not explicitly answer them; photography sourcing still gets a confirmation before it ships.

### In Progress
- Next workstream: U3a component batch (Button V3 variants warm/money/on-dark, SearchBar, Chip, CategoryShortcut, TextField restyle) → U3b marketplace set → U4 tab shells.

### Next
- Per-batch gallery review + commit cadence continues; first measured batch recalibrates the duration estimates given to the owner.

### 2026-09-29 (part 3) — U3a actions & inputs: GREEN

- screen.tsx: brand header now teal gradient (Gradients.teal) + display-font title, bottom radius xl; Button +3 variants (warm=orange ink-label, money=green, onDark=white), primary/money/warm carry Elevation.lift, label font Manrope_600SemiBold.
- ui.tsx: SearchBar, Chip, CategoryShortcut, IconButton, TextField, Avatar (all token-driven; accent-alpha via tone+24 derivation, no stray hex).
- gallery: Actions & inputs card (search,4 chips,4 category tiles, text field + error, icon buttons, avatars) + buttons card shows all7 variants.
- verified: tsc 0, jest 5/5, touched-file lint 0; live DOM: warmBg rgb(249,115,22), moneyBg rgb(22,163,74), onDark white, primary rgb(15,118,110), label font Manrope_600SemiBold, radius 12px, search/error/avatars present; vision review of u3a_components.png PASS (no defects).

### 2026-09-29 (part 4) — U3b marketplace content: GREEN

- New components/marketplace.tsx: OpportunityCard (recommended/featured/urgent/nearby/compact — photo/match/heart hierarchy, meta, money, seats, skills, CTA), ProgressRing (SVG), MatchRing, TrustScore, WhiteWingBadge (feather pill), FormationAvatars (+N overlap), SeatDots, MoneyDisplay (display face), AttentionBanner (accent tones + action).
- react-native-svg 15.15.4 installed (rings).
- Gallery: Marketplace content card with demo opportunity card, compact card, rings, badges, formation, seats, big money, 2 banners.
- Vision-found defects FIXED same batch: duplicate heart (media vs title row) and nested <button><button> DOM (card+CTA/heart on web) — web Pressables inside the card now drop role=button (native keeps it); verified button button count = 0, hearts = 1, no error overlay, vision PASS.
- verified: tsc 0, jest 5/5, touched lint 0.

### 2026-09-29 (part 5) — U3c feedback, overlays & data viz: GREEN

- New components/feedback.tsx: Sheet (modal bottom sheet w/ grab handle), Toast (+useToastTimer helper), Timeline (done/current/future rail), CountdownRing (coral under 25%), EarningsChart (token bar chart, today blue, zero-days floored).
- Gallery: Feedback & data viz card; interactive test: Open sample sheet -> visible -> Confirm arrival -> closed.
- verified: tsc 0, jest 5/5, touched lint 0 (fixed react/no-unescaped-entities), DOM: 6 green bars + today blue rgb(37,99,235) heights scaled to data, sheet flow PASS, vision PASS.


## 2026-09-29 (part 6) — U4 navigation shells: GREEN

### Completed
- `components/TabBar.tsx`: V3 five-tab bar (equal columns, icon-over-label, active = teal + bold, inactive muted, translucent-white surface + hairline top, safe-area bottom). Worker tabs Home/Explore/My Work/Earnings/Profile → `/worker`, `/jobs`, `/attendance`, `/earnings`, `/worker/profile`; Host tabs Home/Opportunities/Workers/Payments/Profile → `/employer`, `/employer/jobs`, `/employer/workers`, `/employer/payments`, `/employer/profile`. Stack layouts preserved (§10) — the bar only navigates; `preview` mode for the gallery.
- `Screen` gains optional `tab` prop → renders the bar; role inferred from pathname (`/employer*` = host).
- 8 existing screens pass their `tab` key; **2 new host shells** (backend untouched, existing endpoints only): `employer/workers.tsx` "My Flock" aggregates `applicationsApi.roster()` across the host's recent hired jobs (useQueries, unique-by-worker, WhiteWing/skills/ratings), `employer/payments.tsx` lists `jobsApi.mine()` with status/seats/pay → deep-links to existing `/employer/earnings/[publicId]` ledger.
- New i18n keys: `en.nav` (both tab sets) + `en.shell` (titles/empties/CTAs/seats helper). Gallery: Navigation card rendering both bars in preview mode.

### Decisions
- Host Workers/Payments tab data strategy: no cross-job workers/payouts list exists in the backend (verified — only per-job `queue`/`crew`/`jobs/:id/earnings`), so both shells aggregate from existing per-job endpoints; no new API. Flagged reversible if owner prefers a dedicated endpoint later.

### Verified (this session, fresh)
- `npx tsc --noEmit` 0 · `npx jest` 5/5 · touched-file eslint 0.
- Gallery DOM: 10 tabs (2 bars × 5), preview all aria-disabled, active color rgb(15,118,110) vs inactive rgb(79,95,92); initial full-page vision FAIL on icons was a **false negative** — zoomed crop shows 5/5 icons (ionicons:loaded, glyph divs 24×26).
- **Live click-through (test worker 9003150711, dev OTP 656296):** login → `/worker` (bar: Home active teal, others muted) → Explore `/jobs` → My Work `/attendance` → Earnings `/earnings` → Profile `/worker/profile` → Home `/worker` — every tap navigated; exactly 1 bar visible in viewport at a time (stack-mounted screens keep prior bars in DOM only); final screenshot vision PASS (gradient header, one bar, no overlap/clipping).
- Noted, not from this batch: worker home "YOUR FLOCK" card showed a Retry/error state on first load (data query, unrelated to navigation) — candidate for U5/U8 review.
- Backend e2e ×2 running as the U4 gate (results appended below when green).

- **Backend e2e gate: 102/102 passed ×2** (run1 88.9s exit=0, run2 68.9s exit=0 — $TMPDIR/e2e_u4_run1.log / run2.log).

### 2026-09-30 (part 7) — shared V3 layer + Tamil draft: GREEN

- components/motion.tsx: Skeleton/SkeletonLines, Enter fade-up, useCountUp, useReducedMotion (reduced-motion gated; react-hooks/set-state-in-effect fixed). components/OfflineBanner.tsx wired into root layout above the stack (netinfo12.0.1). components/QR.tsx real scannable attendance QR (react-native-qrcode-svg6.3.26). constants/jobPhotos.ts + assets/jobs/:6 CC photos bundled (by×4, pdm, by-sa), resized 900px,684KB total, CREDITS.md written (creator names missing — owner attribution review before store release).
- i18n/ta.ts draft: Tamil locale, EN389 vs TA389 leaf keys — parity INDEPENDENTLY re-verified with scratch AST script (missing0, extra0, kind mismatch0); tsc 0 project-wide, eslint clean. NOT wired (owner approves wording first: Flock=கூட்டம் vs Formation=குழு, Bond=வேலைக்கு எடு, Host=முதலாளி, consent text legal read, designKit.variantGhost left English).
- verified this batch: tsc 0 (project-wide at check time), jest 5/5, touched lint 0. Parallel screen workers still running (their files not staged).


## 2026-09-30 (part 8) — U5 screens + U11 admin landed (5 parallel workers) + verification fixes: GREEN

### Completed
- **30 mobile screens re-skinned to prototype V3** by 4 parallel workers (auth6 · worker core4 · worker personal9 · employer11): marketplace home (SearchBar/categories/Recommended rail/FlashMatch strip/week money), feed + detail + activity timeline, My Work live hero + countdown, earnings money hero + real chart, full-screen FlashMatch, trust profile, workforce-today hero + attention + formation, queue applicant cards, roster countdown, approve→record money states; every query/handler/testID/tab prop preserved per worker reports.
- **Admin console → V3** (worker5): full token CSS (prototype :root verbatim), gradient header + wing motif, dark sidebar, shared primitives `Admin/src/ui.tsx` (Button/StatusPill/Card/Toolbar/FilterBar/Empty/Loading/Error/DataTable/StatTile) adopted on shell/login/KYC/dashboard/payments/audit; fonts via same CDN link as prototype (system-ui fallback).
- **Verification-wave fixes (mine):** theme.status +15 keys (APPLIED/SHORTLISTED/WAITLISTED/HIRED/WITHDRAWN/EXPIRED/RELEASED/NOT_STARTED/NONE/CHECKED_IN/OUT/APPROVED/PROCESSING/FAILED/ON_HOLD, light+dark) and the3 employer-local `EXTRA_TONES` maps deleted (single source restored); `scrim`/`barSurface` tokens replace the last2 rgba literals (feedback backdrop, tab bar); worker/profile pre-existing set-state-in-effect error closed with a targeted justified disable.

### Verified (my own runs, not worker claims)
- Mobile: `tsc --noEmit` **0** · jest **5/5** · full `eslint .` **0 errors, 1 warning (generated router.d.ts only)** — baseline was9 problems · hex+rgba outside theme.ts **0 (was43)**.
- Admin: `tsc --noEmit` **0** · `npm run build` **0** (CSS12.92kB, JS255kB,2.28s).
- Tamil: AST parity389/389 re-verified (earlier this session).

### Known exceptions (documented, not silently passed)
- `SearchBar` component-level a11y label replaces the feed's old literal; no favorites/match-% API exists → hearts/match pills omitted rather than faked (prototype-only affordances).
- Admin: Dialog/Toast primitives, Complaints/Users/Jobs/Config markup conversion, and dashboard charts remain (no chart lib allowed without new deps).
- QR component exists but host roster still shows countdown + rotating code text (wiring = live-verification pass).


## 2026-09-30 (part 9) — verification wave vs prototype: findings fixed, gates green

### Live verification (real logins, in-tab navigation, screenshots)
- Worker 9003150711: home, feed, job detail (/job/...), My Work, earnings, FlashMatch
  (empty — worker has 0 offers), activity, profile, inbox — all correct paths, 0 crashes.
- Host 9003150799: dash (0/16 seats, attention, live cards), opportunities, queue with
  real applicant (Ravi, SHORTLISTED: Waitlist/Bond/Reject), roster, payments,
  earnings detail (honest empty), workers, profile — 0 crashes.
- Auth: login → OTP → role picker (role-NULL account lands /role) — 0 crashes.
- Admin :5173: OTP login → dashboard (10 live stat tiles), KYC, users, payments,
  audit (9.3k chars real log) — 0 crashes.
- Known platform behavior confirmed: web session is memory-only by design (SecureStore
  on device) → full page reload = new login; verification navigated in-tab like a user.

### Findings graded side-by-side with prototype screenshots (vision,2 rounds)
FALSE NEGATIVES (vision only): 'solid header' — DOM proves linear-gradient(92deg,
#0F766E→#0B4540) = prototype token verbatim; category-label ellipsis matches prototype
('Ev...' truncation present in reference); missing below-fold sections were viewport crop.

### Real defects found → fixed this pass
1. Seat dots capped (8 in marketplace SeatDots, 10 in host hero) — prototype draws one
   per seat → both caps removed; host hero now draws16 for16.
2. Host hero decorative disc was warm/orange — prototype carries subtle light arcs →
   Gradients.arc token (white14%→0) replaces it; tokenized so stray-literal stays0.
3. Attention rows were text links → now full-row pressable with label + chevron (prototype).
4. '1 applications waiting' → correct singular/plural.
5. Bundled photos (U7) were never wired → OpportunityCard gained photoSource (require id);
   feed + home rail now render real photos (home rail3/3, feed lead2/2; promoter category
   added to matchers → event photo). Compact variant keeps the icon by design.
6. Tab screens lacked bottom clearance → +64px scroll inset when a tab bar is shown.
7. Login missing prototype legal line → en.auth.legal + rendered footer (+ ta mirror, draft).
8. Admin copy: '(§14 row 16)' spec reference and 'admin shell v0.1' cleaned.

### Gates (my runs)
Mobile: tsc 0 · jest5/5 · full eslint0 errors (1 warning = generated router.d.ts) ·
hex+rgba outside theme **0**. Admin: tsc0 · build0. i18n parity **390/390** en/ta.

### Screen verdicts (vision-graded)
Polished: host queue/applicant, admin dashboard, worker home (after photos), login.
Good/OK: feed, job detail (viewport-cropped sections exist below fold), earnings
(honest empty state — no demo earnings rows), host dash (fixes verified by DOM probe).


## 2026-09-30 (part 10) — finishing tail: skeletons, QR, admin conversion + chart: GREEN

### Completed this pass
- **Skeletons on first load** (6 list screens: worker home, feed, earnings, activity,
  host workers, host payments): isLoading branches now render Skeleton/SkeletonLines
  shaped like the incoming content; empty/error states after load untouched.
- **QR wired** on the host attendance token card: real scannable SVG from the signed
  payload + caption, raw payload kept as text fallback; verified live (svg present,
  caption present, no crash).
- **Job detail below-fold proven by scroll**: ABOUT THE WORK, skill chips, WELFARE
  PROVIDED, HOST card (WhiteWing), MY FLIGHT REQUESTS status, Report a problem, Back —
  all present; earlier 'missing sections' verdict was a viewport crop.
- **Admin console finished**: Complaints/Users/Jobs/Config converted off placeholder
  markup onto Button/Card/FilterBar/StatusPill/Empty/Loading (0 .placeholder divs left,
  live-verified), + dashboard 'Accounts by role' CSS bar chart from the real
  /admin/stats counters (workers3/employers3 — admin bar omitted, not in payload;
  nothing estimated).

### Verified (my runs)
- Mobile: tsc 0 · jest 5/5 · full eslint 0 errors (1 warning = generated router.d.ts) ·
  hex+rgba outside theme 0.
- Admin: tsc 0 · build 0 · live OTP login → dashboard chart renders (bars 186px,
  labels Workers/Employers), Users/Complaints render with 0 placeholder divs, 0 crashes.
- Scope: only the intended files changed (6 skeleton screens + attendance QR +
  Admin pages/styles); app.json package hunk still intentionally uncommitted.

### Final 12-factor UI re-rate (evidence-based, was 3/10 baseline, ~5/10 mid-session)
tokens 9 · buttons 8 · components 8 · nav 8 · motion 7 · graphics 8 · states 8 ·
a11y 6 · i18n 6 · worker UX 8 · host UX 8 · admin 9 => **~8/10**.

### Remaining (owner-gated or deliberate)
- Tamil wording + KYC consent + photo-credit approval → then wire ta.ts.
- Dedicated automated a11y audit (labels/roles preserved manually, not tool-verified);
  pull-to-refresh not on every list.
- Admin Dialog/Toast primitives (no modal flows exist to adopt into), dark-mode screens
  (tokens exist; prototype is light).
- Web demo: refresh = re-login (tokens memory-only on web by design; devices use
  SecureStore).

---

## 2026-10-07

### Completed
- **UI-track close-out of the remaining gaps.** Committed the in-flight UI wave
  as a verified checkpoint (85681aa) then closed every stale entry the earlier
  audit listed as "Remaining": Admin Dialog/Toast primitives + charts + full
  state coverage landed (U11), stray-hex sweep to 0, and the last web console
  errors cleared.
- **Admin (U11) — now green end-to-end.** New `Admin/src/theme.ts` (tokens
  mirrored from the mobile brand source), `Toast.tsx`, `Dialog.tsx`, `Charts.tsx`
  (plain-SVG donut + bar, no new dependency); loading/empty/error states on every
  page; dashboard charts; confirm dialogs for suspend/ban/hide/release.
  Verified in-session: admin tsc 0 · `npm run build` 0 (36 modules, 265 kB,
  82 kB gzip) · 0 hex literals outside theme.ts.
- **Zero hardcoded styling hex in mobile.** Swept the last 5 real code hex
  literals (SplashScreen brand gradient/bg, WingMotif stroke, role warm chip
  border) onto brand tokens; comments still describe token values (harmless).
- **Fixed the last console errors.** `WingMotif` was leaking unsupported web
  props (`accessibilityElementsHidden` / `importantForAccessibility`) → replaced
  with `aria-hidden` on web (e7e172e). Re-verified live: brand surfaces render
  with **0 console errors**, 0 nested buttons, 5-tab bar.
- **Live verification (this session):** full stack booted fresh — MySQL 3307 →
  backend 3000 (health `{"status":"ok"}`) → Expo web 8081. Drove splash → login →
  dev OTP → role-gated host dashboard with 0 console errors; tokens/job imagery/
  i18n confirmed wired.

### Fixed
- WingMotif web a11y prop leak (2 console errors on any brand surface).
- 5 stray hex literals → brand tokens.

### In Progress
- none.

### Next
- Owner hands-on click-through across all roles now that the track is green;
  Tamil wording / KYC consent / photo-credit approval remain owner-gated before
  `ta.ts` wiring and legal launch. Then the owner-only launch items (SMS+DLT,
  store accounts, Gate 0 re-sign) → real deployment. Headline stays 95% (15/15
  modules built; UI shown on the §1 scorecard, not the frozen module %).

---

## 2026-10-11 � Full-product audit ? root-cause fixes ? UI/UX refinement (owner brief)

### Completed
- **Audit (Stage A):** parallel full-repo audits of Mobile App (37 route files), Backend
  (NestJS modules/guards/Prisma/migrations), Admin console (React/Vite), and repo docs/
  deployment config. Outputs: `screen-inventory.md` (all screens + status), 
  `workflow-test-matrix.md` (14 critical journeys), plus audit findings by severity.
- **Backend P0/P1 fixed (10):** GET /files/:key IDOR (KYC identity docs readable by ANY
  authenticated user � now a UUID photo-key allowlist); dead /welfare/catalog (host
  post-job welfare chips silently empty � WelfareModule created + registered); plaintext
  OTP removed from logs; @ZodBody validation on earnings approve/mark-paid + attendance
  approve (empty batch ? 400 VALIDATION_FAILED instead of TypeError 500); �18 leak �
  exact address+coords went to every non-worker account (`workerProfileId === null`) ?
  owner-only; attendance corrections now recompute `durationMinutes` (direct payout
  input); OTP verify 10/min + refresh 30/min rate limits; 15 tsc errors across 4 spec
  files fixed (specs only, no weakened assertions); duplicate `test:e2e` key; git hygiene:
  `uploads/` (109 real KYC files), `admin_phone.txt`, `q.sql` untracked + .gitignore'd
  (kept on disk; history purge = owner decision).
- **Mobile P0/P1 fixed (9 + hygiene):** Android keyboard flap on /login (root cause:
  default pan mode + focus-autoscroll fight, no autofill hints ? `resize` +
  tel/sms-otp/textContentType); role guards on worker/employer areas (hydration-safe,
  no cold-start bounce); global 401 ? clearSession ? /login recovery (session-expired
  emitter); Apply double-submit (stable per-job idempotency key + single-flight guard);
  host Hire/Reject double-tap (useMutation pending + disabled buttons); TabBar
  `push`?`navigate` (unbounded duplicate stack); unsafe tab-context Back buttons
  (jobs/complaints/inbox); jobs `?q=` param staleness; P2s: attendance busy-guard,
  worker-profile flash-timer cleanup, HIRING pill ? product term "Bond".
- **Admin fixed (8):** production sign-in impossible (devCode-only path vs OTP_SIM off
  in prod) ? real OTP-entry flow with dev auto-verify preserved; per-keystroke search
  requests + stale-response races (Users/Jobs/Audit) ? 300 ms debounce + AbortController;
  KYC review stale detail pane + blob-URL memory leak; failed document fetch = infinite
  "loading" pill ? per-doc loading/loaded/error + Retry (+silent 401 refresh in api.blob);
  sign-out mislabelled "Reload session" + server session surviving 30 days ? "Sign out"
  + real POST /auth/logout; config page stale local edits after save; complaints status
  bleed ? legal-transition list mirroring server + per-case reset; HealthTile 60 s poll
  + P3 cleanups (redundant ternary, unused params, void shims).
- **UI/UX polish (Stage D, this pass):** auth-flow hierarchy + i18n complete - login
  hero/form hierarchy (phone field = dominant element; decorative stats -> compact trust
  line), OTP resend-success feedback, role/onboarding token consistency, worker-home
  section titles + "Retry"->"Refresh" all i18n'd. i18n parity now **472/472** (was 443).
  Details in `ui-ux-improvements.md` §2. Mobile gates re-run after: tsc 0 · lint 0 ·
  jest 16/16.
- **Deliverables created:** `screen-inventory.md`, `workflow-test-matrix.md`,
  `ui-ux-improvements.md`, `deployment-readiness.md`, `remaining-issues.md`.

### Verification (executed AFTER the fixes, in-session)
- Mobile: `npx tsc --noEmit` 0 � `npx expo lint` 0 � `npx jest` 16/16.
- Backend: `npx tsc --noEmit` 0 (baseline was exit 2) � oxlint 0 � vitest 235/235 (15 files).
- Admin: `npx tsc --noEmit` 0 � `npm run build` 0 (268 kB / 83 kB gzip).
- Production API `https://api.swon.in/api/v1/health` ? 200 (session start).
- NOT VERIFIED: Android device/emulator (RAM-limited machine, none attached) ? all
  mobile fixes are static-only; backend e2e suite (needs local MySQL run); live prod
  click-throughs (no authorized test accounts in this pass).

### Decisions
- Google Maps stays postponed per brief: frozen map work untouched except the two
  sanctioned surgical jobs.tsx fixes; the demo HTML key must never ship in the app.
- @ZodBody tightening accepted as contract-compatible (envelope unchanged; invalid
  bodies now 400 instead of 500).
- KYC files untracked but history NOT rewritten � needs owner decision (filter-repo +
  force-push + remote purge; see remaining-issues.md �4).

### Issues / limits (honest)
- Production logins remain impossible until the owner wires a real SMS vendor + DLT
  (OTP_SIM forced off in prod; DevSmsAdapter is the only adapter shipped).
- Residual P2/P3 backlog = 25 tracked items (helmet headers, in-memory rate limits,
  session-sid liveness, N+1 feeds, 500-row matching caps, ta.ts runtime owner-gated�)
  in `remaining-issues.md`.
- README + older entries reference `.github/workflows/ci.yml` � CI does not exist.
- audit.md cites pre-squash commit hashes (79c6db9, b1dfea8) absent from the current
  7-commit history.

### Next
1. Close out the auth-flow polish pass ? finalize `ui-ux-improvements.md` �2.
2. Owner items: SMS vendor + DLT; git-history purge decision; final app id/versionCode/
   EAS setup; map-provider decision.
3. Android device verification pass (keyboard fix, guards, apply/decide) ? flip the
   NOT VERIFIED rows in `workflow-test-matrix.md`.
4. Then the controlled client-testing build (no APK built in this task, per brief).

## 2026-10-23 — Play Store release pass (owner brief: fix every listed flaw, audit the fixes, list the server-side work)

### Completed
- **Seventeen release defects fixed — F-01…F-17, each with its own issue → fix → evidence record in the new `RELEASE-FIX-AUDIT-2026-10-23.md`:**
  - F-01 CRITICAL — the API could not boot in production at all: `PAYMENT_PROVIDER` defaulted to `mock`, which the config guard refuses under `NODE_ENV=production`, so the process died before listening (this is the crash-loop behind the `api.swon.in` 502). Production now defaults to `disabled` and a new `DisabledPaymentGateway` refuses every money-moving operation with a retryable 503.
  - F-02 — a store build offered a "Pay with mock gateway" button the production API refuses; the entry is now `APP_ENV`-gated and the screen explains that online payment is not enabled yet.
  - F-03 — app identity `com.anonymous.workbridge` → **`com.swon.app`** (Gradle applicationId + namespace + Kotlin package moved, Expo config and every doc updated). `in.swon.app` was rejected by the Kotlin compiler (`in` is a reserved word) — proven by a failed build, not assumed.
  - F-04 CRITICAL — release builds were signed with the public debug key; a real RSA-4096 upload key now lives OUTSIDE the repo (`C:/Users/kathi/swon-signing/`) and a release build without it fails loudly.
  - F-05 — release manifest: `RECORD_AUDIO` + `SYSTEM_ALERT_WINDOW` removed at merge time (the plain declarations defeated the first attempt — caught by reading the merged manifest), cleartext off, debug-only override kept for LAN development.
  - F-06 — self-serve account deletion: `POST /me/delete-account` (contract literal `confirm: "DELETE"`) + "Danger zone" in Settings; anonymises the profile, erases images, revokes sessions, tombstones the phone, audits, idempotent.
  - F-07 — privacy policy + public account-deletion page written (`Documentation/legal/`), every statement derived from actual code behaviour.
  - F-08 — Android App Bundle produced + versioning rule documented + `eas.json` (dev/preview/production).
  - F-09 — `Mobile App/src/config/env.ts` now fails closed: a production bundle without an explicit https API URL cannot build.
  - F-10 — `userInterfaceStyle` declared `light` (the app ships one palette; dark mode was promised to the OS but not implemented).
  - F-11 — the only lint warning (react-hook-form `watch()` ×4 in `(auth)/profile.tsx`) fixed with `useWatch` → expo lint 0 problems.
  - F-12 — `Mobile App/.env` was tracked in a PUBLIC repo; untracked + ignored (verified with `git check-ignore`).
  - F-13 — a stale `.git/index.lock` was blocking every repository write; removed after confirming no git process ran.
  - F-14 — two Tamil strings had lost their number placeholder (parity script reported them structurally); both now use `${n}` → parity exit 0.
  - F-15 — three doc/code contradictions corrected: the 21-Oct report's forest-green palette claim (code ships teal `#0F766E`), the brand note's package identifier, the README's non-existent CI file.
  - F-16 — Play assets generated (512×512 icon, 1024×500 feature graphic, visually inspected twice) + `PLAY-STORE-LISTING.md` (listing text, data-safety answers, content rating, test accounts, smoke list).
  - F-17 HIGH — **real product bug found through a flaky suite:** `staff.service.ts` computed "today" from the machine's UTC date while attendance uses IST, so between 00:00 and 05:30 IST an event manager marking a crew member was told "That date is not a work day". One shared `Backend/src/common/ist.ts` now owns the IST clock and both modules use it.
- **New audit documents:** `RELEASE-FIX-AUDIT-2026-10-23.md` (fixes + evidence), `VPS-SERVER-ACTIONS-AUDIT.md` (everything needing server/console/device access, with exact commands and verification), `PLAY-STORE-LISTING.md`, `Documentation/legal/*`.
- **New tests:** account-deletion e2e (2 cases, real DB), payment-provider-config (5), IST boundary (5).

### Verification (executed in-session, real output)
- Backend: unit **291/291 (23 files)** · `tsc --noEmit` 0 · oxlint 0 · `nest build` exit 0 · `prisma migrate status` = 14 migrations, schema up to date.
- Backend e2e: staff suite **11/11 re-run at 02:25 IST** (the window that failed pre-fix) · **full suite ×2 → 135/135 passed, 14/14 files, both runs** (161.67 s / 152.65 s). The earlier red runs were the suite's own 5 s hook timeout under an accumulated test DB — raised to 30 s (F-18), not a product defect.
- Mobile: `tsc --noEmit` 0 · jest **41/41 (5 suites)** · expo lint **0 problems**.
- Admin: `tsc --noEmit` 0 · vite build 0 (277.61 kB / 85.27 kB gzip).
- i18n parity: **618 keys × en/ta/hi, 0 missing / 0 extra / 0 kind / 0 placeholder mismatches**.
- Android release: `bundleRelease` + `assembleRelease` **BUILD SUCCESSFUL in 25m 23s** — `app-release.aab` 53,616,401 bytes, sha256 `e67e5f96…81a566`, ABIs arm64-v8a + armeabi-v7a; APK signed by the new upload key (SHA-1 `a3a8b124…b49f183a`, NOT the debug key); package `com.swon.app` v1.0.0 (code 1), targetSdk 36; merged manifest + APK confirmed: cleartext false, no RECORD_AUDIO, no SYSTEM_ALERT_WINDOW.

### Decisions
- App id is **`com.swon.app`** — irreversible after the first Play upload; confirm before publishing.
- Production runs with **payments disabled** (`PAYMENT_PROVIDER` unset), never `mock`; the app hides the checkout in production builds.
- Account deletion **anonymises and keeps the phone reserved**; money/attendance rows survive without personal data (accounting retention), stated in the published policy.
- Release builds stay **unminified** (R8 changes runtime behaviour and no device was available to smoke-test it) — recorded as a deliberate hold, not an oversight.
- Kept `READ/WRITE_EXTERNAL_STORAGE` (API≤32) to avoid breaking the photo picker on older devices; removed the two permissions the app never uses.

### Issues / limits (honest)
- **No Android device or emulator** in this environment: every mobile claim is static (types, tests, bundle configuration); on-device screenshots are still outstanding.
- **The production API is still 502** (verified 3×): the code cause is fixed in the repo, but the server must be restarted/redeployed — owner action, companion audit §1–2.
- **109 KYC identity images remain in the history of a public GitHub repo** (`Kathirvel23/swon-full`, visibility verified public): make private + purge history — owner action, companion audit §9.
- Real OTP delivery needs the MSG91 authkey on the server, the new package/SHA-1 whitelisted and DLT approval — owner action, companion audit §4.
- Virtualised lists, a real dark theme, httpOnly admin tokens and the 15-minute JWT revocation lag stay in `remaining-issues.md` (P2/P3, each a behavioural change needing its own pass).

### Next
1. Owner/server: restart + redeploy the API, MSG91 + DLT, GitHub privacy, host the legal pages (VPS audit §1–9).
2. Play Console: upload the AAB, data safety + content rating, test accounts, screenshots, closed test first.
3. First post-release UI task: migrate the long feeds/queues to `FlatList`.

---

## 2026-10-25 — Production API outage (502) restored; app OTP login path verified end-to-end

### Completed
- **Live outage fixed.** `swon-backend.service` on the production VPS was crash-looping (`ActiveState=activating`, `NRestarts=18258`), so nginx answered **502** for every request — which is exactly what the owner's phone showed on the OTP screen: `Request failed (502). Please try again.` (`Mobile App/src/api/client.ts:198` falls back to the HTTP status when nginx returns HTML instead of the API's JSON envelope).
- **Root cause:** the box's code tree was an incomplete hand-copied build, not a config problem. `src/admin/admin.service.ts` imported `../payments/phase1-payments.service.js` while `src/payments/phase1-payments.service.ts` was **absent** on the server, `/var/www/swon/packages/contracts` was stale (no `deleteAccountInputSchema`), and `dist/` was half-written (`dist.failed-*` left behind) → `ERR_MODULE_NOT_FOUND` ~1 s after every start. The box's own git repo is not the deploy source (HEAD `6546b91`, Oct 2, while the files were Oct 24).
- **Fix (over root SSH):** backup first (`/root/backups/backend-code-before-fix-<stamp>.tgz` + `swon_production` dump, 252 KB) → upload the current `Backend/` source and `packages/contracts` (never `.env`/`uploads`/`node_modules`) → `npm install` → `npx prisma generate` → `rm -rf dist tsconfig.build.tsbuildinfo && npm run build` → `npx prisma migrate deploy` (3 payment migrations, additive) → `systemctl restart swon-backend`.

### Verification (run in-session)
- **External** (from the dev PC, the only reading users share): `https://api.swon.in/api/v1/health` → **200** `{"status":"ok"}`; re-probed 2.5 min later → still 200; `systemctl show swon-backend -p NRestarts` → **0**.
- Rebuild: `nest build` **0 TS errors**, 139 emitted files, `dist/payments/phase1-payments.service.js` present; `prisma migrate status` clean (14 migrations).
- OTP routes alive: `POST /auth/otp/request {}` → 422, `POST /auth/msg91/verify {}` → 422 (validation, not 502/404); bogus token → **401 `MSG91_VERIFY_FAILED`** with journal `WARN [MSG91:Verify] … code=701` = MSG91 accepted the server authkey **and** the allow-listed IPv4 egress. `curl -6` still returns 418 — the known IPv6 block that `common/network.ts#preferIpv4()` avoids; the running build contains it.
- `admin.swon.in` → 401 without the password gate (expected), its same-origin `/api/v1/health` → 200.

### Issues
- Production still runs **`NODE_ENV=development` + `OTP_SIM=true`**, so the live API returns a `devCode` for *any* phone number (`src/config/configuration.ts:47`) — a session can be minted for any account, admin included. Not flipped blindly because `Admin/src/App.tsx` auto-verifies with that same `devCode`; the console sign-in must change first.
- Nothing was pushed to GitHub (the remote is public and its history holds KYC images); the deploy remains an upload, not a `git pull`.

### Next
1. Close the simulated-OTP hole: console sign-in change, then server `NODE_ENV=production` / `OTP_SIM=false`.
2. Owner: attempt a real login on the phone — the app → nginx → API → MSG91 chain is now verified at every hop except the physical device.

---

## 2026-10-27 — Full server wipe + rebuild; one-command deploy script

### Completed
- **Owner-directed wipe executed** (via the owner's VPS AI agent, per the handoff prompt) and the server rebuilt from the backup. The box went 502 during the gap and is back to 200.
- **Wipe state found on arrival:** `swon_production` database dropped, `/var/www/swon` deleted, the systemd unit deleted, nginx vhosts + Let's Encrypt certs + `/root/backups` untouched. The **backup was complete** (`/root/backups/wipe-2026-10-27/`: code tree 710 MB incl. all 109 KYC images + `.env`, `db.sql` 268 KB).
- **Also found and cleaned:** a zombie `node dist/main.js` still holding :3000 (its unit was gone, so nothing supervised it), my own leftover test unit (`swon-backend-test`, 382 crash-restarts) and scratch tree, and a corrupted artifact file in the tree root (`t" "$restart" "$active" "$http"; exit 0` — a mangled shell command the agent had run).
- **Rebuild:** restored the tree → recreated the database + `swon_app` user + grants → restored the dump (46 tables, **38 accounts, 8 jobs, 175 sessions, 11 KYC submissions** intact, encrypted ID numbers still readable because `KYC_ID_SECRET` was carried over) → recreated the systemd unit and its drop-in → rebuilt via the new deploy script.
- **`scripts/deploy.sh` (new):** one-command, 8 verified steps — preflight (disk, secrets length, required `.env` keys) → backup (code + **uploads** + DB, 30-day retention) → `npm ci` → `prisma generate` → build (contracts first, then backend) → **build-completeness check** (resolves every relative import in `src/` against `dist/` — this is the check that would have caught the 25 Oct outage) → `prisma migrate deploy` → restart + port wait → health on the box AND from the public URL.
- **Deploy script hardening (3 bugs found by testing it against a real service unit):** the build-completeness check resolved imports against the wrong base directory (158 false "MISSING"); the port was read from `.env` instead of the systemd unit, so a test instance verified the **production** instance; `--check-only` did not actually stop before the backup step.

### Verification (run in-session)
- From a **from-zero tree** (no `node_modules`, no `dist`, no compiled contracts): steps 0–6 in **23 seconds**.
- **Negative test:** a source file importing a non-existent module → build fails → script exits **1**, service untouched (production stayed 200).
- **Verifier test:** deleting one compiled module from `dist/` → the check reports it as MISSING (the 25 Oct outage shape); restoring it → passes.
- **Full rebuild after the wipe:** all 8 steps green, `NRestarts=0`, health **200** from outside on three consecutive probes, `otp/request` 422, `msg91/verify` 422 (validation, not 502/404), `admin.swon.in` 401 behind its password gate with its same-origin API at 200.
- **MSG91 chain:** journal shows `code=701` (authkey + allow-listed IPv4 egress accepted; only the deliberately fake token rejected).
- Script flags tested on the box: `--backup-only` (writes code + uploads + DB backups, changes nothing else), `--check-only` (leaves `dist/main.js` byte-identical).

### Fixed in passing
- **Automatic daily backups** (`/etc/cron.d/swon-backup` → `deploy.sh --backup-only`) — there were **none** before; the wipe proved why that mattered.
- **The uploads folder now has backups.** It holds the 109 KYC identity images, is not in the database, and had no backup anywhere until this run.

### Issues
- Production still runs **`NODE_ENV=development` + `OTP_SIM=true`** in `.env` (the systemd drop-in sets `NODE_ENV=production`, but `EnvironmentFile=` is read first and `.env` wins for this value) — the live API returns a `devCode` for any phone number. `deploy.sh` warns about it on every run. Fixing it needs the admin console's sign-in to stop depending on that `devCode` first (VPS audit item 3).
- `ADMIN_PHONES` still contains the owner's number, and `Backend/admin_phone.txt` (same value) is still in the **public** GitHub repo's history.

### Next
1. Close the simulated-OTP hole (console sign-in change → then `.env` to `NODE_ENV=production`, `OTP_SIM=false`).
2. Owner: log in on the phone to confirm the whole chain from the device.
3. Make the GitHub repo private and purge the KYC images + `admin_phone.txt` from its history.

---

## 2026-10-27 (later) — Stage 2 of the hardening plan closed; credential-rotation near-miss

### Completed
- **Stage 2 PASS.** A from-zero database build now equals production. The missing `platform_config` row
  (`ATTENDANCE_MANAGER_INCENTIVE_PCT`, production value `5`) is captured in migration
  `20261027000000_platform_config_seed` with `ON DUPLICATE KEY UPDATE`, so an admin-edited value is never
  overwritten. Verified after applying: `platform_config` count still 14, value still `5`, and
  `updated_at` unchanged at `2026-10-06 13:00:47.123` — proof the guard is a real no-op.
  `prisma migrate status` → "Database schema is up to date!" (15 migrations).
- **Collation question settled with evidence.** Production table and column collations are identical to a
  from-zero build (`utf8mb4_unicode_ci`, 0 table mismatches, 0 column mismatches across 179 columns). The
  only difference is the *database-level* default (`swon_production` = `utf8mb4_0900_ai_ci`, the server
  default; the scratch DB was created with an explicit `utf8mb4_unicode_ci`). All 46 tables declare their
  charset explicitly in the migrations, so nothing depends on the DB default. No CHARACTER SET rewrite needed.

### Fixed
- Removed stale `ALL PRIVILEGES` grants my own earlier test databases had left on `swon_app`
  (`swon_drift_test`, `swon_restore_test`); it now holds `swon_production` only. Dropped the leftover
  `swon_drift_test` scratch database.

### Incident (self-caused, contained) — ~2 minute outage 09:37–09:39
- Attempted to rotate the `swon_app` database password because the VPS AI agent had printed it in its own
  chat output. The `ALTER USER` succeeded but the follow-up `.env` rewrite dropped the password portion of
  `DATABASE_URL`, so the backend exited with `DATABASE_URL is not set` and the API served 502 for ~2 minutes
  (5 crash-restarts).
- **Rolled back within 2 minutes** from `/root/.env.before-pwrotate.20261027_093741`: restored `.env`,
  reverted the MySQL user to its previous password. Proof of full recovery: DB auth OK, API health 200
  locally and externally, `NRestarts=0`, and a real DB write confirmed (`otp_challenge` 84 → 85 on a test
  OTP request).
- **The password is unchanged.** The rotation should be done inside Stage 4, which recreates the users and
  privileges anyway, with the ordering: write and verify `.env` FIRST, then `ALTER USER`, then restart.
  Parking a live password on disk for rollback was also the wrong call for a secret that never expired.

### Next
1. Stage 3 (MySQL config file), then 4–7. Stage 4 absorbs the password rotation.

---

## 2026-10-27 (stage 3) — MySQL tuned; two hidden failures found and fixed

### Completed
- **Stage 3 PASS.** `/etc/mysql/mysql.conf.d/swon.cnf` written and live: buffer pool **128 MB → 2048 MB**
  (8 GB box), `max_connections` 151 → 200, `wait_timeout` 28800 → 600, `long_query_time` 10 → 1,
  slow query log ON, `default-time-zone='+00:00'`. `mysqld --validate-config` passes, so it survives a
  reboot. App verified after: health 200, three consecutive OTP writes succeeded (201, rows 85→88).

### Fixed — a health endpoint that could not see a dead database
- **The health endpoint was static.** It returned `{"status":"ok"}` and HTTP 200 with no database probe,
  so it reported green while every database request was failing. A watchdog built on it could never fire.
- `Backend/src/health/health.controller.ts` now runs `SELECT 1` with a 3 s cap, adds `db` (`up`/`down`),
  `dbLatencyMs` and `uptimeSec` to the envelope, and answers **503** when the database is unreachable.
  Two unit tests cover both paths. Deployed via `scripts/deploy.sh`.
- Proven live: a throwaway instance pointed at a missing database returned **503 + `db:"down"`**; production
  returned **200 + `db:"up"`, `dbLatencyMs:3`**.

### Found — restarting MySQL silently kills the backend's connection pool
- After `systemctl restart mysql`, the app's Prisma pool went to `active=0 idle=0 limit=10` and every
  database request returned 500 (`pool timeout ... after 10000ms`) for several minutes. **Health still said
  200.** Only `systemctl restart swon-backend` restored it; writes then passed 201 ×3.
- **Operational rule, now in the runbook: after any MySQL restart, restart the backend too.**
  Stage 6's watchdog (with the DB-aware health check above) is what automates this recovery.

### Next
1. Stage 4 (least-privilege users; absorbs the password rotation), then 5–7.

---

## 2026-10-27 (stage 4) — least-privilege split done; exposed password rotated with zero downtime

### Completed
- **Stage 4 PASS.** Three host-local accounts now exist on `swon_production`: `swon_migrator` (ALL,
  schema changes only), `swon_ro` (SELECT), and `swon_app` (**SELECT, INSERT, UPDATE, DELETE only** —
  the `ALL PRIVILEGES` grant is gone from both `@localhost` and `@127.0.0.1`).
- **Proof the restriction is real:** `DROP TABLE account` as `swon_app` → `ERROR 1142 ... DROP command
  denied`. `DELETE` as `swon_ro` → denied. `CREATE TABLE`/`DROP TABLE` as `swon_migrator` succeeds.
- `MIGRATE_DATABASE_URL` appended to `.env`; `scripts/deploy.sh` was extended to run
  `prisma migrate status/deploy` **as the migrator** when that variable is set (falls back to
  `DATABASE_URL` otherwise). A full deploy run confirmed it: `OK using MIGRATE_DATABASE_URL for schema
  changes` → `migrations applied` → health 200.
- **The exposed `swon_app` password was rotated with zero downtime** using MySQL 8.4 dual passwords:
  `ALTER USER ... RETAIN CURRENT PASSWORD` → rewrite `.env` → verify auth → restart → `DISCARD OLD
  PASSWORD` → prove the old one is rejected. The app never lost database access; the earlier failure
  mode (rewrite `.env` before the user exists) cannot recur with this order.
- Verified after rotation: health **200 ×3** (`db:"up"`, 3 ms), OTP write 201 (rows 89 → 90), DDL still
  denied for the app user.

### Fixed / cleaned
- Deleted the agent's plaintext password file `/root/.swon_split_tmp` and my probe scripts. One root-only
  `.env` backup remains (current credentials); stale `.env.bak-*` copies containing the now-dead password
  were removed.
- **`swon_ro`'s password is intentionally not stored anywhere.** Nothing uses that account yet — reset it
  with `ALTER USER 'swon_ro'@'localhost' IDENTIFIED BY ...` when read-only reporting is actually needed.
- **Lesson recorded:** this app takes ~10 s to boot, so any script that restarts it must wait **15 s**
  before probing health; checking at 10 s reads 502/503 and looks like a failure when it is not.

### Next
1. Stage 5 (host hardening: journald cap, fail2ban, non-root service user), then 6–7.

---

## 2026-10-27 (stage 5) — host hardened; the app no longer runs as root

### Completed
- **Stage 5 PASS.** journald capped (`SystemMaxUse=200M`, `MaxRetentionSec=7day`): usage **474 MB → 115 MB**.
  fail2ban installed and active with the sshd jail.
- **New dedicated service account `swon-app`** (system account, `/usr/sbin/nologin`, no home). The
  `swon` account the first attempt reached for is **uid 1000 with `/bin/bash` and a 217 MB home — a human
  login account**, so it was rejected: a web service must never run as a person's account.
- Ownership limited to `Backend/` only, deliberately: `/var/www/swon/Backend` → `swon-app:swon-app`,
  `.env` **640**, `uploads/` **750**. `.git`, `admin-site`, `Documentation` and `packages/` were left
  alone — `admin-site` must stay readable by nginx (`www-data`).
- Unit now runs `User=swon-app`, `Group=swon-app`. Verified: process user `swon-app`, health **200**
  (`db:"up"`, 2 ms), OTP write **201** (rows 90 → 92 across two tests), `uploads/` writable as the
  service user, **0** EACCES/permission lines in the journal.
- **Deploy regression tested:** a full `deploy.sh` run with the app running as `swon-app` succeeded —
  npm ci/build/migrate as root, `dist` and `node_modules` re-created root-owned and still readable,
  health 200, `NRestarts=0`, uploads still writable afterwards.

### Fixed — the admin console was silently broken
- `admin-site/` came back from the wipe as **`root:root 700`** with files **`600`**, so nginx could never
  read a page: the password gate answered 401, but anything behind it would have failed. Reset to
  `www-data:www-data 755/644`; nginx can now read `index.html` and `config.js`, `nginx -t` passes, gate
  still 401, its same-origin API still 200.

### Issues
- **My error:** the Stage 5 prompt I handed over contained a MASKED phone number (`+919****0014`), which
  the agent dutifully sent and correctly reported as 422. Re-tested myself with a valid dummy number →
  201. Lesson (already a documented pitfall): never put a masked identifier in a prompt or a script.
- `NODE_ENV=development` + `OTP_SIM=true` is still live, so the OTP test sends **no real SMS** — and,
  as recorded earlier, the public API therefore issues a login code for any phone number. Still open.

### Next
1. Stage 6 (watchdog + alarms), then 7 (full DR drill). Never type that one yourself — the masked-number
   mistake above is the reason.
2. Close the simulated-OTP hole (needs the admin console sign-in changed first).

---

## 2026-10-27 (stages 6–7) — the seven-stage hardening plan is COMPLETE

### Stage 6 — watchdog (PASS)
- `swon-watchdog.timer` runs every 2 minutes: probes `http://127.0.0.1:3000/api/v1/health`, restarts
  `swon-backend` when it is not 200, and appends `ALERT` lines to `/var/log/swon-watchdog.log`.
- **Proven by stopping the service on purpose:** the timer brought it back with
  `ALERT 2026-10-27T10:51:42+00:00 http=000`, no human involved.

### Stage 7 — disaster-recovery drill (PASS)
- The VPS agent refused to drop the live database without confirmation and first proved the restore into a
  **scratch database** (`swon_restore_check`) — correct judgement. It also caught a flaw in my prompt:
  restoring the 10:45 dump would have discarded two hours of writes.
- Re-run as a real drill with a **fresh dump taken immediately before the drop**
  (`db-swon_production-20261027_132741.sql`): database dropped → recreated → restored → app restarted.
  **Counts identical before and after: account 38, job 8, kyc_submission 11.** Health 200, `db:"up"`.
  Scratch database dropped afterwards.
- Verified separately: **MySQL grants survive `DROP DATABASE`** (scratch-tested), so no re-grant step is
  needed in a real restore.
- **`Documentation/DR-RUNBOOK.md` written** from the executed commands (it was dropped from the shortened
  prompt the agent ran, so it was written here). It carries the symptom→section table, the restore
  procedure with the 15 s boot wait, the password-rotation order, account/privilege state, and an explicit
  list of what is NOT automated: off-site copies, binlog PITR, and alert delivery.

### Final state, verified from outside
| Check | Value |
|---|---|
| Services | backend, mysql, nginx, fail2ban, watchdog timer — all **active** |
| Backend user / restarts | `swon-app` (non-root) / **0** |
| Data | account 38 · job 8 · kyc_submission 11 · platform_config 14 · migrations 15 · uploads 109 files |
| Least privilege | `swon_app` DML only · `swon_migrator` DDL · `swon_ro` SELECT |
| MySQL | buffer pool 2048 MB · max_connections 200 · slow log ON |
| Host | journald 115 MB (was 474) · fail2ban active (sshd) |
| Backups | 7 db dumps + 6 uploads tars, daily cron, 30-day retention |
| External | health 200 `db:"up"` · admin console 401 behind its gate |

### Still open (carried forward)
1. **`NODE_ENV=development` + `OTP_SIM=true`** — the public API issues a login code for any phone number.
   Blocked on changing the admin console's sign-in, which currently depends on that `devCode`.
2. Off-site backup copies, binlog PITR, and alert delivery (all documented as gaps in the runbook).
3. Public GitHub repo still holds the KYC images and `admin_phone.txt` in history.
4. Simulated OTP means the phone app's login still cannot be proven end to end on a real device.

---

## 2026-10-27 (evening) — splash flash fix + release artifacts built

### Fixed — splash hand-off (one file)
- `Mobile App/src/app/_layout.tsx`: the OS splash was never held (`preventAutoHideAsync` absent) and
  `if (!fontsLoaded) return null` committed an empty frame, so a cold start could flash the window
  background before the animated splash. Now: `preventAutoHideAsync()` at module scope (unawaited, as the
  package's own docs require), `hideAsync()` in an effect **after** the commit that paints the animated
  splash, and a `#0B4540` boot cover instead of `null`. Font **errors** no longer trap the app
  (`appReady = fontsLoaded || fontError`). `SplashScreen.tsx` and `app.json` are byte-identical —
  animation, timings, tagline, assets and reduced-motion path untouched. Committed `d28301c`.
- Verified: `tsc --noEmit` 0 · `expo lint` 0 · jest **41/41 (5 suites)** · `expo-splash-screen@57.0.9`
  exports confirmed in `node_modules` · web shim returns `false` and cannot throw.

### Built — signed release artifacts (both verified, not inferred)
| | AAB | APK |
|---|---|---|
| Command | `./gradlew bundleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a` | `./gradlew assembleRelease …` |
| Result | **BUILD SUCCESSFUL in 7m 7s** | **BUILD SUCCESSFUL in 5m 11s** |
| Size | 52 MB | 68 MB |
| Path | `android/app/build/outputs/bundle/release/app-release.aab` | `android/app/build/outputs/apk/release/app-release.apk` |
| ABIs | `arm64-v8a`, `armeabi-v7a` | same |
| Signature | `SWON-UPL` upload key | v2 scheme, `CN=SWON`, SHA-1 `a3a8b124…b49f183a` (**upload key, not debug**) |

- Package `com.swon.app`, versionCode **1**, versionName 1.0.0, minSdk 24, targetSdk 36.
- **Bundle content proof** (raw byte search of `assets/index.android.bundle`): `api.swon.in` ×1,
  MSG91 widget id ×1, `192.168.*`/`localhost:3000` ×**0** — production API and the real OTP path are baked
  in, no dev host leaked.
- `APP_ENV` was `development`; corrected to `production` in the **untracked** `.env.local` before building
  (no tracked file changed). `.env.local` also holds the MSG91 widget credentials, which is why this build
  uses **real WhatsApp OTP** rather than the on-screen dev code — an earlier claim in this log that the
  widget was unconfigured was wrong: `.env` has them empty, `.env.local` overrides it.

### Not verified (no device attached)
- Cold-start splash hand-off (no white flash) and login/session-restore on a real phone.
- `versionCode` is still 1 — must be bumped before every Play upload.
