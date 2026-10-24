# Report 3 (continued) — Master Feature Matrix, Category D (Employer)

## D. Employer Features

| ID | Feature | Role | What it does | Status | Backend / API evidence | DB evidence | Limitations |
|----|---------|------|--------------|--------|------------------------|-------------|-------------|
| D1 | Employer onboarding + org profile | Employer | org name/type/contact/city/area/address/PAN/GST | I&V | `profiles.service.ts` `onboard` (118-191); `PATCH /me/org` | `EmployerProfile` (94) | — |
| D2 | Employer identity verification | Employer | Uses same KYC submission flow as workers | I&V | `kyc.service.ts` (any role); `jobs.domain.ts` PUBLISH guard (44) | `KycSubmission`, `EmployerProfile.verificationStatus` | `verificationStatus` column stays default `UNVERIFIED`; gate uses KYC submission, not this field |
| D3 | Employer dashboard | Employer | Today's jobs, seat bars, applications, today's formation | I&V | `employer/index.tsx`; `jobsApi.mine`, `attendanceApi.roster`, `paymentsApi.jobEarnings` | `Job`, `CrewMember` | — |
| D4 | Post job (draft) | Employer | Title, dates, pay type/amount, headcount, skills, welfare, work days | I&V | `jobs.service.ts` `create` (365); `POST /jobs`; `jobs.domain.ts` `deriveWorkDays` (126) | `Job`, `JobWorkDay`, `JobSkill`, `JobWelfare` | Max 366-day window, ≤90 derived days |
| D5 | Edit job | Employer | PATCH patch (days/skills/welfare replaced) | I-NV | `jobs.service.ts` `update` (410); `PATCH /jobs/:publicId` | same | **No mobile UI** — `Mobile App/src/api/jobs.ts` never calls update; API-only |
| D6 | Publish job | Employer | DRAFT→OPEN; requires employer KYC VERIFIED | I&V | `jobs.service.ts` `publish` (520); `jobs.domain.ts` PUBLISH (42-45) | `Job.publishedAt` | KYC required |
| D7 | Cancel job | Employer | OPEN/HIRING/FILLED→CANCELLED with crew-handling confirmation | I&V | `jobs.service.ts` `cancel` (544); `jobs.domain.ts` CANCEL (62-66) | `Job.cancelledAt`, `cancelReason` | Not allowed from IN_PROGRESS |
| D8 | Complete job | Employer | IN_PROGRESS→COMPLETED when attendance resolved; finalizes earnings | I&V | `jobs.service.ts` `complete` (597); `jobs.domain.ts` COMPLETE (54-57) | `Job.status`, `Earning` | — |
| D9 | Delete draft | Employer | DRAFT→DELETED | I&V | `jobs.service.ts` `remove` (645); `jobs.domain.ts` DELETE (68) | `Job` | Drafts only |
| D10 | My jobs list (with status filter) | Employer | Drafts included, paginated | I&V | `jobs.service.ts` `mine` (483); `GET /jobs/mine` | `Job` | — |
| D11 | Application queue (candidates) | Employer | Per-job applicant list + sort | I&V | `applications.service.ts` `queue` (441); `GET /jobs/:publicId/queue` | `Application` | — |
| D12 | Candidate decisions (shortlist/waitlist/reject/hire) | Employer | State-machine transitions; hire requires worker KYC + race-safe | I&V | `applications.service.ts` `decide` (556); `applications.domain.ts` | `Application`, `CrewMember` | — |
| D13 | Bulk decisions | Employer | Batch decisions with per-row result reporting | I&V | `applications.service.ts` `bulk` (792); `POST /applications/bulk-decision` | `Application` | Partial failures return per-row results (422) |
| D14 | Release hired worker | Employer | HIRED→CANCELLED, crew→RELEASED, reason required | I&V | `applications.service.ts` (752); `applications.domain.ts` release | `CrewMember.releasedReason` | — |
| D15 | Crew roster | Employer | Seats, members, status | I&V | `applications.service.ts` `roster` (869); `GET /jobs/:publicId/crew` | `CrewMember` (497) | — |
| D16 | Matching candidates (scored) | Employer | Ranked workers with reason codes; logged | I&V | `matching.service.ts` `candidates` (214); `GET /matching/jobs/:publicId/candidates` | `MatchLog` (871) | Pool capped at 500 workers; no pagination of results |
| D17 | Quick Match launch (flash offers) | Employer | Waves of timed offers to nearby available workers | I&V | `matching.service.ts` `launch` (333), `launchInner`; `POST /quick-match` | `QuickMatchOffer` | Pool capped at 500; wave size/radius inputs |
| D18 | Availability radar (aggregates) | Employer | Nearby/available/skill/working counts + distance bands | I&V | `matching.service.ts` `availability` (591); `GET /quick-match/availability` | computed from `AvailabilitySlot`, `CrewMember` | Aggregates only (privacy) |
| D19 | Attendance monitoring (roster) | Employer | Per-day roster with statuses | I&V | `attendance.service.ts` `roster` (360); `GET /jobs/:publicId/roster` | `AttendanceRecord` | — |
| D20 | Attendance token issue (QR) | Employer | Rotating signed QR for a work day | I&V | `attendance.service.ts` `issueToken` (209); `POST /jobs/:publicId/attendance/token` | signed payload (secret-based) | — |
| D21 | Manual attendance mark | Employer | Employer marks a crew worker in/out | I&V | `attendance.service.ts` `check` (manual branch, 271-291) | `AttendanceRecord.checkSource='EMPLOYER'` | — |
| D22 | Approve attendance day | Employer | CHECKED_OUT→APPROVED | I&V | `attendance.service.ts` `approve` (397); `attendance.domain.ts` `approveEligible` | `AttendanceRecord.status` | — |
| D23 | Attendance correction / reversal | Employer/Admin | Audited time/status edits (reason ≥5 chars); reversal path | I&V | `attendance.service.ts` `correct` (435); `attendance.domain.ts` `assertCorrect`, `assertReverseCheckIn` | `correctionReason`, `correctedByAccountId` | Cannot reopen APPROVED |
| D24 | Earnings approval | Employer | ELIGIBLE→APPROVED (idempotent) | I&V | `payments.service.ts` `approve` (185) | `Earning.status`, `approvedAt` | — |
| D25 | Record payout (mark-paid) | Employer | APPROVED→PAID with exact amount reconciliation + idempotency | I&V | `payments.service.ts` `markPaid` (243); `payments.domain.ts` `reconciles` | `PaymentTransaction`, `PaymentEarning` | **Record-only** — no gateway moves money |
| D26 | Job earnings view | Employer | Per-job earning rows | I&V | `payments.service.ts` `jobEarnings` (154); `GET /jobs/:publicId/earnings` | `Earning` | — |
| D27 | Worker search / directory | Employer | — | **NF** | No endpoint to browse/search workers; only per-job scored candidates | — | Real competitive gap vs "find workers" products |
| D28 | Worker replacement flow | Employer | Release + re-hire via queue/matching | PART | `applications` release + `matching.candidates`; no one-tap "replace this worker" action | `CrewMember` | Manual multi-step |
| D29 | Employer↔worker messaging | Employer | — | **NF** | Complaints thread is the only two-way channel | `ComplaintEvent` | No chat |
| D30 | Event staff assignment (host side) | Employer | Assign a hired worker as attendance manager; set incentive %; view staff | I&V | `staff.service.ts` `assign` (325), `revoke`, `staff`; `POST /jobs/:publicId/event-staff` | `JobStaffAssignment` | — |
| D31 | Incentive apply | Employer | Apply per-event incentive to earnings | I&V | `staff.service.ts` `applyIncentive` (405) | `JobStaffAssignment.incentivePct`, `Earning` | — |
