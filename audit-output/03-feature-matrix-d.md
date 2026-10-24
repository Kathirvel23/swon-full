# Report 3 (continued) — Master Feature Matrix, Categories E–J

## E. Search, Matching & Location

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| E1 | Job feed filters/sort | Worker | category, city, area, date range, min pay, skills, welfare, q; sort date/pay | I&V | `jobs.service.ts` `feed` (662); `jobSearchSchema` | `Job` | `q` uses LIKE `contains`; `sort=RELEVANCE` falls back to date desc |
| E2 | Distance calculation (job↔worker) | Worker | Haversine from worker area to job/area coordinates, shown as badge | I&V | `jobs.service.ts` `distanceKm` (83-95); `matching.domain.ts` `haversineKm` | `Area.lat/lng`, `Job.lat/lng` | No server-side radius filter for the feed |
| E3 | Map-based discovery | Worker | Map stage with markers + three-state bottom sheet | I-V | `Mobile App/src/app/jobs.tsx`; `components/OpportunityMapView.tsx`, `constants/areaGeo.ts` | `Area` coords | Web build has no map (list fallback) |
| E4 | GPS + location permission | Worker | Device location for framing/recenter; stored on-device | I-NV | `lib/geolocation.ts` (`expo-location`); `jobs.tsx` recenter | — | Device location not sent to server for the feed |
| E5 | Nearby worker discovery (job availability) | Employer | Aggregate nearby/available/working counts within radius (1–25 km) | I&V | `matching.service.ts` `availability` (591) | `WorkerProfile`, `AvailabilitySlot`, `CrewMember` | Aggregates only, no individual list |
| E6 | Skill & availability matching | Employer | Weighted scoring of pool by skills, availability slot overlap, proximity | I&V | `matching.domain.ts` `skillMatchMilli`, `overlapMilli`, `WEIGHTS`; `matching.service.ts` `scoreWorker` | `WorkerSkill`, `AvailabilitySlot` | Pool cap 500 |
| E7 | Ranking / recommendation logic | Employer | 7-signal weighted score (proximity 25, skill 25, reliability 15, rating 15, recency 10, availability 5, overlap 5), versioned | I&V | `matching.domain.ts` `computeScore` (35-45), `reasonCodes` (123) | `MatchLog.weightsVersion` | — |
| E8 | Quick Match algorithm | Employer→Worker | Radius + score wave, ranked, offer with 30-min respond-by | I&V | `matching.service.ts` `launchInner` (352-453) | `QuickMatchOffer` | Wave size input; pool cap 500 |
| E9 | Pagination | Shared | Offset cursor `o:<n>`, limit cap 50 for feed | I&V | `jobs.service.ts` `decodeOffset` (96-99), `feed` | — | Offset paging (not keyset) |
| E10 | Empty/loading/error states | Shared | Skeletons, empty states, error banners | I-V | `components/motion.tsx`, `ui.tsx`, `feedback.tsx` | — | — |

## F. Payments & Financial Workflows

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| F1 | Payment gateway integration | — | — | **NF** | No Razorpay/Stripe/UPI; explicit "no gateway" (`payments.domain.ts:5`) | — | Record-only model |
| F2 | Employer payment initiation | Employer | Records a manual payout with reference (UTR) | PART | `payments.service.ts` `markPaid` (243) | `PaymentTransaction.reference` | Employer must pay outside the app |
| F3 | Payment status tracking | Employer/Worker | PROCESSING / PAID / FAILED on txn; earning statuses | I&V | `payments.service.ts`; `payments.domain.ts` | `PaymentTransaction.status`, `Earning.status` | — |
| F4 | Worker earnings calculation | System | From approved attendance × pay type (DAY/HOUR/TOTAL), NO_SHOW never pays | I&V | `payments.domain.ts` `computeEarningAmount` (39-55); `payments.service.ts` `finalizeJobEarnings` (374) | `Earning.amountPaise` | Locked at APPROVED |
| F5 | Commissions / platform fees / deductions | — | Adjustment (±) pre-PAID only | PART | `payments.domain.ts` `amountAfterAdjust`; `Earning.adjustmentPaise` | `Earning.adjustmentPaise` | **No platform commission/fee engine**; adjustments manual |
| F6 | Wallet / ledger | Worker | Earnings ledger list (no separate wallet balance) | PART | `payments.service.ts` `myEarnings` (131) | `Earning` | No wallet object/balance |
| F7 | Payouts / settlement | Employer | Manual record; no automated disbursement | PART | `markPaid` | `PaymentTransaction` | Owner pays offline |
| F8 | Refunds / cancellations | — | Earning cancel (PENDING→CANCELLED) only | PART | `payments.domain.ts` `cancel` rule; complaint release→APPROVED | `Earning.status` | No money refund flow |
| F9 | Transaction history / reconciliation | Both | Exact amount reconciliation on mark-paid | I&V | `payments.domain.ts` `reconciles` (73-83) | `PaymentEarning` | — |
| F10 | Invoices / receipts / tax (GST/TDS) | — | — | **NF** | None | — | — |
| F11 | Earnings hold (complaint-linked) | Admin | ON_HOLD on complaint, release on resolve | I&V | `complaints.service.ts` (219, 422); `payments.domain.ts` hold/release | `Earning.holdComplaintId`, `status` | — |

## G. Communication & Notifications

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| G1 | In-app notifications (inbox) | Both | Outbox→delivery→`Notification`, unread-first list, mark read | I&V | `dispatcher.service.ts` (46-160), `inbox.service.ts`; `GET /notifications` | `Notification`, `NotificationOutbox`, `NotificationDelivery` | — |
| G2 | Push notifications | Both | Delivery rows are **dev-simulated** (`push-dev-sim`) | UI/MOCK | `dispatcher.service.ts` (116-120) | `NotificationDelivery.channel='PUSH'`, `PushToken` | **No real push provider**; mobile never registers a push token |
| G3 | SMS notifications (non-OTP) | Both | `sms-dev-sim` provider ref | UI/MOCK | `dispatcher.service.ts` (122-125) | `NotificationDelivery.channel='SMS'` | No vendor |
| G4 | OTP delivery channel | Both | Simulated adapter by default; MSG91 widget path is real | PART | `sms.service.ts` `DevSmsAdapter`; `msg91.service.ts` | `SmsLog`, `OtpChallenge` | Production depends on MSG91 |
| G5 | WhatsApp integration | Both | Via MSG91 OTP widget (login OTP) | PART | `auth/msg91.service.ts`; `Mobile App/src/lib/msg91.ts` (`retryChannel: 12`) | `Account`, `AuditLog` | Only used for login; no general WhatsApp messaging |
| G6 | Email notifications | — | — | **NF** | Schema allows `EMAIL`; no code emits it | `NotificationDelivery.channel` | — |
| G7 | Delivery status & retry behaviour | System | Outbox retries ×3 then DEAD with backoff (`60s × attempt`) | I&V | `dispatcher.service.ts` (140-158) | `NotificationOutbox.status`, `attempts`, `nextAttemptAt` | Drain is in-process on enqueue; no separate worker |
| G8 | Notification event catalog | System | 30+ typed events with per-event channel plan | I&V | `packages/contracts/src/events.ts` | — | — |
| G9 | Notification preferences | Shared | push/SMS toggles + quiet hours | PART | `inbox.service.ts`; `PUT /me/notification-prefs` | `NotificationPref` | `quietHours` never read by dispatcher |
| G10 | Complaints as support channel | Both | Threaded case with parties + admin | I&V | `complaints.service.ts`; `complaints.domain.ts` | `Complaint`, `ComplaintEvent` | — |
| G11 | In-app chat / direct messaging | — | — | **NF** | — | — | — |
| G12 | Emergency / SOS | — | — | **NF** | No SOS anywhere (search returned none) | — | Safety gap for field work |

## H. Admin Panel

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| H1 | Admin authentication | Admin | Same phone OTP login; `ADMIN_PHONES` allow-list grants admin | I&V | `Admin/src/App.tsx` login; `auth.service.ts` (85-116) | `Account.role` | No separate admin password (by design) |
| H2 | Admin dashboard | Admin | Counters: accounts/workers/employers/suspended/open+hidden jobs/open complaints/pending KYC/unpaid+held earnings | I&V | `admin.service.ts` `stats` (35-72); `GET /admin/stats` | counts across models | — |
| H3 | KYC review queue + decisions | Admin | Queue, pick, view docs (audited), verify/reject | I&V | `kyc.service.ts` (378-530); `Admin/src/App.tsx` `KycQueuePage` | `KycSubmission`, `DocumentAccessLog` | — |
| H4 | Document viewing + access logs | Admin | Logged VIEW + server-sniffed content type | I&V | `kyc.service.ts` `adminViewDocument` (463) | `DocumentAccessLog` | No admin UI to browse the access log itself (only raw audit) |
| H5 | User/account management | Admin | Search, detail, sanctions (warn/suspend/ban) | I&V | `admin.service.ts` `searchAccounts` (110), `accountDetail` (142), `sanction` (191) | `Account`, `Sanction` | No unban except complaint reinstate path |
| H6 | Job moderation | Admin | Hide/restore with reason; hidden jobs leave discovery | I&V | `admin.service.ts` `jobsList` (256), `hideJob` (287), `restoreJob` (310) | `Job.hiddenAt`, `hiddenReason` | — |
| H7 | Payment oversight | Admin | Payout queue, holds, release | I&V | `admin.service.ts` `paymentsOverview` (333), `releaseHold` (384) | `Earning`, `PaymentTransaction` | — |
| H8 | Complaint management | Admin | Queue + decisions + outcomes, sanctions, reinstate | I&V | `complaints.service.ts` `adminList` (320), `decide` (345), `reinstate` (469) | `Complaint`, `ComplaintEvent`, `Sanction` | — |
| H9 | Platform config | Admin | List/get/set `platform_config` JSON with version | I&V | `admin.service.ts` `configList` (430), `configSet` (444) | `PlatformConfig` | Some config keys not consumed by code (e.g. RATING_WINDOW_DAYS) |
| H10 | Audit log view | Admin | Paginated/filterable append-only trail with before/after | I&V | `admin.service.ts` `auditList` (74); `GET /admin/audit` | `AuditLog` | — |
| H11 | Reports / analytics dashboard | Admin | Only counters (H2); no charts/time-series exports | PART | `Admin/src/components/Charts.tsx` exists but limited | — | No BI/export |
| H12 | Job expiry sweep trigger | Admin | Manual POST + hourly in-process timer | I&V | `admin/jobs/expire-sweep`; `jobs.service.ts` (135-141) | `Job.status='EXPIRED'` | — |

## I. Security, Privacy & Reliability

| ID | Feature | Role | What it does | Status | Evidence | DB | Limitations |
|----|---------|------|--------------|--------|----------|----|-------------|
| I1 | Authentication enforcement (global guard) | System | Every route JWT-guarded unless `@Public()` | I&V | `auth.module.ts` APP_GUARD; `common/guards.ts` | — | — |
| I2 | Role-based access control | System | `@Roles` per route + ownership checks in services | I&V | `common/guards.ts` `RolesGuard`; controllers | `Account.role` | — |
| I3 | API input validation | System | Zod schemas via `ZodBody`/`ZodQuery` pipes | I&V | `common/zod.ts`; `packages/contracts` | — | — |
| I4 | Rate limiting | System | In-memory sliding windows (OTP 10/min, verify 10/min, refresh 30/min) + KYC fixed windows | I&V | `auth.service.ts` `checkRate` (259-267); `kyc/rate-limit.ts` | — | **Per-process only**; no Redis; login/IP only |
| I5 | OTP abuse protection | System | Cooldown + attempt cap + hash-at-rest + IP+phone windows | I&V | `otp.service.ts`; `auth.service.ts` (43-51) | `OtpChallenge` | — |
| I6 | Sensitive data encryption/masking | System | AES-256-GCM (ID number), HMAC dedupe, `maskPhone` in logs | I&V | `kyc.domain.ts`, `common/crypto.ts` | `KycSubmission.idNumberEnc` | KYC **image files** not encrypted at rest |
| I7 | File-upload validation | System | Byte-sniffing JPEG/PNG/WEBP, size caps, signed tickets, path sanitization | I&V | `kyc.domain.ts` `docRules`; `files.controller.ts` `PHOTO_KEY_RE` | `KycDocument.contentSha` | Local disk storage |
| I8 | Private document access | System | KYC docs only via admin route with logging; photos via auth `files/:key` | I&V | `admin-kyc.controller.ts`; `files.controller.ts` | `DocumentAccessLog` | No signed URL expiry (served through API) |
| I9 | Secrets handling | System | Env-only; fail-fast length checks; no logging of secrets | I&V | `config/configuration.ts`; `msg91.service.ts` (65-84) | — | — |
| I10 | DB constraints & transactions | System | Unique constraints, row locks (`FOR UPDATE`), unique keys | I&V | `applications.service.ts` (181-200); `schema.prisma` | many `@@unique` | — |
| I11 | Logging & audit trails | System | Request-id, audit rows for money/KYC/admin, append-only | I&V | `common/all-exceptions.filter.ts`, `request-id.interceptor.ts`; `AuditLog` | `AuditLog` | Append-only enforced by grant in migration comment |
| I12 | Error handling & recovery | System | Single error envelope `{error:{code,message,requestId}}`; stacks never returned | I&V | `common/all-exceptions.filter.ts`; `errors.ts` | — | — |
| I13 | Idempotency | System | Key+route, request-hash reuse detection, stored response | I&V | `common/idempotency.ts` | `IdempotencyKey` | — |
| I14 | HTTP security headers (helmet/CSP/HSTS) | — | — | **NF** | No `helmet` dependency or headers | — | Recommended before public launch |
| I15 | Data retention / deletion policy | — | — | **NF** | No retention/erasure jobs | — | DPDP gap |
| I16 | Multi-instance-safe rate limiting / sessions | — | — | PART | Documented as single-process (`kyc/rate-limit.ts` comment) | — | Scaling risk |

## J. UX, Accessibility & Technical Quality

| ID | Feature | Role | What it does | Status | Evidence | Limitations |
|----|---------|------|--------------|--------|----------|-------------|
| J1 | Screen inventory & navigation | Both | 37 route files; role-gated stacks; custom 5-tab bar | I&V | `Mobile App/src/app/**`; `components/TabBar.tsx` | Some screens are detail-only (no edit) |
| J2 | Loading/error/empty/success states | Both | Skeleton, EmptyState, ErrorBanner, StatusPill | I-V | `components/motion.tsx`, `ui.tsx`, `feedback.tsx` | — |
| J3 | Responsive layout | Both | Safe-area, tab layout, sheets | I-V | `components/screen.tsx`, `TabBar.tsx` | — |
| J4 | Form validation | Both | Client Zod/react-hook-form + server Zod | I-V | `react-hook-form`, `zod` deps; `zod.ts` pipe | — |
| J5 | Accessibility | Both | 236 `accessibilityLabel/Role` usages; 48dp touch tokens | I-V | `rg` count 236; `constants/theme.ts` `Touch` | No automated a11y test |
| J6 | Performance / list virtualization | Both | Feed uses ScrollView+map, not FlatList/virtualized | PART | `rg` found no `FlatList`/`FlashList` | Large feeds could degrade |
| J7 | Offline / poor network | Both | `OfflineBanner` via NetInfo; Query retry=1 | I-V | `components/OfflineBanner.tsx`; `app/_layout.tsx` | No offline write queue (explicitly not claimed) |
| J8 | Mobile platform compatibility | Both | Android release APK built; iOS unverified | PART | release APK 120 MB built this session | iOS not built/tested |
| J9 | i18n (English + Tamil) | Both | 580 en keys / 549 ta keys | I-V | `i18n/strings.ts`, `i18n/ta.ts` | Tamil key count lower than EN (gap) |
| J10 | Design system / tokens | Both | Colors, spacing, typography, gradients, motion | I-V | `constants/theme.ts`, `components/*` | — |
