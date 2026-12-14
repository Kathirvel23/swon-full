# SWON (WorkBridge) - Technical Audit and Portfolio Source Document

**Prepared:** 11 November 2026
**Repository:** `C:\Users\kathi\WorkBridge`
**Product name:** SWON (repository/package prefix: WorkBridge)
**Document purpose:** a single, evidence-based source for a resume, LinkedIn profile, freelance profile and portfolio case study.

---

## 0. Evidence basis, method and status legend

### 0.1 What this audit is based on

This audit was reconstructed from the repository itself, its documentation set, git history, and live probes run on 11 November 2026. The earlier chat transcript was **not available in this session**, so no claim below depends on remembered conversation. Where the repository and a document disagree, the code, migrations, tests or live response is treated as primary evidence and the disagreement is stated.

Evidence used:

- Source code in `Backend/`, `Mobile App/`, `Admin/`, `packages/contracts/`, `webapp/` and `scripts/`.
- `Backend/prisma/schema.prisma` and all 21 migrations.
- 70+ files in `Documentation/`, including audit trails, release reports, finance reports, runbooks and deployment readiness.
- Git history: 27 commits, author identities `Hermes <hermes@local>` and `Kathirvel <kathirvel232008@gmail.com>`.
- Commands executed during this audit (results quoted in section 8).
- Public endpoints probed on 11 November 2026.

### 0.2 Important limitation: no prior conversation

The instruction was to analyse "our previous conversation history". That history is not present in this session. The repository contains unusually detailed written records of decisions, fixes and verification, and those are used instead. Anything that could only be known from chat (for example, verbal scope agreements, personal authorship of a file, or a client contract) is marked **not verifiable** rather than guessed.

### 0.3 Status legend used throughout

| Label | Meaning |
|---|---|
| **Verified** | Directly confirmed by running a command, reading code, reading a migration, or a live HTTP response during this audit. |
| **Implemented** | Code and (usually) tests exist; not necessarily exercised in production. |
| **Partial** | A real implementation exists but a material part is simulated, disabled, or incomplete. |
| **Planned** | Explicitly documented as future work, with no implementation found. |
| **Unverified** | Claimed in a document but not independently proven. |
| **Not claimed** | No evidence exists; must not appear in a resume or portfolio. |

### 0.4 One conflict that must be resolved before quoting status

Two project documents give opposite completion figures:

- `README.md` line 70: "**0% of V1 modules complete**", dated to the September foundation phase.
- `Documentation/client-progress.md`: "**95%**", with all 15 modules marked 100% and "Everything that can be programmed is now programmed" (last updated 26 September).

The README statement is stale: it predates the implementation waves recorded in `Documentation/audit.md`, the finance build, and the November release artifacts. The code, tests and migrations support the client-progress position for **feature implementation**, not for **market launch**. This document therefore uses:

> **V1 feature scope: implemented. Production status: hosted pilot, pre-launch. General availability: not reached.**

Do not put "95% complete" on a resume without explaining what the remaining 5% is (store accounts, real users, financial go-live gates, device verification, operational sign-off).

---

## 1. Project Overview

### 1.1 Project name

**SWON** - a temporary workforce marketplace and workforce-management platform.

The repository folder is `WorkBridge/` and package names use `workbridge-*`. Documentation (`Documentation/BRANDING.md`) states that these are technical identifiers, not the product brand. The live domain is `swon.in`.

### 1.2 Project purpose

SWON connects people looking for short-term, daily or event-based work with employers who need workers or crews, and provides the operational record around that work: identity verification, hiring, attendance, wage calculation, payment tracking, ratings and complaints.

It is not only a job board. It is a two-sided marketplace **plus** a lightweight workforce-management back office (hiring queue, crew roster, attendance, earnings, payment records, dispute handling).

### 1.3 Problem it solves

The target market is informal and semi-formal daily labour in Tamil Nadu, India. The problems addressed by the implemented workflows are:

- **Discovery:** workers find nearby work by area, category, date, pay and skills; employers find available workers.
- **Trust:** phone-based accounts, KYC review, verification badges, ratings and complaint history.
- **Hiring coordination:** applications, shortlisting, waitlists, seat-limited hiring, crew rosters and release reasons.
- **Attendance disputes:** rotating signed QR check-in/out, time windows, employer approval, audited corrections and no-show sweeps.
- **Pay transparency:** server-calculated earnings from approved attendance, commission snapshotted per earning, manual settlement references, and a double-entry ledger for platform accounting.
- **Accountability:** append-only audit trail, admin sanctions, complaint cases and document-access logging.

### 1.4 Target users and industry

| Dimension | Evidence-based description |
|---|---|
| Primary workers | Daily-wage, temporary, event, hospitality, logistics and similar blue-collar workers in Coimbatore and Tiruppur, Tamil Nadu. |
| Primary employers | Shops, sites, events, small businesses and other hosts needing one worker or a crew for specific dates. |
| Geography | Coimbatore (15 seeded areas) and Tiruppur (10 seeded areas), with an expanded Tamil Nadu area seed added later. |
| Languages | English, Hindi and Tamil string tables ship in the app; English is the default. |
| Industry | Staffing / gig work / local services marketplace; workforce operations software. |

The area and category seed data are in `Backend/prisma/migrations/20260925081400_seed_reference/` and `20261031130000_seed_tamil_nadu_areas/migration.sql`. The landing page copy (`webapp/README.md`) describes the three shipped languages and two cities, and explicitly states that no statistics, testimonials or customer logos were invented.

### 1.5 Project type

A **mobile-first two-sided marketplace with workforce-management back office**, delivered as:

1. A React Native / Expo Android app for workers and employers.
2. A NestJS REST API (`/api/v1`) backed by MySQL.
3. A separate React/Vite admin console for operations, KYC, moderation, payments and finance.
4. A shared TypeScript contracts package.
5. A static marketing/download landing page.

It is not an ERP, not a CRM, and not a pure API product. "Marketplace SaaS" or "vertical marketplace + operations platform" are accurate labels. "Enterprise ERP" would not be.

### 1.6 Current development status

| Area | Status on 11 Nov 2026 | Basis |
|---|---|---|
| V1 feature scope (15 modules) | **Implemented** | Code, 21 migrations, 433 backend unit tests, 91 mobile tests, green type-checks. |
| Mobile app | **Release artifacts built; not verified on a physical device in this audit** | Signed APK/AAB reports in `Documentation/`; no device or emulator attached in the recorded sessions. |
| Android store release | **Prepared, not verified as published** | Play release pack and listing copy exist; no evidence of an uploaded/published listing. |
| Backend API | **Live** | `https://api.swon.in/api/v1/health` returned 200, `db:"up"` on 11 Nov 2026. |
| Marketing site | **Live** | `https://swon.in` returned 200 (23,162 bytes). |
| Admin console | **Deployed behind HTTP Basic Auth** | `https://admin.swon.in` returned 401 without credentials; not functionally tested in this audit. |
| Online payments | **Configured, live transaction unverified** | Health reports `paymentProvider:"razorpay"`, `paymentsLive:true`, `payoutsLive:false`. Prior docs say go-live gates remain open. |
| Worker payouts | **Disabled** | Health reports `payoutsLive:false`; no beneficiary/`fund_account_id` per worker. |
| Marketplace liquidity | **Pilot / effectively empty** | Last recorded production snapshot: 4 accounts, 5 jobs, 0 applications (30 Oct). Another snapshot recorded 38 accounts, 8 jobs (27 Oct). Neither is a growth metric. |
| General availability | **Not reached** | Open store, device, financial and operational gates listed in section 8. |

**Honest summary:** this is a substantial, feature-complete pre-launch product with real production infrastructure and unusually rigorous internal verification records. It is not a launched business with proven traction.

---

## 2. My Role and Responsibilities

### 2.1 Evidence-based finding (read before writing any resume claim)

Two primary artifacts describe the working model:

1. `.hermes.md`, "working rules for Hermes":
   > "Owner is non-technical and approves at gates. All code is written by agents."
2. `Documentation/DATABASE-VPS-ARCHITECTURE.md`, line 5:
   > "**Owner:** kathi (execution via the VPS AI agent, or by Hermes over root SSH)."

Git history has two author identities: `Hermes <hermes@local>` and `Kathirvel <kathirvel232008@gmail.com>`. The documentation repeatedly describes work as executed by an agent ("Hermes", "the VPS AI agent"), with the owner approving at gates.

**Therefore, the defensible role on this project is founder / product owner / technical director of an AI-assisted delivery process. It is not, on the available evidence, hands-on full-stack developer, database designer, or server administrator.**

This matters. A resume bullet that says "built a NestJS backend" invites questions about module structure, dependency injection, transaction isolation, Prisma migration strategy and debugging. If you cannot answer those from your own work, the claim will not survive a technical interview, and it misrepresents the project. The stronger and truthful positioning is the one below.

### 2.2 Responsibilities supported by evidence

| Responsibility | What the evidence shows | Verdict |
|---|---|---|
| Product ownership and scope | Defined the 15 V1 modules, target cities, roles, brand and release goals; approved gates. Recorded across `client-progress.md`, `EXECUTION_PLAN.md`, `audit.md`. | **Supported** |
| Requirements and domain rules | Decisions on KYC consent, commission model, payout policy, matching weights, complaint holds, cancellation rules; captured in `FINANCIAL-POLICY-DECISIONS.md`, `UI_UX_FLOWS.md`, `Database/STATE_MACHINES.md`. | **Supported** (decision ownership; not necessarily authorship of the documents) |
| Architecture direction | Chose mobile + API + admin structure; approved the modular monolith, MySQL/Prisma, and the financial-controls programme. | **Supported as approver/director** |
| Release management | Gate reviews, release audits, Play release pack, go/no-go decisions. | **Supported** |
| Acceptance testing | Owner testing passes are listed as a required milestone; the `.hermes.md` rules require verification before "done". | **Supported as acceptance owner** |
| Production risk ownership | Approved server hardening, credential rotation, backup/DR, least-privilege changes and incident responses. | **Supported** |
| Vendor/account decisions | MSG91/DLT, Google Play Console, Razorpay merchant account, domain and VPS. | **Supported** |
| Brand and UX direction | Approved SWON naming, colour language, prototype iterations and screen redesigns. | **Supported** |
| Writing application code | `.hermes.md` states all code is written by agents. | **Not supported** |
| Database schema design authorship | Schema and migrations exist; authorship is attributed to the agent workflow. | **Not supported personally** |
| API implementation | 139 route decorators exist; no evidence the owner wrote them. | **Not supported personally** |
| Authentication/payment implementation | Implemented in code; evidence points to agent execution. | **Not supported personally** |
| Server administration | Executed via root SSH/VPS agent; owner approved. | **Not supported personally** |

### 2.3 Recommended role titles

Use one of these, depending on the audience:

- **Founder & Product Lead** - best overall; accurate for a founder-led product.
- **Technical Product Owner / Product Architect** - best for contract or product roles.
- **AI-Assisted Delivery Lead** - honest and increasingly relevant; describes directing coding agents through specification, review and verification.
- **Fractional Technical Product Manager** - for freelance positioning with small businesses.

Do **not** use "Senior Full-Stack Developer", "Lead Software Engineer" or "Solution Architect" for this project unless you can supply concrete personal implementation evidence and defend the code.

### 2.4 If you personally implemented parts of it

The audit can be revised, but only with specifics. Provide:

- Which modules/files you personally wrote or paired on.
- Which commits are yours (the current history is limited to 27 commits, so commit authorship alone is weak evidence).
- Which commands you ran and can re-run (tests, migrations, deploys).
- Which incidents you personally diagnosed.

If you did write code, the strongest evidence is a short screen-recorded walkthrough where you explain a transaction, a migration and a failing test you fixed. Without that, keep the founder/product framing.

---

## 3. Complete Technology Stack

Versions are taken from the current `package.json` manifests and `documentation`. Only technologies actually present in the repository or the live deployment are listed.

### 3.1 Programming languages

| Language | Where used | How it was used |
|---|---|---|
| **TypeScript** | Backend, mobile app, admin console, shared contracts | Primary application language. Strict typing across NestJS services, React Native screens, Zod contracts and React admin. `tsc --noEmit` is a release gate in all three projects. |
| **SQL** | MySQL migrations, constraints, triggers | Schema definition, seed data, 39+ CHECK constraints, foreign keys, indexes, append-only ledger trigger, backup/restore scripts. |
| **Bash** | `scripts/deploy.sh`, probes, server runbooks | 8-step production deploy, backup, health verification, credential/DB maintenance. |
| **JavaScript** | `webapp/index.html` | Small inline script for the static landing page (navigation/download interactions); no framework or build step. |
| **Python** | `scripts/prod_audit.py`, `scripts/probe-admin-kyc.py` | Operational/audit probes only; not part of the product runtime. |
| **HTML/CSS** | Admin shell, landing page, email/legal pages | Admin layout and the standalone SWON landing page; custom CSS, no Tailwind or component framework. |

### 3.2 Frontend technologies

| Technology | Version / evidence | How it was used |
|---|---|---|
| **React** | 19.2.x (mobile 19.2.3, admin 19.2.x) | UI library for both the mobile app and admin console. |
| **React Native** | 0.86.3 | Native Android/iOS runtime for the worker and employer app. |
| **Expo** | SDK ~57.0.27 | Managed native tooling, build configuration, native module integration. |
| **Expo Router** | ~57.0.25 | File-based routing with `(auth)`, `worker/`, `employer/` route groups and role-gated stacks. |
| **react-native-web** | ~0.21.0 | Browser preview of the mobile app; used for static export checks. |
| **TanStack Query** | ^5.103.2 | Server-state caching, retries, query invalidation across mobile screens. |
| **Zustand** | ^5.0.15 | Session/auth store; token persistence through Expo SecureStore. |
| **React Hook Form** | ^7.88.0 | Form state and validation on mobile forms. |
| **React Native Reanimated** | 4.5.1 | UI-thread animations: splash, tab bar, press feedback, screen entrances, collapsible headers. |
| **React Native Gesture Handler** | ~2.32.0 | Gesture handling for sheets and interactive surfaces. |
| **React Native SVG** | 15.15.4 | Brand marks, curved tab bar, progress/match rings, QR rendering. |
| **react-native-qrcode-svg** | ^6.3.26 | Worker-side attendance QR display. |
| **react-native-maps** | 1.27.2 | Job map and location picker; Android Google Maps provider. |
| **@expo/vector-icons** | ^15.0.2 | Icon set across the app. |
| **Expo modules** | SecureStore, Location, ImagePicker, SplashScreen, LinearGradient, Image, Video, WebBrowser, SystemUI, Device, Constants, Linking, GlassEffect | Secure token storage, geolocation, KYC photo capture, splash hand-off, media and deep-link support. |
| **Custom i18n layer** | `src/i18n/` | English/Hindi/Tamil string tables with a parity test; not i18next. |

### 3.3 Backend technologies

| Technology | Version / evidence | How it was used |
|---|---|---|
| **Node.js** | LTS per docs; QA run recorded Node v26.7.0 | Runtime for the NestJS API. |
| **NestJS** | ^12.0.x (`@nestjs/common`, `core`, `config`, `platform-express`) | Modular HTTP API: controllers, injectable services, guards, modules, exception filters. |
| **Express** | via `@nestjs/platform-express` | HTTP adapter; raw-body support enabled for webhook signature verification. |
| **RxJS** | ^7.8.1 | NestJS dependency; not a major application pattern. |
| **jose** | ^6.2.12 | HS256 JWT signing and verification. |
| **Zod** | ^4.6.5 | Request/response validation and the shared contracts package. |
| **Multer** | ^2.4.0 | Multipart photo and KYC document uploads. |
| **@nestjs/throttler** | ^6.7.1 | Global rate limiting (150 requests/minute per IP per route; health exempt). |
| **Prisma** | ^7.10.0 with `@prisma/adapter-mariadb` | ORM, schema, migrations, type-safe queries. |
| **Vitest** | ^4.1.2 | Backend unit and e2e test runner. |
| **oxlint** | ^1.58.0 (+ type-aware) | Backend lint gate. |

### 3.4 Frameworks and architectural patterns

| Framework / pattern | Use |
|---|---|
| **NestJS modular monolith** | 22 feature modules (`auth`, `profiles`, `kyc`, `jobs`, `applications`, `attendance`, `payments`, `ledger`, `finance`, `matching`, `ratings`, `complaints`, `notifications`, `admin`, `staff`, `welfare`, `meta`, `health`, `ops`, `reconciliation`, `prisma`, `config`). |
| **Expo Router** | Role-based route groups and deep-linkable screens. |
| **Ports and adapters** | Payment boundary (`payment-gateway.port.ts`) with `mock`, `disabled` and `razorpay` implementations; SMS port with simulated and MSG91 adapters. |
| **Outbox pattern** | Notifications (`notification_outbox` -> delivery rows) and payouts (`payout_job` queue). |
| **State machines as pure functions** | Application, attendance, earning, complaint and payout transitions encoded in `*.domain.ts` files and enforced by CHECK constraints. |
| **Idempotency-key pattern** | `IdempotencyKey` table and `withIdempotency()` helper for mutating commands. |
| **Append-only ledger** | Double-entry `ledger_event` / `ledger_entry` with a database trigger blocking updates. |

### 3.5 CSS frameworks and UI libraries

| Item | Status | Notes |
|---|---|---|
| Tailwind CSS | **Not used** | No Tailwind dependency or config found. |
| shadcn/ui, Material UI, Ant Design, Chakra | **Not used** | Admin UI is hand-built React components. |
| Custom design system (mobile) | **Used** | `src/constants/theme.ts` tokens plus ~26 shared components (`Button`, `Chip`, `Screen`, `TabBar`, `OpportunityCard`, `Toast`, `Dialog`, `Skeleton`, etc.). |
| Custom CSS (admin/landing) | **Used** | `Admin/src/styles.css`, `webapp/index.html` inline CSS; brand tokens in `Admin/src/theme.ts`. |

### 3.6 JavaScript/TypeScript libraries (other)

- `react-native-safe-area-context`, `react-native-screens` - navigation/layout.
- `@react-native-community/netinfo` - offline detection (`OfflineBanner`).
- `@msg91comm/sendotp-react-native` 3.1.0 - MSG91 OTP widget (native module).
- `expo-secure-store` - OS keystore for access/refresh tokens.
- `expo-location`, `expo-image-picker` - geolocation and KYC/profile photos.
- `@expo-google-fonts/*` - Quicksand, Manrope, Bricolage Grotesque, Noto Sans Tamil/Devanagari.
- `@workbridge/contracts` - local workspace package of Zod schemas and error/notification catalogs.

### 3.7 Database and database tools

| Technology | Use |
|---|---|
| **MySQL 8.4** | Production and test relational database (`utf8mb4`, strict SQL mode, UTC). |
| **Prisma 7.10** | Schema, typed client, migration engine. |
| **Prisma Migrate** | 21 versioned migrations; `prisma migrate deploy` is the production path. |
| **MySQL CHECK constraints** | State-machine and money invariants (e.g. balanced ledger event, positive amounts, valid status sets). |
| **MySQL triggers** | `trg_ledger_entry_no_update` blocks UPDATE on ledger entries. |
| **mysqldump / mysql** | Backup and restore, including the executed disaster-recovery drill. |
| **Least-privilege users** | `swon_app` (DML only), `swon_migrator` (DDL), `swon_ro` (SELECT), all localhost-only. |

### 3.8 APIs and third-party integrations

| Integration | Use | Status |
|---|---|---|
| **MSG91 OTP widget** | WhatsApp-first OTP send/verify in the mobile app; backend verifies the widget access token server-side. | Implemented; live configuration used in release builds. |
| **MSG91 server API** | Backend SMS adapter for OTP delivery, gated on a DLT-approved template ID. | Implemented; fails closed with 503 when the template is missing. |
| **Razorpay** | Payment Links for collection, HMAC-SHA256 webhooks, payouts API, refunds, payout lookup. | Adapter implemented and selected in production config; payouts disabled; live money movement not verified. |
| **Google Maps** | Map tiles, pins, location picker via `react-native-maps` and a Google Maps API key. | Used; key restriction to package + release SHA-1 is an open item. |
| **Google Play** | Distribution target. | Signed APK/AAB built; upload/publication not verified. |
| **Expo** | Native build tooling and module ecosystem. | Used; local Gradle release builds documented. |
| **GitHub** | Source hosting. | Remote `github.com/Kathirvel23/swon-full.git`; public-history hygiene issue (section 11). |

### 3.9 Authentication and security technologies

| Technology | Use |
|---|---|
| **Phone OTP** | Primary authentication; MSG91 widget in the app, server-side token verification, simulated OTP in development. |
| **JWT (HS256)** | 15-minute access tokens signed with `JWT_ACCESS_SECRET`; claims carry account id, public id, role and session id. |
| **Rotating refresh tokens** | 32-byte opaque tokens, stored only as HMAC-SHA256 hashes; rotation keeps a family id; replay of a rotated token revokes the family. |
| **Expo SecureStore** | Mobile token storage in the OS keystore (not AsyncStorage). |
| **Role-based access control** | `@Roles('worker' \| 'employer' \| 'admin')` plus ownership checks in services; admin routes are server-side role-gated. |
| **AES-256-GCM** | Encryption of stored government ID numbers (`KYC_ID_SECRET`). |
| **HMAC-SHA256 / timing-safe compare** | Webhook signature verification, OTP hashing, attendance token signing. |
| **Rate limiting** | Global throttler plus per-phone OTP buckets and KYC fixed-window limiter. |
| **TLS / Let's Encrypt** | HTTPS on `api.swon.in`, `admin.swon.in`, `swon.in`. |
| **UFW, fail2ban, journald caps, non-root service** | Host hardening after the 7-stage VPS programme. |
| **HTTP Basic Auth** | Additional gate on the admin host. |

### 3.10 Hosting, deployment and server technologies

| Technology | Use |
|---|---|
| **Hostinger VPS** | Single Ubuntu VPS hosting nginx, Node API and MySQL. Documentation references two server identities/IPs due to a rebuild/migration; do not quote an IP in a portfolio. |
| **nginx** | TLS termination, reverse proxy to Node on `:3000`, static admin/legal/landing hosting, upload size limit, Basic Auth gate. |
| **systemd** | `swon-backend.service` runs the API as the non-root `swon-app` user. |
| **certbot / Let's Encrypt** | TLS certificates. |
| **MySQL local socket/localhost** | Database not exposed publicly. |
| **cron** | Daily backup (`deploy.sh --backup-only`), uploads backup timer; ledger-integrity cron documented but **not verified as installed**. |
| **watchdog timer** | `swon-watchdog.timer` checks the public health endpoint every 2 minutes and restarts/writes an alert line. |
| **journald/logrotate** | Log caps and rotation. |
| **ufw / fail2ban** | Firewall and SSH/auth jail. |

### 3.11 Development tools and software

| Tool | Use |
|---|---|
| **Git** | Version control; 27 commits in the current history. |
| **npm** | Dependency management and scripts. |
| **Prisma CLI** | `validate`, `generate`, `migrate deploy`, `migrate status`. |
| **Expo CLI / Gradle / Android SDK** | Native Android builds (`assembleRelease`, `bundleRelease`). |
| **adb** | Device checks; recorded sessions found no attached device. |
| **tsc** | Type-check gate in backend, mobile and admin. |
| **Vitest / Jest** | Backend and mobile test suites. |
| **oxlint / ESLint** | Lint gates. |
| **Vite** | Admin build/dev server. |
| **curl / openssl / systemctl / journalctl / mysql** | Production verification and incident work. |

### 3.12 Version control and collaboration

| Tool | Use |
|---|---|
| **Git** | Local repository. |
| **GitHub** | `origin` remote configured; documented as a public repository during the audit period. |
| **No CI provider configured** | `.github/workflows` does not exist. README references it, but the directory is absent. The real deploy path is `scripts/deploy.sh`. Do not claim CI/CD. |
| **AI coding agents** | Hermes/OpenCode-style agent workflow, documented in `.hermes.md` and the audit trail. |

---

## 4. Features and Modules Developed

There are 15 product modules in the V1 scope plus platform/admin capabilities. Status is implementation status, not market readiness.

### 4.1 Authentication and Account

**Purpose:** passwordless entry and session control for workers, employers and admins.

**Key functionality:**
- Phone number entry, OTP request and verification.
- MSG91 widget flow: the app obtains a widget access token; the backend calls MSG91 `verifyAccessToken` and only then creates a SWON session.
- Simulated OTP in development (`OTP_SIM`), with the code returned only in that mode.
- First-login role selection (worker or employer) and onboarding.
- Access/refresh token pair, silent refresh, logout, list/revoke sessions.
- Account deletion (`DELETE` confirmation) with personal data erased and legally retained financial/attendance records kept.
- Admin access restricted by an `ADMIN_PHONES` allowlist.

**Technical implementation:**
- `Backend/src/auth/` (`auth.service.ts`, `otp.service.ts`, `token.service.ts`, `msg91.service.ts`, `sms.service.ts`, `prisma-stores.ts`).
- JWT HS256, 15-minute access TTL; refresh tokens are random 32-byte values stored as HMAC hashes, with family-based replay detection.
- `JwtAuthGuard` + `RolesGuard` in `common/guards.ts`.
- Mobile session store in `Mobile App/src/store/session.ts`, backed by SecureStore.

**Dependencies/integrations:** MSG91, Expo SecureStore, MySQL session/OTP tables.

**Status:** **Implemented and tested.** Production login depends on MSG91/DLT configuration; a later commit explicitly allows the MSG91 default template as an opt-in so login works before the custom DLT template is approved.

### 4.2 User and Profile Management

**Purpose:** enough identity, skills and availability data to match workers to jobs and employers to workers.

**Key functionality:**
- Worker profile: name, photo, date of birth, skills, work types, availability slots, service areas, open-to-work flag.
- Employer profile: organisation name, contact and location.
- Profile completeness percentage and onboarding checklist.
- Photo upload with server-side type/size validation.
- Public IDs used in URLs instead of database ids.

**Technical implementation:** `Backend/src/profiles/` (`profiles.service.ts`, `profiles.controller.ts`, `completeness.ts`, `files.controller.ts`); `WorkerProfile`, `EmployerProfile`, `WorkerSkill`, `AvailabilitySlot` models; mobile screens under `(auth)/profile.tsx`, `worker/profile.tsx`, `employer/profile.tsx`.

**Status:** **Implemented.**

### 4.3 KYC and Verification

**Purpose:** establish trust before hiring and satisfy the platform's identity-review requirement.

**Key functionality:**
- ID type selection (Aadhaar collects only the last four digits; other IDs follow the documented rules).
- Consent screen with versioned text; the exact text, version, timestamp and hashed IP are stored.
- Document upload via short-lived ticket; camera/gallery capture on mobile.
- Admin review queue with document viewing, approve/reject and reason.
- Every admin document view writes a `DocumentAccessLog` row.
- Decisions delivered to the in-app notification inbox.
- Rate limiting on KYC create/ticket/upload/submit actions.

**Technical implementation:**
- `Backend/src/kyc/` (`kyc.service.ts`, `kyc.domain.ts`, `admin-kyc.controller.ts`, `rate-limit.ts`).
- Government ID numbers encrypted with AES-256-GCM using a key derived from `KYC_ID_SECRET`; list responses return only a masked value.
- Documents stored under `UPLOAD_DIR` on local disk with sanitized filenames and an allowlist of keys; served only through the admin-only route.
- `KycSubmission`, `KycDocument`, `KycConsent`, `DocumentAccessLog` models.

**Dependencies:** local filesystem, admin console, notification module.

**Status:** **Implemented and tested.** Document files are not encrypted at rest, and off-box backup of uploads is not implemented (a same-host timer exists). This is a real limitation.

### 4.4 Job Management

**Purpose:** let employers create structured, verifiable job listings.

**Key functionality:**
- Draft, edit, publish and cancel.
- Pay type: hourly, daily or total; amount stored in paise.
- Work days with start/end times, grace and cutoff windows.
- Required skills, welfare items, headcount/seats, area and address.
- Publishing requires a verified employer identity.
- Admin moderation: hide with a reason, restore, all audited.
- Public IDs for job URLs.

**Technical implementation:** `Backend/src/jobs/` (`jobs.service.ts`, `jobs.domain.ts`, `jobs.controller.ts`); `Job`, `JobWorkDay`, `JobSkill`, `JobWelfare` models; mobile `employer/post.tsx`, `job/[publicId].tsx`.

**Status:** **Implemented.**

### 4.5 Job Discovery

**Purpose:** help workers find relevant nearby work quickly.

**Key functionality:**
- Live job feed with search, category filters, date and pay sorting.
- Distance calculation from the worker's area; full address hidden until hired.
- Skill, experience and verification badges.
- Map view with job pins and a draggable results sheet.
- Welfare filters (meals, drinking water, rest area, etc.).

**Technical implementation:** `jobs.service.ts` feed queries; `react-native-maps` and `OpportunityMapView`; `Mobile App/src/app/jobs.tsx`, `explore-filters.tsx`, `marketplace.tsx`; `meta` catalog endpoints for areas/categories/skills/welfare.

**Status:** **Implemented.** Performance at large data volumes is unproven; N+1 query patterns are documented as a known medium-priority issue.

### 4.6 Application Queue and Hiring

**Purpose:** manage the supply side of the marketplace without double-booking seats.

**Key functionality:**
- Worker applies, withdraws; duplicate application blocked by a unique `(job, worker)` constraint.
- Employer shortlists, waitlists, rejects or hires; bulk decisions supported.
- Hiring requires a KYC-verified worker.
- Seat-limited hiring with row locking (`SELECT ... FOR UPDATE`) and re-read inside the transaction, so two concurrent hires cannot exceed headcount.
- Date-overlap conflict check prevents a worker being hired for two jobs on the same date.
- Application state machine A0-A10, with explicit legal transitions and error codes.
- Notifications and audit rows on decisions.

**Technical implementation:** `Backend/src/applications/` (`applications.service.ts`, `applications.domain.ts`), `CrewMember`, `Application`, `Job` models; mobile `employer/queue/[publicId].tsx`, `employer/candidates/[publicId].tsx`.

**Status:** **Implemented.** The double-hire race was found and fixed during the build (see section 5).

### 4.7 Crew Management

**Purpose:** manage the workers actually assigned to a job, including release and replacement.

**Key functionality:**
- Crew roster with seat counts and filled/remaining state.
- Release a hired worker with a mandatory reason.
- Job status normalises between OPEN, HIRING and FILLED as seats change.
- Event-staff assignment module for larger events, including a worker-side "attendance manager" capability and incentive calculation.

**Technical implementation:** `Backend/src/staff/` (`staff.service.ts`, `staff.domain.ts`), `CrewMember`, `JobStaffAssignment` models; mobile `employer/workers.tsx`, `event-attendance/[publicId].tsx`.

**Status:** **Implemented.**

### 4.8 Attendance and Work Tracking

**Purpose:** create a defensible record of who worked, when, and for how long.

**Key functionality:**
- Server-minted rotating QR tokens, valid for about 60 seconds and rotated every 30 seconds.
- Worker check-in/check-out inside configured windows (early grace, late cutoff).
- Employer roster view with manual marks.
- Day approval; corrections require a reason and are audited.
- Reversal path for an erroneous check-in.
- Automatic checkout and no-show sweeps.
- Event attendance marking by an authorised worker-manager.

**Technical implementation:** `Backend/src/attendance/` (`attendance.service.ts`, `attendance.domain.ts`); HMAC-signed token payload with nonce, job, worker and time claims; `AttendanceRecord` state machine (`NOT_STARTED`, `CHECKED_IN`, `CHECKED_OUT`, `APPROVED`, `NO_SHOW`); mobile `attendance.tsx`, `event-attendance/[publicId].tsx`, `components/QR.tsx`.

**Status:** **Implemented and unit-tested.** Known issues: sweep jobs run in-process (not multi-instance safe); the nonce single-use enforcement was flagged as suspected in `remaining-issues.md`; no device verification of the QR flow was recorded.

### 4.9 Payment and Earnings

**Purpose:** calculate what each worker is owed and record how it was settled.

**Key functionality:**
- Earning created per hired worker; becomes eligible only when the job is completed and all attendance is resolved.
- Commission calculated in basis points with integer half-up rounding; rate snapshotted per earning so later policy changes do not re-price old work.
- Employer batch approval, ownership-checked and idempotent.
- Manual settlement: employer records a UTR/bank reference; the platform checks the total matches locked amounts and records the commission split. No money moves through SWON.
- Complaint-linked holds; admin release with a reason.
- Worker earnings and payout views.
- Online collection path via Razorpay Payment Links and verified webhooks.
- Payout queue, refunds, retries and reconciliation (see 4.10).

**Technical implementation:** `Backend/src/payments/` (`phase1-payments.service.ts`, `payments.service.ts`, `commission.ts`, `payout-policy.ts`, `payout-queue.service.ts`, adapters); `Earning`, `PaymentTransaction`, `PaymentEarning`, `Payout`, `PayoutAttempt`, `PaymentRefund`, `PaymentWebhookEvent` models.

**Status:**
- Manual settlement and earnings: **Implemented**.
- Online collection: **Configured in production** (`paymentProvider: razorpay`, `paymentsLive: true`); a successful real collection is **not verified** by this audit.
- Payouts: **Disabled** (`payoutsLive: false`); worker beneficiary/`fund_account_id` is still missing.
- Invoices, GST/TDS filing, partial refunds, chargebacks: **Not implemented**.

### 4.10 Financial Controls, Ledger and Reconciliation

**Purpose:** make platform money auditable and prevent double payment or silent loss.

**Key functionality:**
- Double-entry ledger: every business event posts balanced debits and credits.
- Append-only enforcement: a database trigger rejects `UPDATE` on ledger entries; a CHECK constraint rejects unbalanced events.
- Integrity sweep: checks event balance, entry sums, missing payout events and duplicates; single-flight with a run lock; records source and duration.
- Ops alerts with dedupe, cooldown and recovery.
- Typed financial adjustments: request -> approve/reject -> post -> reverse; two-person approval above a threshold; closed periods block adjustments.
- Monthly close: opening/movement/closing balances per account, trial balance, exceptions, CSV export, DRAFT/REVIEWED/CLOSED.
- Provider settlement import and reconciliation items (matched, unmatched, amount mismatch, fee mismatch, duplicate reference, needs review).
- Payout queue with stable idempotency keys, persisted attempt keys, bounded exponential backoff, per-payout and daily caps, kill switch, admin pause, DEAD state and ambiguous-outcome reconciliation.
- Refund intent recorded before the provider call; attempt log; repeat requests idempotent.

**Technical implementation:**
- `Backend/src/ledger/` (`ledger.service.ts`, `ledger-posting.ts`, `ledger-integrity.service.ts`, `adjustment.service.ts`, `ledger-backfill.service.ts`).
- `Backend/src/finance/` (`financial-period.service.ts`, `ops-alert.service.ts`, `ops-run-lock.service.ts`).
- `Backend/src/reconciliation/` (`settlement.service.ts`, `settlement-import.ts`).
- `Backend/src/payments/payout-queue.service.ts`, `payout-policy.ts`.
- Models: `LedgerEvent`, `LedgerEntry`, `LedgerIntegrityRun`, `OpsRunLock`, `OpsAlert`, `FinancialAdjustment`, `FinancialPeriod`, `ProviderSettlement`, `ProviderSettlementItem`, `PayoutDayTotal`, `PayoutJob`.
- Admin UI: `Admin/src/FinanceOps.tsx`, `FinancePhase2.tsx`, `PaymentsPhase1.tsx`, `CommissionCard.tsx`.

**Status:** **Implemented and heavily tested** (unit, e2e, SQL-level trigger and CHECK proofs, backup/restore drill). **Not cleared for live money**: provider sandbox, real second admin, cron install, alert delivery, accountant sign-off and policy decisions remain open (section 8).

### 4.11 Workforce Matching and Quick Match

**Purpose:** rank candidates and fill urgent shifts quickly.

**Key functionality:**
- Server-side weighted score with seven signals: proximity 25, skill 25, reliability 15, rating 15, recency 10, availability 5, date overlap 5 (sums to 100).
- Scores computed in integer milli-units; weights carry a version stored on every match log.
- Visible reason codes (`NEARBY`, `STRONG_SKILLS`, `TOP_RATED`, etc.).
- Quick Match: timed offers to nearby open workers; accept/decline before expiry; accepting creates the application.

**Technical implementation:** `Backend/src/matching/` (`matching.domain.ts`, `matching.service.ts`); `MatchLog`, `QuickMatchOffer` models; mobile `employer/quickmatch/[publicId].tsx`, `offers.tsx`.

**Status:** **Implemented.** Deterministic rules-based scoring, **not machine learning**. Do not describe it as AI/ML.

### 4.12 Ratings and Reputation

**Purpose:** build trust and give both sides accountability.

**Key functionality:**
- Double-blind star ratings, tags and comments on completed jobs.
- Comments hidden until both sides rate or 48 hours pass.
- Per-person averages, count and distribution.
- Rating summary on profiles and pending-rating prompts.

**Technical implementation:** `Backend/src/ratings/` (`ratings.service.ts`, `ratings.domain.ts`); `Rating` model; mobile `rate.tsx`.

**Status:** **Implemented.**

### 4.13 Complaints and Support

**Purpose:** handle disputes without losing the money or audit trail.

**Key functionality:**
- File a case with category and linked job/earning.
- Timeline with replies from both sides.
- Payment-linked complaints put the earning on hold.
- Admin decision with notes, sanctions and account reinstatement.
- Reopened-at and event history.

**Technical implementation:** `Backend/src/complaints/` (`complaints.service.ts`, `complaints.domain.ts`); `Complaint`, `ComplaintEvent`, `Sanction` models; admin Complaints tab; mobile `complaints.tsx`.

**Status:** **Implemented.**

### 4.14 Notifications

**Purpose:** deliver state changes to the right person through the right channel.

**Key functionality:**
- Event catalog shared through `packages/contracts`.
- Outbox row per recipient, deduplicated by event + context + recipient.
- Per-user channel preferences (in-app, push, SMS).
- In-app notification inbox, unread count and mark-read.
- Delivery rows with status, attempts and provider reference.
- Push-token registration endpoint and `PushToken` model.

**Technical implementation:** `Backend/src/notifications/` (`dispatcher.service.ts`, `inbox.service.ts`, `channels.ts`); `NotificationOutbox`, `NotificationDelivery`, `NotificationPref`, `SmsLog` models.

**Status:** **Partial.** In-app delivery is real. Push and SMS deliveries are **dev-simulated** (`push-dev-sim`, `sms-dev-sim`); no Expo push sender or production SMS notification channel is wired. OTP SMS is separate and real when configured.

### 4.15 Admin Console

**Purpose:** operate the marketplace and intervene safely.

**Key functionality (9 navigation sections):**
1. Dashboard: queues and daily counters.
2. KYC queue: review, approve/reject, document view with access logging.
3. Users: search, account detail, warn/suspend/ban/reinstate, session revocation.
4. Jobs moderation: hide/restore with reason.
5. Complaints: case work and outcomes.
6. Payments oversight: payout queue, holds/releases, corrections.
7. Ledger and reconciliation: ledger explorer, integrity runs, settlement import, payout exceptions.
8. Config and flags: platform_config, match weights, commission.
9. Audit view: append-only trail with before/after JSON.

**Technical implementation:** React 19 + Vite 7, hand-built components (`App.tsx`, `pages.tsx`, `FinanceOps.tsx`, `FinancePhase2.tsx`, `PaymentsPhase1.tsx`, `ui.tsx`, `Charts.tsx`, `Dialog.tsx`, `Toast.tsx`); token handling in `Admin/src/api.ts`; backend `admin` module (34 KB service).

**Status:** **Implemented.** Access is server-side role-gated. Tokens are stored in `localStorage`, which is a documented XSS trade-off. The finance tabs had a recorded browser-testing gap; the build is green, but a full browser pass is not proven in this audit.

### 4.16 Catalog, Configuration and Metadata

**Purpose:** make the marketplace configurable without code changes.

**Key functionality:** areas with coordinates, job categories, skills, welfare catalog, platform configuration, commission policy, matching weights.

**Technical implementation:** `Backend/src/meta/`, `Backend/src/welfare/`, `PlatformConfig` and reference tables; mobile fetches `/catalog` and `/config`.

**Status:** **Implemented.**

### 4.17 Mobile Design System and UX

**Purpose:** consistent, branded experience across 30+ screens.

**Key functionality:**
- Brand tokens (navy/mint palette, typography, spacing, elevation).
- Shared components: buttons, chips, inputs, cards, sheets, tab bar, skeletons, empty/error states, offline banner, KYC gate, verification badge.
- Motion system with reduced-motion support.
- Three locales with key-parity tests.
- Animated splash and controlled OS splash hand-off.

**Technical implementation:** `Mobile App/src/constants/theme.ts`, `src/components/` (26 components), `src/i18n/`, `src/app/_layout.tsx`; 35 route files under `src/app` including layouts.

**Status:** **Implemented.** Device-level behaviour (splash pacing, keyboard, tab transitions) was repeatedly recorded as unverified because no device/emulator was attached.

### 4.18 Marketing and APK Landing Page

**Purpose:** explain the product and distribute the Android build.

**Key functionality:** single static page with product sections, real screenshots/mockups, download link for `downloads/swon-android.apk`, brand assets, no backend or build step.

**Technical implementation:** `webapp/index.html` with inline CSS and ~20 lines of JavaScript; assets in `webapp/assets/`.

**Status:** **Implemented and deployed.** `https://swon.in` returned 200 on 11 November 2026.

---

## 5. Technical Challenges and Solutions

These are challenges recorded in the repository with a verifiable cause and fix. Each entry states what the issue was, why it happened, how it was addressed, and what it demonstrates. Where the fix was carried out by the agent workflow, that is stated.

### 5.1 Production API returning 502 and restarting 18,258 times

**Issue:** `api.swon.in` returned 502; systemd recorded 18,258 restarts over several days. The failure was noticed only when a person opened the app.

**Why it happened:** production had been assembled by copying source files piecemeal. A half-written `dist/` directory and a stale shared package produced `ERR_MODULE_NOT_FOUND` at boot. There was no build verification step, no watchdog and no pre-deploy backup.

**Approach:** replaced manual copying with `scripts/deploy.sh`: preflight -> backup (code, uploads, database) -> `npm ci` -> `prisma generate` -> build contracts then backend -> verify every module referenced in `src/` exists in `dist/` -> migrate as `swon_migrator` -> restart -> health check on the box and from the public URL. Added a systemd watchdog timer that checks the public health endpoint and restarts the unit once.

**Demonstrates:** root-cause analysis of a deployment failure, build reproducibility, operational automation, health-check design, and the discipline of verifying a build artifact rather than assuming a successful compile means a bootable service.

### 5.2 Public OTP takeover path in production

**Issue:** `POST /auth/otp/request` returned a `devCode` for any phone number on the public API, including admin numbers.

**Why it happened:** the server's `.env` had `NODE_ENV=development` and `OTP_SIM=true`. During release hardening the file was rewritten at 18:00 UTC and the service restarted; the values reverted, and an interactive root session ended around the same time. No deploy script touched those keys.

**Approach:** set `NODE_ENV=production` and `OTP_SIM=false`, then removed the `NODE_ENV` line from `.env` entirely so the systemd unit's `Environment=NODE_ENV=production` is the only source of truth. Verified from the public URL that the response is `503 SERVICE_UNAVAILABLE`, contains no `devCode`, and the process environment is production. The SMS path fails closed with an actionable message when the MSG91 template id is missing.

**Demonstrates:** security incident response, understanding of environment precedence, fail-closed design, and the difference between an application setting and a deployment invariant.

### 5.3 JWT signing secret was the public example placeholder

**Issue:** production used the `JWT_ACCESS_SECRET` value published in `.env.example`; attendance and webhook secrets were `change-me` or empty.

**Why it happened:** configuration was copied from the example file during an early deploy and never rotated.

**Approach:** generated 64-hex random values for JWT, attendance and webhook secrets, backed up `.env`, restarted, and verified that an old token returned 401 while `/health` stayed 200.

**Demonstrates:** secret management, blast-radius reasoning, and verification of a credential rotation without downtime.

### 5.4 Backups that could not be restored

**Issue:** a backup/restore drill failed with MySQL `ERROR 1064`; the append-only ledger trigger's dump could not be replayed, leaving a partially restored database.

**Why it happened:** the trigger was defined as a single-statement body that `mysqldump` reproduced in a form MySQL could not re-create. The backup job had never been restore-tested.

**Approach:** migration `20261029120000_ledger_trigger_roundtrip` recreated the trigger with a `BEGIN ... END` body and the same rule. Re-ran the drill: restore in 4 seconds, 311 events, 652 entries and 35,020,000 paise (INR 350,200) identical, one closed period, settlement items and migration rows identical, trigger still rejecting updates.

**Demonstrates:** the principle that an untested backup is not a backup, migration-level thinking, and the ability to turn a recovery failure into a verified procedure. This is one of the strongest items in the project.

### 5.5 Payout could be sent twice

**Issue:** `processPayout()` wrote `PROCESSING` and then called the provider without a provider-facing idempotency key. If the process died or the provider timed out after moving money, an admin retry could create a second transfer. The mock adapter answered instantly, so tests could not catch it.

**Why it happened:** the payment boundary was designed for a mock in Phase 1, where idempotency and ambiguous outcomes did not exist.

**Approach:**
- A stable key per logical payout, derived from the payout public id.
- The key is persisted before the provider call.
- A retry after a definitive decline uses a fresh attempt key, because a provider replays a cached answer for a key it has already answered.
- `reconcile_required` acts as the "maybe money moved" flag; the queue refuses to resend until reconciliation.
- A `payout_job` outbox replaces inline webhook processing, with conditional claim, bounded backoff, DEAD state and restart recovery.
- Per-payout and daily caps, an environment kill switch and an admin pause that can only subtract.
- Refund intents are committed before the provider call, with an attempt log.

**Demonstrates:** distributed-systems failure modes (timeouts, partial failure, at-least-once delivery), idempotency design, financial safety, and testing beyond the happy path.

### 5.6 Refund recorded after money was returned

**Issue:** `refundCollection()` called the provider first and wrote the refund row afterwards. A crash in between lost the record of money already returned; there was no idempotency key or attempt log.

**Why it happened:** the write order followed the happy path, not the failure path.

**Approach:** persist a PENDING refund intent with a unique key before the call, write attempt rows, and mark ambiguous results for reconciliation. Repeated identical requests return the existing result rather than creating a second refund.

**Demonstrates:** intent-first persistence, crash consistency, and understanding that the database must record an operation before an external side effect, not after.

### 5.7 Schema drift and a runtime-only configuration row

**Issue:** a fresh database built from migrations did not exactly match production. One `platform_config` row (attendance manager incentive percentage) existed only because someone had typed it into the live table.

**Why it happened:** an admin feature wrote configuration at runtime, but no migration seeded the default.

**Approach:** added an idempotent `INSERT ... ON DUPLICATE KEY UPDATE` migration, then rebuilt a fresh database from migrations alone and diffed the schema against production: 0 lines of drift.

**Demonstrates:** infrastructure-as-code thinking, migration discipline, and the ability to detect non-obvious state that a rebuild would lose.

### 5.8 One privileged database user and a root-run service

**Issue:** `swon_app` held `ALL PRIVILEGES` and was used for both runtime queries and migrations. The systemd service ran as root. A SQL injection or application compromise could reach DDL or the host.

**Why it happened:** the first deploy prioritized getting the service running.

**Approach:** split into `swon_app` (DML only), `swon_migrator` (DDL) and `swon_ro` (SELECT), all localhost-only; moved migrations to `swon_migrator`; created a dedicated `swon-app` system user; corrected file ownership and permissions; rotated the exposed database password using MySQL 8.4 dual passwords with zero downtime.

**Demonstrates:** least privilege, blast-radius reduction, safe credential rotation, and production hardening rather than feature work.

### 5.9 Health endpoint was a false green

**Issue:** `/health` returned 200 even when MySQL had restarted and the Prisma connection pool was empty, so every database request failed while the watchdog saw a healthy service.

**Why it happened:** the endpoint checked process liveness only.

**Approach:** probe the database with a 3-second timeout, return 503 when it is unreachable, and include `db`, `dbLatencyMs`, `uptimeSec` and money capabilities. Verified that stopping MySQL produces 503 and that the watchdog acts on it.

**Demonstrates:** observability design, the difference between liveness and readiness, and understanding that a monitor is only as good as its signal.

### 5.10 Double-hire race and concurrent finance approvals

**Issue:** hire/release/withdraw checked application state before the transaction, so two parallel decisions could both pass and create a second seat. Separately, two concurrent adjustment approvals both returned 200.

**Why it happened:** check-then-act outside the transaction; no compare-and-set on approval.

**Approach:** lock the job row with `FOR UPDATE`, re-read the application inside the lock, re-check job state, seat count, KYC gate, overlap and account status, then create the crew member and update the job atomically. Finance approvals moved to a compare-and-set, with a regression test asserting one 200 and one 409.

**Demonstrates:** concurrency control, transaction boundaries, and the ability to reproduce race conditions in tests.

### 5.11 MSG91 verification returned 404 in production

**Issue:** the app verified the OTP with MSG91, then called `POST /api/v1/auth/msg91/verify` and received 404. The OTP was consumed but no SWON session was created.

**Why it happened:** the backend route and verifier existed locally but had never been deployed; the server also lacked `MSG91_AUTHKEY`. This was a deployment/configuration gap, not a client bug.

**Approach:** deployed the verifier, contracts and route; configured the server authkey; verified the full chain. A later hardening step made the backend refuse to trust a client-side widget success flag: it calls MSG91 `verifyAccessToken` server-side before minting a session.

**Demonstrates:** end-to-end debugging across mobile, nginx, backend and a third-party provider, plus the security principle of never trusting a client success signal.

### 5.12 Notification fan-out duplication

**Issue:** an outbox payload listed all recipients, so each admin received every alert N times for N admins.

**Why it happened:** one outbox row was created per event, but the dispatcher looped over a recipient array inside each row.

**Approach:** write one outbox row per recipient with a dedupe key of event + context + recipient, and keep the payload scoped to that recipient. Duplicate inserts are ignored on the unique constraint.

**Demonstrates:** outbox design, fan-out semantics, and catching a bug through delivery-row inspection rather than assuming "sent" means "sent once".

### 5.13 Splash flash and a font error trapping the app

**Issue:** a cold start could flash the window background before the animated splash; a font-loading failure could leave the app on a blank screen.

**Why it happened:** the OS splash was never held (`preventAutoHideAsync` absent), and `if (!fontsLoaded) return null` committed an empty frame.

**Approach:** hold the OS splash, hide it only after the animated splash paints, use a boot cover instead of `null`, and treat a font error as "ready" so the app still boots.

**Demonstrates:** native lifecycle understanding, defensive UI boot logic, and verification of timing-sensitive behaviour through static analysis and bundle checks when no device is available.

---

## 6. Architecture and Database

### 6.1 Application architecture

```
Android app (React Native / Expo Router)
   |  HTTPS, Bearer JWT
   v
nginx (TLS, rate/size limits, static legal + admin + landing)
   |  reverse proxy :3000
   v
NestJS modular monolith (/api/v1)
   |-- guards (JWT, roles, ownership)
   |-- controllers -> services -> pure domain functions
   |-- Prisma 7 client
   v
MySQL 8.4 (localhost only)
   |-- 57 Prisma models / 21 migrations
   |-- CHECK constraints, FKs, append-only ledger trigger
   v
Local disk (profile photos + KYC documents)
```

Separate clients:

- **Admin console:** React 19 + Vite 7 SPA, served behind nginx Basic Auth, talks to the same API with an admin JWT.
- **Landing page:** static HTML/CSS/JS at `swon.in`, no backend.

### 6.2 Backend structure

The backend is a **modular monolith**, not microservices. Each feature module owns its controller, service and domain logic:

| Layer | Responsibility | Example |
|---|---|---|
| Controller | HTTP routing, guards, Zod validation, response envelope | `jobs.controller.ts` |
| Service | Orchestration, Prisma transactions, authorization/ownership | `applications.service.ts` |
| Domain | Pure state-machine and calculation functions, no Prisma/Nest | `attendance.domain.ts`, `commission.ts`, `matching.domain.ts` |
| Persistence | Prisma client and schema | `prisma.service.ts`, `schema.prisma` |
| Cross-cutting | Error filter, request id, idempotency, crypto, IST time, guards | `common/` |
| Operations | Health, ledger integrity, ops alerts, run locks | `health/`, `finance/`, `ops/` |

This separation is deliberate: the domain functions are unit-testable without a database, and the same rules are used by the live path, backfill and tests.

### 6.3 Database technology and design

- **Engine:** MySQL 8.4, `utf8mb4`, strict SQL mode, UTC server timezone.
- **ORM:** Prisma 7.10 with the MariaDB adapter.
- **Scale of schema:** 57 Prisma models and 21 migrations in the current working tree. An earlier infrastructure baseline recorded 43 models / 46 tables, so the schema grew substantially during the finance work.
- **Identifiers:** internal `BIGINT` primary keys plus externally exposed `public_id` strings, so URLs do not leak sequential ids.
- **Money:** stored as integer paise in `BIGINT` columns. No floating point in commission or ledger calculations.
- **Constraints:** dozens of CHECK constraints encode legal status sets and positive amounts; foreign keys and unique indexes enforce relationships and duplicate prevention.
- **Audit:** `AuditLog` records actor, action, entity, before/after JSON and request context; `DocumentAccessLog` records KYC document views.
- **Idempotency:** `IdempotencyKey` stores a composite key (`key:route`), request hash, status and stored response for 24 hours.
- **Soft lifecycle:** status fields and timestamps rather than hard deletes for business records; account deletion erases personal fields while retaining financial/attendance history.

Important entity groups:

| Group | Models |
|---|---|
| Identity | `Account`, `Session`, `OtpChallenge`, `PushToken`, `Sanction`, `AuditLog` |
| Profiles | `WorkerProfile`, `EmployerProfile`, `WorkerSkill`, `AvailabilitySlot` |
| KYC | `KycSubmission`, `KycDocument`, `KycConsent`, `DocumentAccessLog` |
| Catalog | `Area`, `JobCategory`, `Skill`, `WelfareItem`, `PlatformConfig` |
| Jobs | `Job`, `JobWorkDay`, `JobSkill`, `JobWelfare`, `Application`, `CrewMember`, `JobStaffAssignment`, `QuickMatchOffer`, `MatchLog` |
| Work | `AttendanceRecord`, `Earning`, `Rating`, `Complaint`, `ComplaintEvent` |
| Money | `PaymentTransaction`, `PaymentEarning`, `Payout`, `PayoutAttempt`, `PaymentWebhookEvent`, `PaymentRefund`, `PaymentRefundAttempt`, `PayoutJob`, `PayoutDayTotal` |
| Accounting | `LedgerEvent`, `LedgerEntry`, `LedgerIntegrityRun`, `OpsRunLock`, `OpsAlert`, `FinancialAdjustment`, `FinancialPeriod`, `ProviderSettlement`, `ProviderSettlementItem` |
| Messaging | `Notification`, `NotificationOutbox`, `NotificationDelivery`, `NotificationPref`, `SmsLog` |

The state machines are documented in `Database/STATE_MACHINES.md` and mirrored in the pure domain modules. Examples:

- Application: APPLIED -> SHORTLISTED / WAITLISTED / REJECTED -> HIRED -> CANCELLED/RELEASED; worker withdrawal rules.
- Attendance: NOT_STARTED -> CHECKED_IN -> CHECKED_OUT -> APPROVED; NO_SHOW; reason-tracked reversal.
- Earning: PENDING -> ELIGIBLE -> APPROVED -> PROCESSING -> PAID, with ON_HOLD and CANCELLED.
- Payout: PENDING -> PROCESSING -> PAID / FAILED / REVERSED, plus ambiguous reconciliation.
- Complaint and job lifecycles are similarly explicit.

### 6.4 API architecture

- **Style:** REST over HTTPS under `/api/v1`.
- **Surface:** 139 route decorators across 20 controllers (counted from source). `Documentation/openapi.yaml` is a **draft** covering 76 paths; it does not describe every current endpoint.
- **Envelope:** success responses use `{ data: ... }`; errors use a stable code/message shape from `packages/contracts/src/errors.ts` and a global exception filter.
- **Validation:** Zod schemas shared between backend and clients; request ids attached to responses/logs.
- **Auth:** Bearer access token on protected routes; public routes explicitly marked (`@Public()`): OTP request/verify, MSG91 verify, config, health.
- **Authorization:** route-level roles plus service-level ownership checks (an employer can only act on their own job; a worker only on their own application).
- **Idempotency:** optional `Idempotency-Key` on mutating commands; replay returns the stored response, a different payload on the same key returns 409.
- **Rate limiting:** global 150 requests/minute per IP per route; OTP and KYC have tighter limits.
- **Webhooks:** raw body preserved for HMAC verification; provider event id uniqueness prevents replay.

### 6.5 Authentication and authorization approach

1. The mobile app uses the MSG91 widget to send and verify an OTP.
2. The app sends the widget access token to `POST /auth/msg91/verify`.
3. The backend calls MSG91 `verifyAccessToken` with the server authkey. A client-side success flag is never sufficient.
4. The backend finds or creates the account and mints a 15-minute HS256 access JWT plus a rotating opaque refresh token.
5. Refresh tokens are stored as HMAC-SHA256 hashes. Rotation preserves a family id; replay of an already-rotated token revokes the whole family.
6. Mobile tokens live in Expo SecureStore. Admin tokens live in `localStorage` (documented XSS trade-off).
7. `JwtAuthGuard` verifies the token; `RolesGuard` enforces `@Roles(...)`; services enforce ownership.
8. Admin access additionally requires the phone number to be in `ADMIN_PHONES`, and the admin host is behind nginx Basic Auth.

Known nuance: the guard's code comment says account status is re-checked against the database, but the implementation only verifies the JWT claims. A suspended account's access token can therefore remain valid until it expires (up to 15 minutes), although suspension revokes refresh sessions. This is recorded in `remaining-issues.md` as a P2 issue. Do not claim instant revocation on access tokens.

### 6.6 Security considerations

Implemented:

- OTPs and refresh tokens stored hashed, never raw.
- Timing-safe comparison for hex secrets.
- AES-256-GCM encryption for government ID numbers.
- Versioned KYC consent with text snapshot and hashed IP.
- Admin-only KYC document route plus per-view access log (an earlier IDOR was fixed).
- Upload filename sanitization, MIME/size allowlists and a 12 MB nginx limit.
- Webhook HMAC over the raw body with replay dedupe.
- Role and ownership authorization on admin/employer/worker routes.
- Global and per-action rate limits.
- CORS whitelist, TLS, UFW, fail2ban, non-root service, least-privilege database users.
- Secrets rotated after a placeholder was found; production OTP fails closed.

Known gaps (documented, not hidden):

- No Helmet/security headers at the application layer; nginx headers were planned.
- Rate limits are in-process, so they do not survive restart or scale across instances.
- Admin tokens in `localStorage`; admin phone may be embedded in the JS bundle.
- KYC document files are not encrypted at rest and are backed up only on the same host.
- No dependency-audit gate in CI (no CI).
- Public GitHub history contains KYC images and an admin phone file (critical repo-hygiene issue).

### 6.7 Important technical decisions

| Decision | Rationale | Consequence |
|---|---|---|
| Modular monolith, not microservices | One small team/agent workflow, low operational overhead, transactional consistency for hiring and money. | Simple deployment; must be decomposed only if scale demands it. |
| MySQL + Prisma | Mature relational integrity, migrations, strong typing. | Requires careful migration discipline; raw SQL for triggers/CHECKs. |
| Money as integer paise | Avoids floating-point drift. | All calculations and APIs must use integer types. |
| Public ids separate from primary keys | Prevents enumeration and stabilizes external references. | Extra lookup/indirection. |
| Pure domain modules | State machines testable without DB/Nest. | Slight duplication of validation at HTTP and DB layers, intentional defense in depth. |
| Append-only double-entry ledger | Auditability and reconciliation for a money-handling marketplace. | Corrections require reversing entries, never edits. |
| Provider port/adapter with `disabled` default | Prevents accidental money movement before credentials and controls exist. | Production can run with payments explicitly off. |
| Outbox for notifications and payouts | Decouples side effects from request transactions; supports retries. | More tables and a dispatcher/worker to operate. |
| Least-privilege DB split | Limits blast radius of injection or app compromise. | Separate migration credentials in deploy. |
| Single VPS | Cost and operational simplicity at pilot scale. | No high availability; backups and DR must compensate. |

---

## 7. Integrations and External Services

| Service / SDK | Purpose | Integration detail | Status |
|---|---|---|---|
| **MSG91 SecureOTP widget** (`@msg91comm/sendotp-react-native` 3.1.0) | Send and verify login OTPs from the Android app. | Widget `SecureOTPWidgetT6UF`, 4-digit OTP, WhatsApp-first channel with SMS retry; client returns an access token. | **Implemented and used in release builds.** Requires widget credentials and dashboard configuration. |
| **MSG91 server API** | Backend delivery of OTPs outside the widget flow and server-side token verification. | `Msg91SmsAdapter` behind `SmsPort`; selected when `OTP_SIM=false`; `verifyAccessToken` with server authkey; fails closed if `MSG91_OTP_TEMPLATE_ID` is missing. | **Implemented.** DLT template approval and live SMS delivery were open items. |
| **Razorpay Payment Links** | Collect employer payments online. | `POST /v1/payment_links`, `reference_id` set to the internal order public id, hosted `short_url`. | **Adapter implemented and selected in production** (`paymentProvider:"razorpay"`). A successful live collection is **not verified**. |
| **Razorpay webhooks** | Confirm payment outcomes. | HMAC-SHA256 over the raw body, `x-razorpay-signature`, timing-safe compare, `x-razorpay-event-id` for dedupe. | **Implemented and unit-tested with a fake fetch**; live webhook not verified. |
| **Razorpay payouts** | Pay workers to bank/UPI. | `POST /v1/payouts` to a `fund_account_id`, persisted `X-Payout-Idempotency`, `queued/pending` mapped to PROCESSING, lookup for ambiguous outcomes. | **Code implemented; disabled in production.** No worker beneficiary mapping. |
| **Razorpay refunds** | Return collected money. | `POST /v1/payments/:id/refund`; full refunds only; ambiguous refunds escalate to an admin. | **Implemented; live use not verified.** |
| **Google Maps** | Job map, pins, location picker. | `react-native-maps` with a Google Maps API key embedded at build time. | **Used.** Key restriction to `com.swon.app` + release SHA-1 is an open item. |
| **Google Play** | Android distribution. | Signed APK and AAB built with an upload key; store listing and data-safety drafts prepared. | **Prepared, not verified as uploaded or published.** |
| **Expo** | Native build/runtime ecosystem. | Expo SDK 57, Expo Router, SecureStore, Location, ImagePicker, SplashScreen, etc. | **Used.** |
| **Hostinger VPS** | Hosting. | Ubuntu, nginx, systemd, MySQL, certbot, cron, watchdog. | **Live.** |
| **Let's Encrypt / certbot** | TLS certificates. | HTTPS on API, admin and landing domains. | **Live.** |
| **GitHub** | Source control and remote. | `git@github.com:Kathirvel23/swon-full.git`. | **Used.** Public-history hygiene issue; no CI. |
| **Expo Push / FCM** | Push notifications. | `PushToken` model and registration endpoint exist; dispatcher logs `push-dev-sim`. | **Not integrated.** |
| **Crash reporting (Sentry or similar)** | Field crash visibility. | None found. | **Not implemented.** |
| **Analytics** | Product metrics. | None found; Play data-safety draft says no analytics SDK. | **Not implemented.** |
| **Object storage (S3 or similar)** | Off-box KYC/profile documents. | Local disk only; same-host backup timer. | **Not implemented.** |

**Important distinction:** the project has a real Razorpay **adapter** and a real **provider boundary**, but there is no evidence in the repository of a successful live payment, payout or refund. The health endpoint's `paymentsLive` flag is computed as `provider !== "disabled"`; it is a configuration capability, not proof of a transaction.

---

## 8. Deployment and Production

### 8.1 Hosting environment

| Item | Detail |
|---|---|
| Provider | Hostinger VPS (single box). |
| OS | Ubuntu (version recorded in security docs varies by rebuild; do not quote a specific version without re-checking). |
| Web server | nginx with TLS termination and reverse proxy to Node on `:3000`. |
| Process manager | systemd unit `swon-backend.service`, running as non-root `swon-app`. Earlier docs mention pm2; the verified runbook uses systemd. |
| Database | MySQL 8.4 on localhost, not exposed publicly. |
| Domains | `swon.in` / `www.swon.in` (landing), `api.swon.in` (API + legal pages), `admin.swon.in` (admin console behind Basic Auth). |
| TLS | Let's Encrypt/certbot. |
| Backups | `/root/backups/`: database dump, uploads tarball, backend code tarball; daily cron; 30-day retention. |
| Monitoring | `swon-watchdog.timer` every 2 minutes (public health check + restart + log line). No paging/APM. |

The documentation references two server identities/IPs (`201.18.212.164` and `201.18.204.161`) because the box was wiped/rebuilt and later migrated. A portfolio should say "single Hostinger VPS" rather than quoting an IP.

### 8.2 Deployment process

`scripts/deploy.sh` is the production path. It is an 8-step, fail-fast script:

1. **Preflight:** disk, Node, required directories, source and `.env` present.
2. **Backup:** code tarball, uploads tarball and database dump before any change.
3. **Install:** `npm ci` in backend and contracts.
4. **Generate:** `prisma generate`.
5. **Build:** contracts first, then NestJS.
6. **Verify:** every module referenced in `src/` exists in `dist/` (catches the half-written build that caused the 502s).
7. **Migrate:** `prisma migrate deploy` as `swon_migrator` (or `MIGRATE_DATABASE_URL` when set).
8. **Restart and prove:** systemd restart, wait for the port, health check on the box and from the public URL.

Flags: `--check-only`, `--backup-only`, `--skip-migrate`, `--no-backup`. A failed step leaves the previous build serving and prints the backup path for rollback.

### 8.3 Disaster recovery

`Documentation/DR-RUNBOOK.md` records a drill executed on 27 October 2026:

- A safety dump was taken first.
- Expected row counts were captured.
- The production database was dropped, recreated and restored from the nightly dump.
- The app was restarted (the connection pool does not recover on its own).
- Row counts matched before and after (recorded example: 38 accounts, 8 jobs, 11 KYC submissions).
- Health returned 200 with `db:"up"`.
- Grants survived the drop; the trigger and data restored.

The runbook also states what is **not** automated: off-site backup copies, binlog point-in-time recovery, and alert delivery to a human. Those remain risks.

### 8.4 Domain and API configuration

- Mobile API base: `https://api.swon.in/api/v1`, injected through `EXPO_PUBLIC_API_URL`; the release build fails closed if the URL is not HTTPS.
- Admin API base: same API, proxied/served separately; admin host is Basic-Auth protected.
- Legal pages: `/legal/privacy-policy.html`, `/legal/account-deletion.html`, `/legal/terms-of-service.html` served by nginx from the API host; `/privacy`, `/delete-account`, `/terms` redirects exist.
- CORS is a whitelist of the known origins, not `*`.

### 8.5 Live verification performed for this audit

On **11 November 2026**:

```
GET https://api.swon.in/api/v1/health
-> 200
{"data":{"status":"ok","service":"workbridge-api",
 "timestamp":"2026-11-11T08:33:37.425Z","db":"up","dbLatencyMs":3,
 "uptimeSec":333305,
 "capabilities":{"paymentsLive":true,"payoutsLive":false,
                  "paymentProvider":"razorpay"}}}

GET https://api.swon.in/legal/privacy-policy.html
-> 200 (9,314 bytes)

GET https://swon.in
-> 200 (23,162 bytes)

GET https://admin.swon.in
-> 401 Unauthorized (Basic Auth gate)
```

Interpretation:

- The API is alive, the database answered in 3 ms, and the process had been up about 3.9 days.
- Online collections are configured with Razorpay; payouts are explicitly off.
- The landing page is deployed.
- The admin console is gated; no functional admin test was performed.

Local quality gates run on 11 November 2026:

| Check | Result |
|---|---|
| Backend unit tests (`vitest run`) | **433 passed, 1 skipped** (35 files passed, 1 skipped) |
| Backend TypeScript (`tsc --noEmit`) | **0 errors** |
| Mobile tests (`jest`) | **91 passed**, 9 suites |
| Mobile TypeScript (`tsc --noEmit`) | **0 errors** |
| Admin build (`tsc --noEmit && vite build`) | **clean**; 41 modules; 299.03 kB JS (90.26 kB gzip), 17.05 kB CSS |
| Backend e2e | **Not re-run**; last recorded result 152/152 on a disposable MySQL (29 Oct 2026) |

Test coverage percentage is **not measured**; do not claim one.

### 8.6 Production status

| Dimension | Status | Evidence |
|---|---|---|
| API availability | **Live** | Health 200 on 11 Nov 2026. |
| Database | **Up** | `db:"up"`, 3 ms probe. |
| Landing page | **Live** | `swon.in` 200. |
| Admin console | **Deployed, gated** | 401 without Basic Auth. |
| Android app | **Signed artifacts built** | APK/AAB reports in `Documentation/`; not device-verified here. |
| Play Store | **Not verified published** | No listing or upload evidence. |
| Online collection | **Configured** | Razorpay selected; successful transaction unverified. |
| Payouts | **Off** | `payoutsLive:false`; no beneficiary mapping. |
| Marketplace activity | **Pilot / thin** | Last recorded snapshots: 4 accounts/5 jobs/0 applications (30 Oct); 38 accounts/8 jobs (27 Oct). |
| Monitoring | **Basic** | Watchdog + health + log lines; no paging, APM or crash reporting. |
| Backups | **Daily, restore-tested once** | Same host; no off-site copy or PITR. |
| CI/CD | **No CI** | `.github` absent; deploy script only. |
| Disaster recovery | **Rehearsed once** | DR drill 27 Oct 2026. |

**Verdict:** production-hosted **pilot / pre-launch**, not general availability. This wording is defensible. "Live SaaS with paying users" is not.

### 8.7 Pending production requirements

1. **Google Play:** upload the AAB, complete data-safety/content-rating/financial-features forms, add screenshots, run a closed test, then production review.
2. **Device verification:** install the release build on a physical Android phone; test splash, OTP, KYC photo upload, apply/hire, QR check-in/out, earnings, and session restore.
3. **Maps key restriction:** restrict the Google Maps key to `com.swon.app` and the release SHA-1; remove the key from documentation/mockups.
4. **MSG91/DLT:** approved OTP template ID for backend SMS; confirm admin console login path.
5. **Razorpay go-live:** confirm whether keys are test or live; complete sandbox verification of collection, webhook replay, payout, refund and ambiguous outcomes; obtain Route/RazorpayX approval; map worker beneficiaries.
6. **Financial gates:** install the ledger-integrity cron, configure an alert channel, add a second authorised admin, run 14 consecutive clean sweeps, obtain accountant sign-off on a closed month, approve the nine policy decisions, and only then enable payouts at low caps.
7. **Repo hygiene:** purge KYC images and admin phone data from public git history; make the repository private until done.
8. **Off-site backups:** copy database and uploads to a second location; document PITR.
9. **Operational monitoring:** add uptime paging, crash reporting and (optionally) APM.
10. **Seed data:** populate realistic jobs and accounts before showing the app to reviewers or clients.

---

## 9. Professional Portfolio Description

### 9.1 Professional project title

**SWON - Two-Sided Temporary Workforce Marketplace and Operations Platform**

Alternative, more product-led: **SWON - Mobile Marketplace for Daily Work, Hiring and Wage Operations**

Avoid "ERP", "CRM", "AI-powered" and "enterprise-grade".

### 9.2 Concise 50-word description

> SWON is a mobile-first marketplace and workforce-management platform for temporary and daily-wage work in Tamil Nadu. Workers find nearby jobs, apply, check in by rotating QR, track earnings and build a verified reputation. Employers post jobs, hire crews, approve attendance and settle wages; administrators manage KYC, disputes, payments and reconciliation.

(50 words.)

### 9.3 Detailed case study (about 150 words)

> SWON is a two-sided marketplace for temporary work in Coimbatore and Tiruppur, India, delivered as a React Native/Expo Android app, a NestJS REST API and a React admin console on MySQL. Workers discover jobs, apply, verify identity, check in through rotating signed QR codes, see calculated earnings and build a rating history. Employers post structured jobs, shortlist and hire against seat limits, manage crews, approve attendance and settle wages. The backend contains 57 Prisma models across 21 migrations, role-based JWT authentication with rotating refresh sessions, an MSG91 OTP flow, AES-256-GCM protection for identity numbers, and a double-entry ledger with append-only triggers, integrity sweeps, idempotent payout queues and settlement reconciliation. Production runs on a hardened single VPS with nginx, systemd, least-privilege MySQL users, daily backups, a verified restore drill and a one-command deploy script. The product is feature-complete and hosted as a pre-launch pilot; Play publication and live payouts remain gated.

### 9.4 Role and responsibilities (recommended, evidence-based)

**Founder and Product Lead - product ownership, domain design and release governance for an AI-assisted engineering workflow.**

- Defined the product: two-sided marketplace for daily/event work, 15 V1 modules, worker and employer journeys, admin operations.
- Owned domain and policy decisions: KYC consent, commission model, payout safety, complaint holds, matching weights, cancellation rules.
- Directed delivery through coding agents; reviewed outputs and approved gates rather than writing application code.
- Ran acceptance and release reviews; commissioned security, financial and deployment audits.
- Owned production risk: credential rotation, least-privilege database access, backup/DR, store and provider accounts.
- Made go/no-go decisions for payments, payouts and release.

If this framing feels too modest, the correct expansion is **"technical product owner who can specify, review and verify complex systems"**, not "engineer who coded them".

### 9.5 Technology stack (for the portfolio sidebar)

**Mobile:** React Native 0.86, Expo SDK 57, Expo Router, TypeScript, TanStack Query, Zustand, Reanimated, Expo SecureStore, react-native-maps, MSG91 OTP SDK.

**Backend:** Node.js, NestJS 12, TypeScript, Prisma 7, Zod, JWT (jose), MySQL 8.4, Vitest.

**Admin:** React 19, Vite 7, TypeScript, custom design system.

**Infrastructure:** Hostinger VPS, Ubuntu, nginx, systemd, Let's Encrypt, MySQL, UFW, fail2ban, cron, Bash deploy script.

**Integrations:** MSG91, Razorpay, Google Maps, Google Play, GitHub.

Do not add AWS, Docker, Kubernetes, Redis, GraphQL, PostgreSQL, Tailwind, OpenAI or "microservices" - none are used.

### 9.6 Five key technical highlights

1. **A 57-model MySQL domain with enforced state machines.** Twenty-one migrations, CHECK constraints, foreign keys and public-id separation encode hiring, attendance, earnings, complaints and job lifecycles rather than leaving them to application convention.
2. **A double-entry financial ledger with database-enforced integrity.** Append-only trigger, balanced-event CHECK, single-flight integrity sweeps, two-person adjustments, monthly close and CSV export, plus a restore drill that proved balances survive recovery.
3. **Payout safety designed for real failure modes.** Stable idempotency keys persisted before provider calls, an outbox queue with conditional claims and backoff, per-payout/daily caps, a kill switch, and a `reconcile_required` state for ambiguous transfers.
4. **Layered authentication and KYC.** MSG91 OTP with server-side token verification, short-lived JWT access tokens, rotating refresh tokens with family replay revocation, role/ownership authorization, AES-256-GCM ID encryption, versioned consent and document-access logging.
5. **Operational discipline unusual for a solo product.** An 8-step verified deploy, non-root service, least-privilege database users, watchdog + DB-aware health check, a seven-stage VPS hardening programme and an executed disaster-recovery drill.

### 9.7 Three resume-ready achievement bullets

These are written for a founder/product-lead role and are supported by the record:

- **Directed a 15-module, two-sided workforce marketplace from concept to a live production API and signed Android release**, owning scope, domain rules and release gates across React Native/Expo, NestJS and MySQL.
- **Specified and validated financial controls for a money-handling marketplace** - double-entry ledger, idempotent payout queue, two-person adjustments and settlement reconciliation - and kept payouts disabled until the go-live gates were met.
- **Drove remediation of critical production risks**, including a public OTP takeover path, a placeholder JWT signing secret and a non-restorable backup process, each fixed and verified in production.

Optional fourth bullet:

- **Ran structured security, financial and release audits** that produced reproducible evidence (tests, migrations, SQL proofs, live HTTP checks) and converted findings into tracked fixes rather than undocumented changes.

### 9.8 Do not use these bullets

Only use the following if you personally implemented and can defend the work:

- "Built a NestJS backend with 139 endpoints."
- "Designed a 57-table MySQL schema."
- "Implemented JWT rotation and KYC encryption."
- "Integrated Razorpay payments and payouts."
- "Managed nginx/systemd production servers."

These describe the **project**, not the evidenced **personal role**. If you want developer bullets, create a separate hands-on project where you write the code and can walk through it.

---

## 10. Skills Demonstrated

### 10.1 Programming skills

**Demonstrated by the project (not automatically by you):**

- TypeScript across backend, mobile, admin and shared contracts.
- SQL: schema design, migrations, CHECK constraints, triggers, backup/restore.
- Bash: deployment automation and server operations.
- Python: audit/probe scripts.
- HTML/CSS/JavaScript: static landing page and admin styling.

**Personally demonstrated (per evidence):** specification writing, acceptance criteria, reading verification output, and reviewing technical reports. Do not list a programming language as a personal skill unless you can write and explain code in it.

### 10.2 Full-stack development

**Project-level:** mobile client + REST API + relational database + admin SPA + shared contracts + static site.

**Personal-level:** product and system thinking across the stack; ability to define how a change should behave end to end; ability to evaluate whether a claimed fix is actually verified.

If applying for full-stack roles, this project is a strong **case study**, not proof of your coding ability.

### 10.3 Database engineering

Project demonstrates:

- Relational modelling for a multi-sided marketplace (identity, jobs, applications, attendance, money, disputes).
- Integer money representation and commission rounding.
- State-machine constraints at the database layer.
- Append-only ledger design and reconciliation.
- Versioned migrations and zero-drift rebuilds.
- Least-privilege database roles and backup/restore verification.

Personal-level: understanding why these controls matter and approving them. Do not claim to have authored the schema.

### 10.4 API integration

Project demonstrates:

- OTP provider integration with server-side verification.
- Payment provider port/adapter with webhooks, idempotency and reconciliation.
- Maps and native SDK integration.
- Outbox/retry patterns for unreliable external services.
- Failure semantics: ambiguous outcomes are not treated as failures.

Personal-level: vendor selection, account setup, go-live gating and risk acceptance.

### 10.5 System architecture

Project demonstrates:

- Modular monolith with clear module boundaries.
- Pure domain layer separated from transport and persistence.
- Transactional consistency for hiring and money.
- Provider boundaries and fail-closed defaults.
- Operational architecture: single VPS, least privilege, backups, health checks, DR.
- Explicit trade-offs rather than technology collection.

Personal-level: architecture direction and approval, not implementation.

### 10.6 DevOps and deployment

Project demonstrates:

- systemd + nginx + MySQL on a hardened VPS.
- Verified multi-step deploy with backup and rollback path.
- Health/readiness probing and watchdog automation.
- Credential rotation, least privilege, fail2ban, log caps.
- Disaster-recovery rehearsal and runbook writing.
- Backup retention and restore validation.

Personal-level: owning production risk and approving changes. Server commands were executed by agents/operators, per the documentation.

### 10.7 Problem-solving

The strongest evidence in this project is diagnostic discipline. The investigations and fixes were executed by the engineering workflow; the owner's role was to require evidence, review the findings and approve the remediation. The pattern is still professionally valuable:

- Tracing a 502 to a half-written build and replacing manual deployment with a verified script.
- Finding a public OTP takeover path and making the fix durable at the environment level.
- Discovering that backups could not be restored and fixing the trigger definition.
- Identifying a double-payout window that the mock provider could never expose.
- Reproducing and fixing double-hire and concurrent-approval races.
- Distinguishing a deployment gap from a client bug in the MSG91 404.
- Refusing to call a static health check "healthy" when the database was down.

These are valuable **product/technical leadership** skills: framing risk, demanding evidence and refusing false confidence.

### 10.8 Additional professional skills

- Requirements and scope management for a multi-role product.
- Release governance and gate-based delivery.
- Working effectively with AI coding agents: precise specifications, verification requirements, and review of generated work.
- Technical writing review: commissioning, reading and approving audit reports, runbooks, release packs and policy documents.
- Vendor and account management (MSG91, Razorpay, Google Play, hosting).
- Risk communication to non-technical and technical audiences.
- Quality assurance: acceptance testing, regression gates and production verification.

---

## 11. Evidence and Missing Information

### 11.1 Claims that still need verification

| Claim | Current evidence | What would verify it |
|---|---|---|
| "Published on Google Play" | Release pack and signed artifacts only. | A public Play listing URL, or Play Console release status. |
| "Real users / traction" | Two inconsistent production snapshots (4 accounts/5 jobs/0 applications; 38 accounts/8 jobs). | Live, dated metrics from the database or admin dashboard, with definition of an active user. |
| "Live online payments" | Health reports Razorpay + `paymentsLive:true`; docs say gates open. | A successful test/live collection with a provider reference and webhook row; confirmation whether keys are test or live. |
| "Worker payouts work" | Health says `payoutsLive:false`; no beneficiary mapping. | `PAYOUTS_ENABLED=true`, beneficiary rows, a successful payout and reconciliation. |
| "Device-tested app" | No device/emulator attached in recorded sessions. | A dated phone test matrix or screen recording on a release build. |
| "152 end-to-end tests pass today" | Last recorded 152/152 on 29 Oct; not re-run in this audit. | Re-run `npm run test:e2e` against a disposable MySQL and quote the output. |
| "Zero schema drift" | Verified on 27 Oct against the then-current schema. | Re-run the fresh-database diff after the latest 21 migrations. |
| "Production monitoring" | Watchdog + log lines; no paging. | An uptime monitor with alert delivery, or an incident that paged a human. |
| "CI/CD" | No `.github` directory; deploy script only. | A CI workflow that runs lint/test/build on push. |
| "Tamil app support" | Three locale files and parity tests; earlier docs said runtime wiring was owner-gated. | A device screenshot in Tamil after switching language, plus confirmation the switcher is exposed. |

### 11.2 Missing project metrics

Collect and keep dated snapshots of:

- Registered accounts (workers vs employers vs admins), verified vs unverified.
- Jobs posted, published, filled, cancelled; applications per job; hire rate.
- Attendance records, no-show rate, disputes per 100 shifts.
- Gross wages recorded, commission earned, payouts attempted/paid/failed.
- Active users (daily/weekly/monthly) and repeat-hire rate.
- API latency (p50/p95), error rate, uptime over 30 days.
- App installs, crash-free sessions, store rating (after launch).
- Test counts, coverage percentage (currently unmeasured), migration count.
- Support/complaint volume and resolution time.

Do not invent numbers. A portfolio with three real metrics is stronger than ten vague ones.

### 11.3 Screenshots and demonstrations worth collecting

For a portfolio and Play listing:

1. Worker home with nearby jobs and profile completeness.
2. Job detail with pay, dates, welfare items and distance.
3. Application status / My Work with an active shift.
4. QR check-in screen.
5. Earnings and payout status.
6. KYC verification screen (redact personal data).
7. Employer job post / candidate queue with hire action.
8. Employer attendance roster and approval.
9. Admin KYC queue (redact documents).
10. Admin finance dashboard: ledger, integrity run, reconciliation.
11. Terminal capture of the test suite and deploy verification.
12. A 60-90 second screen recording of the core journey: post job -> apply -> hire -> check in -> approve -> earning.

Redact phone numbers, names, ID numbers, bank references and document images.

### 11.4 Links to add

- **Live landing page:** `https://swon.in` (verified 200).
- **Public API health:** `https://api.swon.in/api/v1/health` (safe to show; no secrets).
- **APK download:** `webapp/downloads/swon-android.apk` or the live download URL.
- **GitHub:** only after the history is cleaned and the repository is made private/public deliberately. Do not link the current public history.
- **Play Store:** only after publication.
- **Demo video:** recommended; replaces a live login for reviewers.

### 11.5 Repository and presentation hygiene (important)

| Issue | Evidence | Action |
|---|---|---|
| Large uncommitted working tree | At audit time: 210 modified and 193 untracked entries, including backend and mobile source. | Commit coherent changes, or the public repo will not match the product you describe. |
| Public history contains KYC images and an admin phone file | Documented repeatedly in `remaining-issues.md` and `DATABASE-VPS-ARCHITECTURE.md`. | Make the repository private immediately; rewrite history with `git filter-repo`; force-push; purge forks/mirrors. Do not share the repo link until done. |
| Stale README | Says "0% of V1 modules complete". | Update it to the current status, or a reviewer will think the project is a scaffold. |
| No CI | `.github` absent. | Add a minimal workflow or remove CI claims. |
| Documentation volume | 70+ reports, some superseded and contradictory. | Create one `STATUS.md` with the current truth and link the archive. |
| Brand/identity mixing | Folder `WorkBridge`, product `SWON`, package `workbridge-*`. | Explain the naming once in the README/portfolio. |
| Test artifacts and `dist/` committed | `Backend/dist`, `Admin/dist` appear in git status/history. | Decide a policy; generated artifacts usually should not be the source of truth. |

### 11.6 Information you should provide to strengthen the case study

1. **Your exact role** - did you write any code, or only direct/review? Which parts?
2. **Timeline** - start date, major milestones, current date of last work.
3. **Team/agents** - were you solo, with AI agents, with freelancers, or with a co-founder?
4. **Commercial context** - is this your product, a client project, or a speculative build? Can you name the client/industry?
5. **Users and transactions** - any real accounts, jobs, hires, payments? Numbers and dates.
6. **Store status** - was the app ever uploaded to Play/internal testing? Any installs?
7. **Payments status** - Razorpay test or live? Any successful transaction? Is money being held?
8. **Outcome** - what happened after the audit period? Launched, paused, pivoted, sold?
9. **Your strongest personal contribution** - one decision or intervention you are proud of, with the evidence.
10. **Permission** - can you show screenshots and code publicly? Any personal data restrictions?

### 11.7 Claims to avoid

| Do not say | Why |
|---|---|
| "Built a payment gateway" | You integrated Razorpay behind an adapter; you did not build a gateway. |
| "Processed millions in payments" | No evidence of live volume. |
| "AI/ML-powered matching" | It is deterministic weighted scoring. |
| "Microservices architecture" | It is a modular monolith. |
| "CI/CD pipeline" | No CI; there is a deploy script. |
| "99.9% uptime" | No monitoring history supports it. |
| "PCI DSS / GST / TDS compliant" | Explicitly not claimed in the finance docs; policy decisions are open. |
| "Published on the Play Store" | Not verified. |
| "Team leadership" | No human team is evidenced; agent workflow is different. |
| "Test coverage 90%+" | Coverage is not measured. |
| "Enterprise ERP/CRM" | Wrong category. |

---

## 12. Final Portfolio Audit

| # | Item | Assessment |
|---|---|---|
| 1 | **Project name** | SWON (repository: WorkBridge) |
| 2 | **Project category** | Two-sided temporary-work marketplace + workforce-management platform (mobile app + REST API + admin console) |
| 3 | **Your role** | Founder / Product Lead / technical product owner directing an AI-assisted engineering workflow. **Not evidenced as hands-on implementer.** |
| 4 | **Technology stack** | TypeScript, React Native 0.86 / Expo 57, React 19, NestJS 12, Node.js, Prisma 7, MySQL 8.4, Zod, JWT/jose, Vitest, Jest, Vite; nginx, systemd, Let's Encrypt, UFW, fail2ban on a Hostinger VPS; MSG91, Razorpay, Google Maps, Google Play, GitHub. |
| 5 | **Main modules developed** | Authentication, profiles, KYC, jobs, discovery, applications/hiring, crew/staff, attendance, earnings/payments, ledger/finance/reconciliation, matching/quick match, ratings, complaints, notifications, admin console, catalog/config, landing page. |
| 6 | **Key technical achievements** | 57-model schema / 21 migrations; double-entry append-only ledger; payout idempotency and queue; JWT rotation + MSG91 server verification; AES-256-GCM KYC; 8-step verified deploy; least privilege; executed DR drill; 433 backend + 91 mobile tests passing at audit. |
| 7 | **Technical complexity** | **High** for a solo/small-team product: money handling, concurrency, mobile + API + admin + infrastructure, third-party integrations, security and DR. |
| 8 | **Project completion status** | **Feature-complete V1; production-hosted pre-launch pilot.** API and landing live; admin gated; Android artifacts built; Play publication, device verification, live payouts and financial go-live gates open. |
| 9 | **Portfolio presentation value** | **High**, if presented honestly as a founder/product-lead case study with architecture, risk and verification evidence. **Low-to-medium** if presented as personal full-stack coding, because the code authorship is not supported. |
| 10 | **Recommended resume keywords** | Two-sided marketplace; workforce management; product ownership; requirements; release governance; React Native; Expo; NestJS; TypeScript; REST API; MySQL; Prisma; JWT; OTP authentication; KYC; RBAC; double-entry ledger; idempotency; Razorpay integration; reconciliation; VPS deployment; nginx; systemd; disaster recovery; QA and release audits. |

### 12.1 One-paragraph portfolio summary

> SWON is a pre-launch, mobile-first marketplace for temporary work in Tamil Nadu. It combines a React Native/Expo app, a NestJS/MySQL API and a React admin console with KYC, seat-safe hiring, QR attendance, earnings, ratings, complaints, a double-entry ledger and payout safety controls. The product is feature-complete and hosted on a hardened VPS with a verified deploy and disaster-recovery process. My role was founder and product lead: defining the domain, directing an AI-assisted engineering workflow, and owning release, security and financial-risk decisions.

### 12.2 Final recommendation

Lead with **product ownership, domain design and delivery governance**. Use the technical depth as evidence that you can specify and evaluate complex systems, not as a claim that you typed the code. Publish the case study with:

1. One honest role statement.
2. Two or three architecture diagrams (system, hiring/attendance, money/ledger).
3. One core-journey video.
4. Three verified metrics (even small ones).
5. A short "what I decided and why" section covering the OTP incident, the payout idempotency fix and the backup drill.

That package is credible, distinctive and defensible in an interview. It is stronger than a generic "full-stack developer built a job portal" claim, because the evidence behind it is unusually specific.

---

## Appendix A - Evidence index

Key files used for this audit:

| Topic | File(s) |
|---|---|
| Product scope and status | `README.md`, `Documentation/client-progress.md`, `Documentation/EXECUTION_PLAN.md` |
| Architecture | `Documentation/architecture.md`, `Database/ERD.md`, `Database/STATE_MACHINES.md` |
| Audit trail and incidents | `Documentation/audit.md`, `Documentation/RELEASE-FIX-AUDIT-2026-10-23.md`, `Documentation/audit-output/` |
| Release and Play | `Documentation/RELEASE-READINESS-2026-10-30.md`, `Documentation/PLAY-RELEASE-PACK-2026-10-30.md`, `Documentation/PLAY-STORE-LISTING.md` |
| Finance design and verification | `Documentation/FINANCIAL-SYSTEM-AUDIT-2026-10-28.md`, `FINANCIAL-PHASE1-SAFETY-2026-10-28.md`, `FINANCIAL-PHASE3-10-IMPLEMENTATION-REPORT.md`, `FINANCIAL-PHASE12-QA-GATE-REPORT.md`, `FINANCIAL-PRODUCTION-READINESS.md`, `FINANCIAL-PROVIDER-INTEGRATION.md` |
| Infrastructure | `Documentation/DATABASE-VPS-ARCHITECTURE.md`, `DR-RUNBOOK.md`, `FINANCIAL-OPERATIONS-RUNBOOK.md`, `deployment-readiness.md`, `SECURITY-FIX-PLAN-2026-10-30.md` |
| API | `Documentation/openapi.yaml`, `packages/contracts/src/` |
| Mobile UX | `Documentation/UI-PHASE-1-MOTION-REPORT.md`, `EARNINGS-PROFILE-KYC-REDESIGN-2026-11-04.md`, `WORKER-CORE-REDESIGN-2026-11-04.md` |
| OTP | `Documentation/MSG91_OTP_INTEGRATION.md`, `msg91-verify-root-cause-2026-10-17.md` |
| Deployment | `scripts/deploy.sh`, `webapp/README.md` |

Key code paths:

| Concern | Path |
|---|---|
| Auth and tokens | `Backend/src/auth/`, `Backend/src/common/guards.ts` |
| KYC | `Backend/src/kyc/` |
| Jobs and applications | `Backend/src/jobs/`, `Backend/src/applications/` |
| Attendance | `Backend/src/attendance/` |
| Payments and ledger | `Backend/src/payments/`, `Backend/src/ledger/`, `Backend/src/finance/`, `Backend/src/reconciliation/` |
| Notifications | `Backend/src/notifications/` |
| Admin | `Admin/src/` |
| Mobile app | `Mobile App/src/app/`, `src/components/`, `src/api/`, `src/store/` |
| Schema | `Backend/prisma/schema.prisma`, `Backend/prisma/migrations/` |

## Appendix B - Verification commands used

```bash
# Backend quality gates
cd Backend
npm test                 # 433 passed, 1 skipped
npx tsc -p tsconfig.json --noEmit   # 0 errors

# Mobile
cd "Mobile App"
npx jest --silent        # 91 passed, 9 suites
npx tsc --noEmit         # 0 errors

# Admin
cd Admin
npm run build            # tsc + vite clean

# Live checks (11 Nov 2026)
curl -s https://api.swon.in/api/v1/health
curl -s -o NUL -w "%{http_code}" https://swon.in
curl -s -o NUL -w "%{http_code}" https://admin.swon.in
curl -s -o NUL -w "%{http_code}" https://api.swon.in/legal/privacy-policy.html
```

Not run in this audit: backend e2e (requires a disposable MySQL), Android device tests, Play Console checks, Razorpay sandbox, load tests.

---

*End of document.*





