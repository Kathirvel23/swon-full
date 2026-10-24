# Report 4 — Screen & Navigation Inventory

## Mobile app (Expo Router)

Root: `Mobile App/src/app/`. Role groups use Stacks; the custom 5-column `TabBar` (`components/TabBar.tsx`) is rendered by `Screen` when a screen passes `tab`.

### Entry & auth

| Route | File | Purpose | APIs |
|---|---|---|---|
| `/` | `index.tsx` | Entry router: hydrate tokens → route by role | `authApi.me` |
| `/dev` | `dev.tsx` | Dev hub: API base + health check, session state | health via `client` |
| `/design-kit` | `design-kit.tsx` | Design-system gallery | none |
| `(auth)/login` | `(auth)/login.tsx` | Phone entry → request OTP | `authApi.requestOtp` |
| `(auth)/otp` | `(auth)/otp.tsx` | OTP entry; MSG91 widget verify or simulated OTP verify | `authApi.requestOtp`, `authApi.verifyMsg91`, `authApi.verifyOtp` |
| `(auth)/role` | `(auth)/role.tsx` | Choose Worker or Employer | (navigates) |
| `(auth)/profile` | `(auth)/profile.tsx` | Minimal profile (role-specific) + location picker | `authApi.onboard`, `authApi.catalog` |

### Worker (tab keys: home, explore, work, earnings, profile)

| Route | File | Purpose | APIs |
|---|---|---|---|
| `/worker` | `worker/index.tsx` | Home: nearby jobs, offers, earnings teaser | `jobsApi.feed`, `matchingApi.myOffers`, `paymentsApi.myEarnings`, `notificationsApi.unreadCount`, `authApi.logout` |
| `/jobs` | `jobs.tsx` | Explore: map-first discovery, filters/sort, search | `jobsApi.feed` |
| `/job/[publicId]` | `job/[publicId].tsx` | Job detail; apply (KYC-gated) | `jobsApi.detail`, `applicationsApi.apply`, `applicationsApi.mine` |
| `/applications` | `applications.tsx` | My applications | `applicationsApi.mine` |
| `/offers` | `offers.tsx` | Quick Match offers; accept/decline | `matchingApi.myOffers`, `matchingApi.respond` |
| `/attendance` | `attendance.tsx` | Today's shift, rotating code, check-in/out | `attendanceApi.today`, `staffApi.myEvents`, `jobsApi.detail` |
| `/event-attendance/[publicId]` | `event-attendance/[publicId].tsx` | Manager: on-site attendance marking + incentive | `staffApi.eventAttendance`, `staffApi.incentive` |
| `/earnings` | `earnings.tsx` | Earnings ledger | `paymentsApi.myEarnings` |
| `/rate` | `rate.tsx` | Rate counterparty / pending ratings | `ratingsApi.pending`, `ratingsApi.create`, `ratingsApi.summary` |
| `/complaints` | `complaints.tsx` | File/view/reply complaints | `complaintsApi.submit`, `mine`, `reply` |
| `/worker/profile` | `worker/profile.tsx` | Profile, skills, availability, photo, sessions, logout | `authApi.me`, `patchWorker`, `putSkills`, `putAvailability`, `uploadPhoto`, `sessions`, `logout` |
| `/verify` | `verify.tsx` | KYC: ID type/number, consent, doc upload, submit | `kycApi.create`, `ticket`, `upload`, `submit` |
| `/inbox` | `inbox.tsx` | Notification inbox (shared) | `notificationsApi.list`, `markAllRead` |
| `/prefs` | `prefs.tsx` | Notification preferences (shared) | `api.get/put /me/notification-prefs` |

### Employer (tab keys: home, opportunities, workers, payments, profile)

| Route | File | Purpose | APIs |
|---|---|---|---|
| `/employer` | `employer/index.tsx` | Dashboard: today, seats, applications, formation | `jobsApi.mine`, `attendanceApi.roster`, `paymentsApi.jobEarnings`, `authApi.logout` |
| `/employer/jobs` | `employer/jobs.tsx` | My opportunities; publish / delete draft / cancel | `jobsApi.publish`, `jobsApi.remove`, `jobsApi.cancel` |
| `/employer/post` | `employer/post.tsx` | Create job (draft) + publish | `jobsApi.create`, `publish`, `welfareCatalog`, `authApi.catalog` |
| `/employer/queue/[publicId]` | `employer/queue/[publicId].tsx` | Applicant queue; decide (or bulk) | `applicationsApi.queue`, `decide`, `roster` |
| `/employer/candidates/[publicId]` | `employer/candidates/[publicId].tsx` | Scored candidate recommendations | `matchingApi.candidates` |
| `/employer/quickmatch/[publicId]` | `employer/quickmatch/[publicId].tsx` | Launch Quick Match wave | `matchingApi.launch` |
| `/employer/quickhire` | `employer/quickhire.tsx` | Quick Hire hub + availability radar | `jobsApi.mine`, `quick-match/availability` |
| `/employer/workers` | `employer/workers.tsx` | All hired workers aggregated across jobs | `applicationsApi.roster`, `jobsApi.mine` |
| `/employer/attendance/[publicId]` | `employer/attendance/[publicId].tsx` | QR + roster; manual marks, approve, correct, complete job, staff assignment | `attendanceApi.*`, `staffApi.*`, `completeJob` |
| `/employer/earnings/[publicId]` | `employer/earnings/[publicId].tsx` | Earnings rows; approve; record payout | `paymentsApi.jobEarnings`, `approve`, `markPaid` |
| `/employer/payments` | `employer/payments.tsx` | Payments overview across jobs | `paymentsApi.jobEarnings` |
| `/employer/profile` | `employer/profile.tsx` | Org profile, sessions, logout | `authApi.me`, `patchOrg`, `sessions`, `logout` |

**Navigation notes / gaps**
- Detail screens are stacks without tabs; tab row only navigates (`TabBar.tsx` header comment).
- **No route for job editing** (`PATCH /jobs/:publicId` exists server-side; no UI, `api/jobs.ts` has no `update`).
- **No chat/messaging screen**, **no SOS screen**, **no account-deletion screen**.
- `/rate` is reachable but no in-app entry point from attendance/earnings was found; entry likely via notifications (`rg` found no direct link).

## Admin console (`Admin/src/`)

Single-page app (`App.tsx`) with 8 nav pages: **Dashboard, KYC queue, Users, Jobs moderation, Complaints, Payments oversight, Config & flags, Audit view** (`App.tsx` NAV constant). Login is phone OTP (`/auth/otp/request` + `/auth/otp/verify`, operator phone from `VITE_ADMIN_PHONE`) with tokens in `localStorage` and silent refresh (`Admin/src/api.ts`).

| Page | Purpose | Backing endpoints |
|---|---|---|
| Dashboard | Counters/queues | `GET /admin/stats` |
| KYC queue | Pick, view docs (audited), verify/reject | `/admin/kyc`, `/admin/kyc/:id`, `/admin/kyc/:id/documents/:docType`, `/admin/kyc/:id/decision` |
| Users | Search, detail, sanctions | `/admin/accounts`, `/admin/accounts/:id`, `/admin/accounts/:id/sanctions` |
| Jobs moderation | Hide/restore with reason | `/admin/jobs`, `/admin/jobs/:id/hide`, `.../restore` |
| Complaints | Case work + decisions + reinstate | `/admin/complaints`, `/admin/complaints/:id/decision`, `/admin/accounts/:id/reinstate` |
| Payments oversight | Payout queue, release hold | `/admin/payments/overview`, `/admin/payments/earnings/:id/release-hold` |
| Config & flags | View/set platform config | `/admin/config`, `PUT /admin/config/:key` |
| Audit view | Append-only trail | `/admin/audit` |

No separate "document access log" page in the admin UI (the data exists in `DocumentAccessLog`; surfaced only via audit where logged).
