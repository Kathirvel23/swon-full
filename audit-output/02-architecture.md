# Report 2 — Project Architecture

## Repository layout

```
WorkBridge/
├─ Mobile App/     Expo Router RN app (worker + employer, role-gated)
├─ Backend/        NestJS API, Prisma schema, tests
├─ Admin/          Vite + React admin console
├─ Database/       ERD, state machines, seed-data design docs
├─ Documentation/  architecture.md, openapi.yaml, UI docs, audits
├─ packages/contracts/  shared Zod schemas, error catalog, event catalog
├─ scripts/        check-msg91-env.mjs
└─ README.md
```

## Stack

| Layer | Technology | Evidence |
|---|---|---|
| Mobile | React Native 0.86.3, Expo ~57.0.27, expo-router, Zustand, TanStack Query, react-native-maps, expo-location, expo-secure-store, @msg91comm/sendotp-react-native ^3.1.0 | `Mobile App/package.json` |
| Backend | NestJS, TypeScript (ESM), Prisma (`prisma-client` generator → `src/generated/prisma`), jose (JWT), Zod validation, oxlint | `Backend/package.json`, `Backend/prisma/schema.prisma:10-17` |
| Database | MySQL 8 | `Backend/prisma/schema.prisma:15-17` |
| Admin | Vite 7, React 19, TypeScript | `Admin/package.json`, `Admin/src/*.tsx` |
| Contracts | Zod schemas for every domain + error-code catalog + notification event catalog | `packages/contracts/src/*.ts` |
| CI | `.github/workflows` directory absent in working tree | (no workflow files found) |

## Backend module map

`Backend/src/app.module.ts` imports: Prisma, Health, Auth, Profiles, Notifications, Kyc, Jobs, Applications, Attendance, Payments, Ratings, Matching, Complaints, Admin, Staff, Welfare. `ConfigController` and `CatalogController` are root-level.

| Module | Responsibility | Key files |
|---|---|---|
| auth | OTP (simulated), MSG91 widget verify, sessions/tokens | `auth.service.ts`, `otp.service.ts`, `msg91.service.ts`, `token.service.ts`, `sms.service.ts` |
| profiles | onboarding, worker/employer profile, skills, availability, photo, `files/:key` | `profiles.service.ts`, `files.controller.ts`, `completeness.ts` |
| kyc | submission, tickets, upload, submit, admin review/decision | `kyc.service.ts`, `kyc.domain.ts`, `admin-kyc.controller.ts`, `rate-limit.ts` |
| jobs | create/edit/publish/cancel/complete/delete, discovery feed, expiry sweep | `jobs.service.ts`, `jobs.domain.ts` |
| applications | apply/withdraw, employer queue, decisions, bulk, crew roster | `applications.service.ts`, `applications.domain.ts` |
| attendance | QR token issue, check in/out, roster, approve, correct, sweeps | `attendance.service.ts`, `attendance.domain.ts` |
| payments | earnings list/approve, mark-paid, finalize on completion | `payments.service.ts`, `payments.domain.ts` |
| ratings | create (double-blind), summary, pending, list | `ratings.service.ts`, `ratings.domain.ts` |
| matching | candidate scoring, Quick Match waves/offers/respond, availability aggregates | `matching.service.ts`, `matching.domain.ts` |
| complaints | submit, reply, admin decision, sanctions, reinstate, timeout sweep | `complaints.service.ts`, `complaints.domain.ts` |
| notifications | outbox dispatcher, in-app inbox, prefs, push-token registration | `dispatcher.service.ts`, `inbox.service.ts`, `channels.ts` |
| staff | per-event attendance-manager role and on-site marking | `staff.service.ts`, `staff.domain.ts` |
| admin | stats, audit view, accounts, sanctions, job moderation, payments oversight, config | `admin.service.ts` |
| welfare | welfare catalog | `welfare.service.ts` |
| meta | public `/config`, `/catalog` | `meta/config.controller.ts`, `meta/catalog.controller.ts` |
| common | error filter, guards, crypto, idempotency, zod pipe, request-id, network | `common/*.ts` |

## Data model (Prisma, 42 models)

Grouped by domain (all in `Backend/prisma/schema.prisma`):

- **Accounts & profiles:** `Account` (23), `WorkerProfile` (59), `EmployerProfile` (94)
- **KYC:** `KycSubmission` (126), `KycDocument` (152), `KycConsent` (169), `DocumentAccessLog` (181)
- **Auth/session:** `Session` (199), `OtpChallenge` (218), `PushToken` (235)
- **Reference/taxonomy:** `Area` (254), `JobCategory` (275), `Skill` (295), `WelfareItem` (312), `WorkerSkill` (326)
- **Jobs:** `Job` (343), `JobWorkDay` (399), `JobSkill` (414), `JobWelfare` (426)
- **Applications & matching:** `Application` (443), `QuickMatchOffer` (468), `MatchLog` (871)
- **Crew & ops:** `CrewMember` (497), `JobStaffAssignment` (523), `AttendanceRecord` (545), `AvailabilitySlot` (726)
- **Money:** `Earning` (576), `PaymentTransaction` (603), `PaymentEarning` (622)
- **Engagement:** `Rating` (638), `Notification` (659), `NotificationOutbox` (746), `NotificationDelivery` (763), `NotificationPref` (780), `SmsLog` (791)
- **Trust/safety/ops:** `Complaint` (677), `ComplaintEvent` (705), `Sanction` (826), `AuditLog` (805), `PlatformConfig` (846), `IdempotencyKey` (856)

Conventions (`schema.prisma:1-8`): BIGINT surrogate PK + cuid `public_id`; money in **paise (BigInt)**; UTC timestamps; status as `String` + documented CHECK; FKs `ON DELETE RESTRICT`; snake_case mapping.

## Migrations

`Backend/prisma/migrations/` contains 11 migrations from `20260925081309_init` through `20261018170000_worker_work_type`, including a reference-data seed (`20260925081400_seed_reference`: 25 areas across Coimbatore + Tiruppur, 12 job domains + 12 leaf categories, skills, 9 welfare items, 12 `platform_config` rows).

## Configuration & environment

- `Backend/src/config/configuration.ts` — **fail-fast** validation: `JWT_ACCESS_SECRET` ≥32 chars and `KYC_ID_SECRET` ≥32 chars are mandatory at boot; validates `PORT`, `NODE_ENV`. Exposes `otp`, `kyc` (rate limits), `admin.phones`, `msg91`.
- OTP simulation auto-disables in production: `otpSim = nodeEnv !== 'production' && OTP_SIM !== 'false'` (`configuration.ts`).
- MSG91 optional at boot: empty authkey ⇒ `POST /auth/msg91/verify` returns 503 rather than blocking startup.
- Env templates: `Backend/.env.example`, `Mobile App/.env.example` (real `.env` gitignored).
- Mobile runtime config from `EXPO_PUBLIC_*` via `Mobile App/src/config/env.ts`.

## Request lifecycle

`Backend/src/bootstrap.ts`: global prefix `api/v1`, CORS from `CORS_ORIGINS`, `RequestIdInterceptor`, `AllExceptionsFilter`. `main.ts` calls `preferIpv4()` before boot (MSG91 egress allow-listing), then `configureApp`.

Auth is enforced globally: `APP_GUARD` = `JwtAuthGuard` then `RolesGuard` (`Backend/src/auth/auth.module.ts:61-62`); routes opt out with `@Public()` and restrict with `@Roles(...)`.

## Client architecture (mobile)

- **Navigation:** expo-router file routes under `Mobile App/src/app/`; role groups `(auth)/`, `worker/`, `employer/`; custom 5-column `TabBar` (`components/TabBar.tsx`) navigates, layouts remain Stacks; role gating via `lib/useRoleGuard.ts`.
- **State:** Zustand session store backed by `expo-secure-store` on device (in-memory on web) — `store/session.ts`; server state via TanStack Query (retry 1, staleTime 30s) in `app/_layout.tsx`.
- **API client:** `api/client.ts` — typed envelope, `AppError` taxonomy, one silent refresh-on-401 retry.
- **Cross-cutting UI:** `OfflineBanner` (NetInfo), `SplashScreen`, design tokens (`constants/theme.ts`), i18n (`i18n/strings.ts`, `i18n/ta.ts`).
