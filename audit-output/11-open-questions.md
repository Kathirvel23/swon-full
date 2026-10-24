# Report 11 — Open Questions, Conflicting Evidence & Evidence Pack

## A. Questions requiring clarification from the product owner

1. **KYC gate strictness.** Code requires KYC **to apply** (`applications.service.ts:169-175`) and to be hired (`:652-655`), and to publish (`jobs.domain.ts:44`). Some design notes describe "browse **and apply** free; verify to be hired." Which is intended for launch — verify-to-apply, or verify-only-to-be-hired?
2. **SMS/OTP channel of record.** Is production intended to use (a) MSG91 OTP **Widget** only (client sends via widget, server verifies), (b) a backend SMS vendor through `DevSmsAdapter`'s port, or (c) both? This determines what "OTP delivery" means in competitor comparisons.
3. **Payments model.** Confirmed V1 is record-only with no commission. Is a platform commission/fee or a payment gateway planned for V1.x? This is central to pricing comparisons.
4. **Push notifications.** Should the mobile app register push tokens in V1 (no `expo-notifications` dep today), or is push deferred?
5. **Job editing.** `PATCH /jobs/:id` exists but is not exposed in the app. Was editing intentionally deferred, or is the API ahead of the UI (to be wired)?
6. **Complaint timeout sweep.** `sweepTimeouts()` exists but has no scheduler. Should it run on a timer like the job/attendance/match sweeps?
7. **quietHours.** The preference is stored and shown but never enforced. Intended behaviour for notifications during quiet hours?
8. **Seed/config keys.** `RATING_WINDOW_DAYS`, `GRACE_DAYS_CLOSE`, `QUICKMATCH_WAVE_MULTIPLIER` are seeded but not clearly consumed. Are they aspirational or should code read them?
9. **Employer `verificationStatus`.** The column is never written beyond `UNVERIFIED`. Is employer verification a separate concept from KYC, or should it be removed?
10. **Attendance GPS.** `AttendanceRecord.sourceLat/Lng` exist; is location capture intended/required at check-in?
11. **Wedding/multi-day event scope.** `JobStaffAssignment` and welfare suggest event work; is "event crew" a primary segment vs daily labour?
12. **iOS.** Is iOS in scope for the first release, or Android-only initially?

## B. Conflicting evidence (unresolved)

| Item | Conflict | Where |
|---|---|---|
| KYC gate for apply | Code gates apply; design prose says apply is free | `applications.service.ts:169-175` vs `kyc.domain.ts:125` comment ("browse/apply free") |
| Match weights | Code uses 7 signals (25/25/15/15/10/5/5); seed `MATCH_WEIGHTS` uses 5 (30/25/20/15/10) | `matching.domain.ts:12-20` vs migration seed `platform_config` |
| Progress reporting | `Documentation/audit.md` / `client-progress.md` claim "95%, all modules built" | Audit found simulated SMS/push, record-only payments, and the gaps in Report 8 — plausible as "built breadth," but not production-verified |
| `SELFIE` docType | Accepted as a document type | Only human review; no face/liveness processing |
| CI | README references `.github/workflows/ci.yml` | No workflow files present in the working tree |

## C. Most important findings (one-screen)

1. **The product is genuinely deep, not a prototype** — state machines, KYC encryption, race-safe hiring, explainable matching, audit + idempotency are all real and tested (257 unit + 124 e2e green).
2. **The launch blockers are integrations, not features** — OTP SMS, push, KYC storage hardening, production deploy.
3. **Several "working-looking" surfaces are simulated**: SMS and push notification delivery; money movement is record-only.
4. **Real competitive gaps**: no employer worker search/directory, no radius discovery, no chat, no SOS, no commission engine, no gateway, no invoices.
5. **Structural risks at scale**: in-process rate limits and sweeps; KYC media unencrypted at rest; complaint timeout sweep unscheduled.

## D. Exact file/evidence list to share with another AI for the competitor comparison

**Backend (read in this order)**
1. `Backend/prisma/schema.prisma` — authoritative data model (42 models).
2. `Backend/src/app.module.ts`, `Backend/src/bootstrap.ts`, `Backend/src/config/configuration.ts` — architecture + config.
3. All controllers for the API surface: `Backend/src/{auth,profiles,kyc,jobs,applications,attendance,payments,ratings,matching,complaints,notifications,admin,staff,welfare,meta}/**/*controller.ts`.
4. All domain rule files: `Backend/src/{jobs,applications,attendance,payments,matching,kyc,ratings,complaints,staff}/**/*.domain.ts`.
5. Key services: `auth/auth.service.ts`, `auth/token.service.ts`, `kyc/kyc.service.ts`, `kyc/rate-limit.ts`, `matching/matching.service.ts`, `payments/payments.service.ts`, `notifications/dispatcher.service.ts`, `notifications/channels.ts`, `admin/admin.service.ts`, `profiles/profiles.service.ts`.
6. `Backend/src/common/{guards,idempotency,all-exceptions.filter,request-id.interceptor,crypto,zod}.ts`.

**Contracts**
7. `packages/contracts/src/{jobs,auth,kyc,payments,matching,notifications,errors,events,admin}.ts`.

**Mobile**
8. `Mobile App/src/app/**` (route inventory), `Mobile App/src/api/*.ts` (endpoint map).
9. `Mobile App/src/i18n/strings.ts` (product vocabulary/copy), `Mobile App/src/config/env.ts`, `Mobile App/src/store/session.ts`, `Mobile App/src/api/client.ts`.

**Admin**
10. `Admin/src/App.tsx`, `Admin/src/pages.tsx`, `Admin/src/api.ts`.

**Database design docs** (design intent vs code — useful for comparison narrative)
11. `Database/ERD.md`, `Database/STATE_MACHINES.md`, `Database/SEED_DATA.md`.

**Test evidence**
12. `Backend/src/**/__tests__/*.spec.ts`, `Backend/test/*.e2e-spec.ts`, `Mobile App/src/**/__tests__/*`.

**Docs (secondary — do not treat as source of truth)**
13. `Documentation/architecture.md`, `Documentation/openapi.yaml`, `Documentation/audit.md`, `Documentation/client-progress.md`, `Documentation/deployment-readiness.md`, `Documentation/MSG91_OTP_INTEGRATION.md`.

**This audit**
14. Everything in `audit-output/` (this folder).

## E. Method note

This audit inspected source, schema, routes, tests and configuration directly. It did not modify application code (only added `audit-output/`). Where it could not verify runtime behaviour (live OTP, push delivery, production deploy), it says so explicitly rather than inferring success.
