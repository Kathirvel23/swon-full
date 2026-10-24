# Report 10 — Competitor-Comparison Readiness

Only capabilities with **evidence in this repository** are listed. For each, the exact artefact a future competitor comparison must be run against is named. No competitor research was performed.

## 1. Authentication & verification

| Capability | SWON evidence | Evidence needed for comparison |
|---|---|---|
| Phone-first auth (OTP) | `Backend/src/auth/auth.service.ts`, `otp.service.ts` | Auth methods offered; OTP channel (SMS/WhatsApp/voice); cooldown/TTL policies |
| WhatsApp OTP via MSG91 widget | `auth/msg91.service.ts`, `Mobile App/src/lib/msg91.ts` | Whether competitors use WhatsApp OTP and by which provider |
| Session security (rotation, theft detection) | `auth/token.service.ts` | Token lifetimes, multi-device session management |
| KYC document types | PAN/VOTER/DRIVING/PASSPORT (`kyc.domain.ts`, schema:131) | Supported IDs incl. Aadhaar/DigiLocker |
| Automated KYC (OCR/liveness/face match) | **Absent** — human review only | Whether competitor KYC is automated vs manual; verification time |
| Duplicate identity detection | `idNumberHash` + unique constraint | Dedupe/fraud controls |
| Consent capture (DPDP evidence) | `KycConsent` text snapshot + version | Consent records/compliance posture |

## 2. Worker acquisition & onboarding

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Minimal-profile onboarding | `profiles.service.ts` `onboard` | Time-to-first-application; onboarding steps |
| Skills + availability + work-type | `WorkerSkill`, `AvailabilitySlot`, `WorkerProfile.workType` | Depth of worker profile (certifications, languages) |
| Profile completeness scoring | `profiles/completeness.ts` (weighted) | Profile quality mechanics |
| Bilingual (en/ta) | `i18n/strings.ts`, `ta.ts` | Language coverage |
| Referral/agent/vendor acquisition | **Absent** | How competitors acquire workers (agents, referrals) |

## 3. Employer acquisition & onboarding

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Org profile + KYC-to-publish | `profiles.onboard`, `EmployerProfile`, publish gate | Employer vetting requirements |
| Multi-org / team accounts | **Absent** (one employer profile per account) | Enterprise/team features |
| GSTIN/PAN capture | `EmployerProfile.gstin`, `panRef` | Billing/compliance fields |

## 4. Job posting & discovery

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Draft → publish → lifecycle (9 states) | `jobs.domain.ts` J1–J11 | Job lifecycle flexibility |
| Multi-day jobs + per-day work windows | `JobWorkDay`, `deriveWorkDays` | Shift/scheduling granularity |
| Pay types HOUR/DAY/TOTAL | `payType` + `payLabel` | Pay model variety |
| Welfare benefits on jobs | `JobWelfare`, `WelfareItem` | Non-wage benefits support |
| Filters/search/sort | `jobs.feed`, `jobSearchSchema` | Search quality (geo, radius, relevance) |
| Job editing in app | **Absent UI** | Edit-after-publish support |
| Worker feed radius filter | **Absent** | Distance-based discovery |
| Map discovery | `jobs.tsx`, `OpportunityMapView.tsx` | Map UX |

## 5. Search & matching

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Explainable weighted scoring (7 signals, versioned) | `matching.domain.ts`, `MatchLog` | Match algorithm transparency |
| Quick Match flash offers (30-min window) | `matching.service.ts` `launchInner` | Instant-hire mechanisms (gig urgent hiring) |
| Availability aggregates w/ distance bands | `matching.service.ts` `availability` | Nearby-worker visibility |
| Employer worker directory search | **Absent** | Worker search breadth |
| AI/ML ranking | **Absent** (deterministic weights) | Whether competitors use ML |

## 6. Hiring & workforce management

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Race-safe hiring, seat counting | `applications.service.ts` row-lock | Reliability under concurrency |
| Shortlist/waitlist/reject/bulk decisions | `applications.domain.ts`, `bulk` | Queue management depth |
| Crew roster + release with reason | `CrewMember`, `roster` | Crew lifecycle |
| Per-job attendance-manager role | `JobStaffAssignment`, `staff.service.ts` | On-site supervisor features |
| Worker replacement flow | Manual (release + re-hire) | Any one-tap replacement |

## 7. Attendance & work tracking

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Rotating signed QR attendance (60s) | `attendance.service.ts`, `attendance.domain.ts` | Geo/QR/biometric attendance |
| Check-in/out windows with grace | `assertCheckInWindow`, `assertCheckOutWindow` | Tolerance rules |
| Auto-close + no-show sweep | `attendance.service.ts` `sweep` | Automation |
| Approval + audited corrections | `approve`, `correct` | Audit/edit controls |
| GPS capture on attendance | `AttendanceRecord.sourceLat/Lng` (columns exist) | Whether populated/used in practice (verify at runtime) |

## 8. Payments & earnings

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Earnings from approved attendance | `payments.domain.ts` `computeEarningAmount` | Pay computation model |
| Employer approval + exact reconciliation | `payments.service.ts` `approve`, `markPaid`, `reconciles` | Settlement accuracy |
| Gateway / instant payout | **Absent** | Payout speed and rails |
| Platform fee/commission | **Absent** | Monetization model (critical comparator) |
| Wallet/ledger balance | **Absent** (ledger list only) | Wallet features |
| Invoices/receipts/tax | **Absent** | Compliance/accounting features |

## 9. Communication & notifications

| Capability | Evidence | Needed for comparison |
|---|---|---|
| In-app inbox with retry outbox | `dispatcher.service.ts`, `inbox.service.ts` | Notification reliability |
| Push | **Simulated** | Push implementation |
| SMS | **Simulated** | SMS use-cases |
| WhatsApp (beyond OTP) | **Absent** | WhatsApp-first communication |
| Chat/messaging | **Absent** | In-app chat |
| Preferences + quiet hours | Prefs stored; quiet hours not enforced | Notification controls |

## 10. Trust, safety & complaints

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Double-blind ratings | `ratings.domain.ts` | Rating integrity |
| Complaints with payment holds | `complaints.service.ts` | Dispute/payment protection |
| Sanctions (warn/suspend/ban) + reinstate | `admin.service.ts`, `complaints.reinstate` | Enforcement tooling |
| Append-only audit log | `AuditLog`, `admin.auditList` | Auditability |
| SOS / emergency | **Absent** | Worker safety features |
| Insurance/benefits | **Absent** | Worker protection offers |

## 11. Admin operations & analytics

| Capability | Evidence | Needed for comparison |
|---|---|---|
| KYC queue + logged doc access | `kyc.admin*`, `DocumentAccessLog` | Ops review workflow |
| Job moderation (hide/restore) | `admin.hideJob/restoreJob` | Content moderation |
| Payments oversight + hold release | `admin.paymentsOverview/releaseHold` | Finance ops |
| Platform config editing | `admin.configList/configSet` | Tunability |
| Analytics/reporting | Counters only | Dashboards/BI/export |

## 12. Pricing & business model

| Capability | Evidence | Needed for comparison |
|---|---|---|
| Platform commission / fees | **Absent** — no fee engine anywhere | Competitor take-rate/commission |
| Subscription/pricing tiers | **Absent** | Pricing model |
| Job posting fees | **Absent** | Monetization mechanics |
| Reference pay guidance | `JobCategory.suggestedPayMinPaise` (guidance only) | Wage benchmarking |

> **Important for comparison fairness:** SWON's current model is explicitly "compute, record, reconcile" money with no gateway and no platform fee. Any competitor comparison on pricing must not assume SWON already monetizes transactions.
