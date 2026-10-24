# Report 5 — API & Integration Inventory

Base: `http://<host>:3000/api/v1` (global prefix, `bootstrap.ts`). Every route is JWT-authenticated unless `@Public()`. Roles shown are enforced by `@Roles(...)`; ownership is checked inside services.

## Auth — `auth.controller.ts`

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/auth/otp/request` | Public | Rate 10/min/IP; cooldown/TTL; simulated SMS | `OtpChallenge`, `SmsLog` |
| POST | `/auth/otp/verify` | Public | Verify code → find/create account → session | `OtpChallenge`, `Account`, `Session`, `AuditLog`, `Notification` |
| POST | `/auth/msg91/verify` | Public | Rate 10/min/IP+`msg91`; MSG91 `verifyAccessToken` with Authkey → identifier → login | `Account`, `Session`, `AuditLog` |
| POST | `/auth/refresh` | Public | Rate 30/min/IP; rotate refresh (theft detection) | `Session` |
| POST | `/auth/logout` | Auth | Revoke session / by refresh / all devices | `Session` |
| GET | `/auth/sessions` | Auth | List active sessions | `Session` |
| DELETE | `/auth/sessions/:publicId` | Auth | Revoke one (ownership) | `Session` |

## Profiles & files

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| GET | `/me` | Auth | Account + worker/employer profile + prefs + KYC badge | `Account`, `WorkerProfile`, `EmployerProfile`, `NotificationPref`, `KycSubmission` |
| POST | `/me/onboarding` | Auth | One-time role + minimal profile → ACTIVE | `Account`, `WorkerProfile`/`EmployerProfile`, `WorkerSkill`, `NotificationPref`, `AuditLog` |
| PATCH | `/me` | Worker | Patch worker profile (area resolve) + completeness | `WorkerProfile` |
| PATCH | `/me/org` | Employer | Patch org profile | `EmployerProfile` |
| PUT | `/me/skills` | Worker | Replace worker skills | `WorkerSkill` |
| PUT | `/me/availability` | Worker | Replace availability slots | `AvailabilitySlot` |
| POST | `/me/photo` | Worker | Store profile photo (validated) | `WorkerProfile.photoStorageKey` |
| GET | `/files/:key` | Auth | Serve profile photos (key allow-listed, path-safe) | — |

## KYC

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| GET | `/kyc` | Auth | Active submission (or null) | `KycSubmission` |
| POST | `/kyc` | Auth | Create/reopen submission: encrypt ID, HMAC dedupe, consent snapshot; attempt cap; rate limit | `KycSubmission`, `KycConsent` |
| POST | `/kyc/documents/upload-ticket` | Auth | Signed 10-min ticket + pre-created doc row | `KycDocument` |
| PUT | `/kyc/upload/:ticket` | Auth | Verify ticket, byte-sniff, store file | `KycDocument` |
| POST | `/kyc/submit` | Auth | DRAFT→SUBMITTED (docs + consent + cap) → admin notify | `KycSubmission`, `Notification`, `AuditLog` |
| GET | `/admin/kyc` | Admin | Queue (status filter, search) | `KycSubmission` |
| GET | `/admin/kyc/:publicId` | Admin | Submission detail | `KycSubmission`, `KycDocument` |
| GET | `/admin/kyc/:publicId/documents/:docType` | Admin | Serve document bytes + VIEW log | `KycDocument`, `DocumentAccessLog` |
| POST | `/admin/kyc/:publicId/decision` | Admin | Verify (attestation) / reject (reason) → notify + audit | `KycSubmission`, `AuditLog`, `Notification` |

## Jobs

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/jobs` | Employer | Create DRAFT + work days/skills/welfare | `Job`, `JobWorkDay`, `JobSkill`, `JobWelfare` |
| PATCH | `/jobs/:publicId` | Employer | Edit patch (ownership) | same |
| GET | `/jobs/mine` | Employer | Own jobs (drafts incl.), paginated | `Job` |
| POST | `/jobs/:publicId/publish` | Employer | DRAFT→OPEN; **requires KYC VERIFIED** | `Job` |
| POST | `/jobs/:publicId/cancel` | Employer | Cancel with crew-handling confirmation → notify | `Job`, `Application`, `Notification` |
| POST | `/jobs/:publicId/complete` | Employer | IN_PROGRESS→COMPLETED when attendance resolved; finalize earnings | `Job`, `Earning` |
| DELETE | `/jobs/:publicId` | Employer | Delete DRAFT | `Job` |
| GET | `/jobs` | Auth | Discovery feed (filters/sort/pagination, badges, distance) | `Job` |
| GET | `/jobs/:publicId` | Auth | Detail; drafts hidden from non-owners; address gated | `Job` |
| POST | `/jobs/expire-sweep` | Admin | J10 sweep (also hourly timer) | `Job`, `Application` |

## Applications & crew

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/applications` | Worker | Apply (KYC gate, row-lock, conflict guard, idempotent, Quick Match claim) | `Application`, `QuickMatchOffer`, `CrewMember`, `AuditLog` |
| GET | `/applications` | Worker | My applications (status filter) | `Application` |
| POST | `/applications/:publicId/withdraw` | Worker | Withdraw (pre-hire/hired pre-start) | `Application`, `CrewMember` |
| GET | `/jobs/:publicId/queue` | Employer | Applicant queue + sort | `Application` |
| POST | `/applications/:publicId/decision` | Employer | shortlist/waitlist/reject/hire/release | `Application`, `CrewMember`, `Notification`, `AuditLog` |
| POST | `/applications/bulk-decision` | Employer | Batch decisions with per-row results | `Application` |
| GET | `/jobs/:publicId/crew` | Employer | Crew roster + seat summary | `CrewMember` |

## Attendance

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/jobs/:publicId/attendance/token` | Employer | Rotating signed QR token for a work day | signed claims |
| GET | `/attendance/today` | Worker | Own shift token + record for today | `CrewMember`, `AttendanceRecord`, `JobWorkDay` |
| POST | `/attendance/check` | Worker/Employer | Verify token, window guards, replay guard, IN/OUT | `AttendanceRecord` |
| GET | `/jobs/:publicId/roster` | Employer | Day roster | `AttendanceRecord`, `JobWorkDay` |
| POST | `/attendance/approve` | Employer | Approve closed-out days | `AttendanceRecord` |
| POST | `/attendance/:recordId/correct` | Employer/Admin | Audited correction / reversal (reason ≥5) | `AttendanceRecord`, `AuditLog` |

## Matching & Quick Match

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| GET | `/matching/jobs/:publicId/candidates` | Employer | Scored ranked candidates + reason codes; logs match | `WorkerProfile`, `WorkerSkill`, `AvailabilitySlot`, `MatchLog` |
| POST | `/quick-match` | Employer | Launch wave of timed offers (idempotent) | `QuickMatchOffer`, `Notification` |
| GET | `/quick-match/availability` | Employer | Aggregate availability + distance bands | `CrewMember`, `Application`, `QuickMatchOffer`, `WorkerProfile` |
| GET | `/quick-match` | Worker | My offers (lazy expiry) | `QuickMatchOffer` |
| POST | `/quick-match/:publicId/respond` | Worker | Accept/decline (expiry guard); accept → application | `QuickMatchOffer`, `Application`, `CrewMember` |

## Payments

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| GET | `/earnings` | Worker | My earnings (status filter, paginated) | `Earning` |
| GET | `/jobs/:publicId/earnings` | Employer | Per-job earnings | `Earning` |
| POST | `/earnings/approve` | Employer | ELIGIBLE→APPROVED (idempotent) | `Earning` |
| POST | `/earnings/mark-paid` | Employer | Record payout, exact reconciliation, idempotent | `PaymentTransaction`, `PaymentEarning`, `Earning` |

## Ratings, complaints, staff, welfare, notifications, meta

| Method | Path | Role | Logic | Tables |
|---|---|---|---|---|
| POST | `/ratings` | Worker/Employer | Rate counterparty on COMPLETED job (double-blind) | `Rating`, aggregates |
| GET | `/me/rating-summary` | Auth | Aggregate + distribution | `Rating` / denorms |
| GET | `/ratings/pending` | Auth | Jobs awaiting your rating | `Rating`, `Job` |
| GET | `/ratings?scope=` | Auth | Received/given | `Rating` |
| POST | `/complaints` | Worker/Employer | File case (party check, 5/24h cap); PAYMENT type holds linked earning | `Complaint`, `ComplaintEvent`, `Earning` |
| GET | `/complaints` | Worker/Employer | My cases (status filter) | `Complaint` |
| POST | `/complaints/:publicId/reply` | Worker/Employer | Party reply (returns to review) | `ComplaintEvent` |
| GET | `/admin/complaints` | Admin | Queue (status/type/severity/sort) | `Complaint` |
| POST | `/admin/complaints/:publicId/decision` | Admin | Status transitions, outcome, hold release, possible sanction | `Complaint`, `ComplaintEvent`, `Earning`, `Sanction` |
| POST | `/admin/accounts/:publicId/reinstate` | Admin | Lift suspension | `Account`, `Sanction`, `AuditLog` |
| GET | `/me/event-staff` | Worker | Jobs where I'm attendance manager | `JobStaffAssignment` |
| GET | `/jobs/:publicId/event-attendance` | Worker(manager) | Manager view for a day | `AttendanceRecord` |
| POST | `/jobs/:publicId/event-attendance/mark` | Worker(manager) | On-site marking | `AttendanceRecord` |
| GET | `/jobs/:publicId/event-attendance/incentive` | Employer | Incentive due | `Earning` |
| GET | `/jobs/:publicId/event-staff` | Employer | Assigned staff | `JobStaffAssignment` |
| POST | `/jobs/:publicId/event-staff` | Employer | Assign manager (+ incentive %) | `JobStaffAssignment` |
| DELETE | `/jobs/:publicId/event-staff/:workerPublicId` | Employer | Revoke | `JobStaffAssignment` |
| POST | `/jobs/:publicId/event-staff/incentive/apply` | Employer | Apply incentive to earnings | `Earning` |
| GET | `/welfare/catalog` | Public | Welfare items | `WelfareItem` |
| GET | `/notifications` | Auth | Inbox page (unread filter) | `Notification` |
| GET | `/notifications/unread-count` | Auth | Unread count | `Notification` |
| POST | `/notifications/read` | Auth | Mark read (ids or all) | `Notification` |
| GET | `/me/notification-prefs` | Auth | Read prefs | `NotificationPref` |
| PUT | `/me/notification-prefs` | Auth | Update prefs | `NotificationPref` |
| POST | `/devices/push-token` | Auth | Register push token (upsert) | `PushToken` |
| GET | `/config` | Public | Bootstrap config (OTP, quick match, attendance, KYC policy, locale) | static |
| GET | `/catalog` | Public | Areas, skills, categories | `Area`, `Skill`, `JobCategory` |
| GET | `/health` | Public | Health | — |

## External integrations summary

| Integration | Purpose | Status | Evidence |
|---|---|---|---|
| MSG91 OTP Widget | Login OTP (send + verify) | Integrated; server token verification implemented; live path proven in prior session, not re-run here | `auth/msg91.service.ts`, `Mobile App/src/lib/msg91.ts` |
| SMS vendor | OTP + SMS notifications | **Simulated** (no vendor) | `auth/sms.service.ts` `DevSmsAdapter`, dispatcher `sms-dev-sim` |
| Push provider | Push notifications | **Simulated** | dispatcher `push-dev-sim`; no mobile push registration |
| Email | — | **Absent** | no code |
| Payment gateway | Money movement | **Absent** (by design V1) | `payments.domain.ts:5` |
| Maps | Map discovery (client-side) | Integrated (react-native-maps); coordinates from seeded `Area` | `Mobile App/package.json`, `constants/areaGeo.ts` |
| Object storage | KYC docs / photos | **Local disk** (`UPLOAD_DIR`) | `kyc.service.ts`, `files.controller.ts` |
| Google Maps API key | Manifest meta-data present | Configured in Android manifest | `android/app/src/main/AndroidManifest.xml:18` |
