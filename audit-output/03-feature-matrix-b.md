# Report 3 (continued) — Master Feature Matrix, Categories B–D

## B. KYC & Identity Verification

| ID | Feature | Role | What it does | Status | Backend / API evidence | DB evidence | Limitations |
|----|---------|------|--------------|--------|------------------------|-------------|-------------|
| B1 | KYC submission lifecycle (DRAFT→SUBMITTED→UNDER_REVIEW→VERIFIED/REJECTED) | Worker/Employer | Creates one active submission with ID + consent; submit gate | I&V | `kyc.domain.ts` `assertCanCreate` (60-72), `assertSubmittable` (75-95); `kyc.service.ts` `create` (110), `submit` (297) | `KycSubmission` (126) | Corrections after VERIFIED go through support only |
| B2 | ID document types | Shared | PAN / VOTER / DRIVING / PASSPORT | I&V | `kyc` create path; schema comment (131) | `KycSubmission.idType` | **Aadhaar deferred** (R2) |
| B3 | ID number encryption at rest + dedupe | Shared | AES-256-GCM encrypt; HMAC-SHA256 for duplicate detection | I&V | `kyc.domain.ts` `encryptIdNumber` (36-44), `idNumberHmac` (27-29) | `KycSubmission.idNumberEnc`, `idNumberHash`, `@@unique([accountId,idNumberHash])` | Duplicate across accounts rejected (`VALIDATION_FAILED`) — tested |
| B4 | Document upload (ticketed PUT) + byte-level validation | Shared | Signed 10-min ticket; server sniffs JPEG/PNG/WEBP bytes, size cap | I&V | `kyc.service.ts` `issueTicket` (211), `saveDocument` (239); `kyc.domain.ts` `docRules` (173), `sniffImageType` (144) | `KycDocument` (152) | Stored on **local disk** (`UPLOAD_DIR`), files not individually encrypted |
| B5 | Consent collection + snapshot | Shared | Records consent version, timestamp, IP hash, exact text | I&V | `kyc.service.ts` create; `config kyc.consentVersion` | `KycConsent` (169) | — |
| B6 | Document access logging | Admin | Every admin document view writes a VIEW row | I&V | `kyc.service.ts` `adminViewDocument` (463-489) | `DocumentAccessLog` (181) | Only VIEW is written (DOWNLOAD/DELETE permitted in enum but unused) |
| B7 | Admin review queue + pick | Admin | Lists SUBMITTED, moves to UNDER_REVIEW | I&V | `kyc.service.ts` `adminQueue` (378), `adminPick` (435); `GET /admin/kyc` | `KycSubmission.status` | — |
| B8 | Admin decision (verify/reject) + reason | Admin | VERIFIED needs view-attestation; REJECTED needs ≥5-char reason; notifies applicant | I&V | `kyc.domain.ts` `assertDecidable` (106-123); `kyc.service.ts` `adminDecide` (490) | `KycSubmission.rejectionReason`, `decidedBy`, `AuditLog` | — |
| B9 | Rejection resubmission + attempt cap | Shared | REJECTED may reopen until cap (default 3) | I&V | `kyc.domain.ts` `assertCanCreate` (65-70); `config kyc.maxAttempts` | `KycSubmission.attempts` | Hard cap → support only |
| B10 | Verification status tracking / badge | Shared | `/me` exposes latest KYC status + `kycBadge`; account summary `kycStatus` | I&V | `profiles.service.ts` `me`; `auth.service.ts` `summary` (238-252) | `KycSubmission.status` | — |
| B11 | KYC gates (apply / hire / publish) | Shared | VERIFIED required to apply, to be hired, to publish | I&V | `applications.service.ts` (169-175 apply, 652-655 hire); `jobs.domain.ts` PUBLISH guard (44) | `KycSubmission.status` | Gate is stricter than some design notes (apply itself gated) |
| B12 | KYC endpoint rate limits | Shared | Per-action fixed windows (create 10, ticket 20, upload 30, submit 10 / min) | I&V | `kyc/rate-limit.ts` `FixedWindowLimiter`; `config kyc.rate` | — | In-process only (per-instance) |
| B13 | DOCUMENT_PICKER/OCR / biometrics / liveness | — | — | **NF** | No OCR, no face match, no liveness, no document authenticity check anywhere | — | "SELFIE" is an accepted docType but is only human-reviewed |
| B14 | Document retention / erasure | — | — | **NF** | No retention policy or deletion job for KYC files | — | Compliance gap (DPDP) |
| B15 | S3/object storage for documents | — | — | **PLAN** | Local filesystem behind `UPLOAD_DIR`; keys `kyc-<uuid>.<ext>` | — | Private-route access enforced; no cloud storage |

## C. Worker Features

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| C1 | Worker onboarding + minimal profile | Worker | Full name, city/area, bio, work type, up to 3 skills | I&V | `profiles.service.ts` `onboard`; `(auth)/profile.tsx` | `WorkerProfile`, `WorkerSkill` | — |
| C2 | Skills management | Worker | Add/remove catalog skills | I&V | `profiles.service.ts` `putSkills` (240); `PUT /me/skills` | `WorkerSkill` (326) | — |
| C3 | Availability slots | Worker | Date + from/to + optional area, status AVAILABLE | I&V | `profiles.service.ts` `putAvailability` (262); `PUT /me/availability` | `AvailabilitySlot` (726) | — |
| C4 | Profile edit + photo + completeness % | Worker | Patch profile, upload photo, computed completeness | I&V | `profiles.service.ts` `patchWorker` (193), `setPhoto`/`savePhoto`, `completeness.ts` | `WorkerProfile.photoStorageKey`, `profileCompletePct` | — |
| C5 | `openToWork` toggle | Worker | Ranking/offer eligibility signal | I&V | `profiles.service.ts` patch; `matching.service.ts` pool filters `openToWork` | `WorkerProfile.openToWork` | — |
| C6 | Job discovery feed | Worker | Paginated OPEN/HIRING jobs, badges, distance | I&V | `jobs.service.ts` `feed` (662-723); `GET /jobs` | `Job` | No radius filter; `contains` (LIKE) search only |
| C7 | Search / filters / sorting | Worker | q, category, city, area, date range, min pay, skills, welfare; sort DATE_ASC/DESC, PAY_DESC | I&V | `jobs.service.ts` `feed` where/orderBy; `jobSearchSchema` contracts | `Job`, `JobSkill`, `JobWelfare` | `RELEVANCE` sort accepted but behaves as date-desc |
| C8 | Job detail (address hidden until hired) | Worker | Full detail; coordinates/address gated by viewer relationship | I&V | `jobs.service.ts` `detail` (725), `toDto`, `viewerContext` | `Job` | — |
| C9 | Apply to job | Worker | Creates application (requires KYC), idempotent, race-safe | I&V | `applications.service.ts` `apply` (154-283); `POST /applications` | `Application` (443) | Requires VERIFIED KYC |
| C10 | Withdraw application | Worker | Pre-hire or hired (pre-start) withdrawal | I&V | `applications.service.ts` `withdraw` (360); `applications.domain.ts` `assertWithdraw` | `Application`, `CrewMember` | No re-apply after withdraw (V1) |
| C11 | My applications tracking | Worker | List own applications with status | I&V | `applications.service.ts` `mine` (284); `GET /applications` | `Application` | — |
| C12 | Quick Match offers (receive/accept/decline) | Worker | Timed offers; accept creates application atomically | I&V | `matching.service.ts` `myOffers` (454), `respond` (680) | `QuickMatchOffer` (468) | — |
| C13 | Today's shift + QR check-in/out | Worker | Server-signed rotating token; one-tap check-in/out with windows | I&V | `attendance.service.ts` `today` (221), `check` (249); `attendance.domain.ts` | `AttendanceRecord` (545) | App **displays** QR; no camera scanner dependency found |
| C14 | Attendance history / work tracking | Worker | `attendance/today`, status + duration | I&V | `attendance.service.ts` `today` | `AttendanceRecord.durationMinutes` | — |
| C15 | Earnings ledger | Worker | Paginated earnings by status | I&V | `payments.service.ts` `myEarnings` (131); `GET /earnings` | `Earning` (576) | Record-only money |
| C16 | Ratings (give + view) | Worker | Rate counterparty on COMPLETED job, double-blind 48h | I&V | `ratings.service.ts` `create` (40), `summary`, `pending`; `ratings.domain.ts` | `Rating` (638) | — |
| C17 | Complaints (submit/reply/track) | Worker/Employer | File case, view timeline, reply | I&V | `complaints.service.ts` `submit` (170), `my` (254), `reply` (265) | `Complaint`, `ComplaintEvent` | 5/24h spam cap |
| C18 | In-app notifications inbox | Worker/Employer | List, unread count, mark read | I&V | `inbox.service.ts`; `GET /notifications` | `Notification` (659) | — |
| C19 | Notification preferences (push/SMS/quiet hours) | Shared | Stored prefs; OTP exempt | PART | `inbox.service.ts` prefs; `PUT /me/notification-prefs` | `NotificationPref` (780) | **quietHours not enforced** by dispatcher |
| C20 | Worker search of employers | Worker | — | **NF** | No employer directory endpoint | — | Only job-centric discovery |
| C21 | Event staff (attendance manager) | Worker | Per-job manager role: mark attendance, incentive | I&V | `staff.service.ts` `myEvents`, `mark`, `assign`, `revoke`, `applyIncentive` | `JobStaffAssignment` (523) | Not a global role (by design) |
