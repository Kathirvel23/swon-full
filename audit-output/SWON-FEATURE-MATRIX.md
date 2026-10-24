# SWON — Feature and Role Matrix

**Audit date:** 2026-10-22
**Companion to:** `SWON-FULL-FEATURE-INVENTORY.md`
**Purpose:** Map every user role to capabilities and show where each permission is enforced. UI visibility is not treated as enforcement.

---

## 1. Roles that exist

| Role | Created by | Backend representation | UI surface |
|---|---|---|---|
| **Guest** | Not authenticated | No token | Login, OTP, public catalog/config |
| **Worker** | Role selection after OTP (`(auth)/role.tsx`) | `Account.role = 'worker'` | `worker/*`, shared worker screens |
| **Employer** | Role selection after OTP | `Account.role = 'employer'` | `employer/*` |
| **Admin** | Phone allowlist (`ADMIN_PHONES`) at OTP login | `Account.role = 'admin'` | `Admin/` web console |
| **Event manager** | Not a global role; capability derived from event staff assignment | `JobStaffAssignment` / staff service checks | `event-attendance/[publicId].tsx` |

No other roles exist. There is no supervisor, finance, support, or operations role, and no per-permission grant system. Admin access is all-or-nothing.

---

## 2. Enforcement architecture

| Control | Evidence | Assessment |
|---|---|---|
| Global authentication | `APP_GUARD` registrations in `Backend/src/auth/auth.module.ts:61-62` | All routes require JWT unless `@Public()`. |
| Global role check | `RolesGuard` in `Backend/src/common/guards.ts:69-71` | Enforces `@Roles(...)` metadata; returns `403 ROLE_REQUIRED`. |
| Public allowlist | `@Public()` in auth, health, catalog, config, welfare, payment webhook | Only 8 public handlers plus signed webhook. |
| Ownership checks | Service-level checks in jobs, applications, attendance, payments, staff | Role alone is insufficient; ownership is checked separately in the inspected services. |
| Mobile route gating | `useRoleGuard` in `worker/_layout.tsx:7` and `employer/_layout.tsx:7` | Convenience only. Individual screens are not guarded, but backend calls fail without the role. |
| Admin route gating | `@Roles('admin')` on every admin handler (18 handlers in `admin.controller.ts`; 4 in `admin-kyc.controller.ts`; 3 in `complaints.controller.ts`; 1 in `jobs.controller.ts`) | Correct at the API boundary. |
| Event manager capability | `@Roles('worker')` plus staff assignment lookup in `Backend/src/staff/staff.service.ts` | Capability is scoped to the job, not a global role. |

**Conclusion:** Backend role enforcement is real and global. The main enforcement weaknesses are missing runtime body validation on some routes, the admin audit PII exposure, and ownership rules that are service-specific rather than centralized.

---

## 3. Capability matrix

Legend: **Y** = allowed; **—** = not allowed; **Self** = only own records; **Owner** = only records belonging to the caller's employer profile; **Job** = only assigned job.

### 3.1 Discovery and onboarding

| Capability | Guest | Worker | Employer | Admin | Enforcement | Status |
|---|---|---|---|---|---|---|
| View public catalog, config, welfare | Y | Y | Y | Y | `@Public()` on `/catalog`, `/config`, `/welfare/catalog` | VERIFIED IMPLEMENTED |
| Request OTP | Y | Y | Y | Y | Public; rate/OTP rules in service | VERIFIED IMPLEMENTED (SMS simulated) |
| Verify OTP | Y | Y | Y | Y | Public; admin promotion by allowlist | VERIFIED IMPLEMENTED |
| Select role | — | Y | Y | — | One-time role set after verification | VERIFIED IMPLEMENTED |
| Create worker profile | — | Self | — | — | Self-scoped `/me` | VERIFIED IMPLEMENTED |
| Create employer org profile | — | — | Self | — | Self-scoped `/me/org` | VERIFIED IMPLEMENTED |
| Submit KYC | — | Self | Self | — | Self-scoped `/kyc` | VERIFIED IMPLEMENTED |
| View KYC status | — | Self | Self | Y | Self-scoped; admin queue | VERIFIED IMPLEMENTED |

### 3.2 Jobs

| Capability | Worker | Employer | Admin | Enforcement | Status |
|---|---|---|---|---|---|
| Browse jobs | Y | Y | Y | Any authenticated; feed filters | VERIFIED IMPLEMENTED |
| View job detail | Y | Y | Y | Any authenticated; owner sees drafts | VERIFIED IMPLEMENTED |
| Create job | — | Y | — | `@Roles('employer')`; profile/KYC gates | VERIFIED IMPLEMENTED |
| Edit job | — | Owner | — | Employer + ownership | VERIFIED IMPLEMENTED |
| Publish job | — | Owner | — | Employer + ownership + KYC/welfare gate | VERIFIED IMPLEMENTED |
| Cancel job | — | Owner | — | Employer + state machine | VERIFIED IMPLEMENTED |
| Complete job | — | Owner | — | Employer + state machine | VERIFIED IMPLEMENTED |
| Delete draft job | — | Owner | — | Employer + state machine | VERIFIED IMPLEMENTED |
| Hide/restore any job | — | — | Y | Admin only | VERIFIED IMPLEMENTED |
| Trigger expiry sweep | — | — | Y | Admin only; hourly in-process timer also runs | VERIFIED IMPLEMENTED |

### 3.3 Applications and hiring

| Capability | Worker | Employer | Admin | Enforcement | Status |
|---|---|---|---|---|---|
| Apply | Y | — | — | Worker role + eligibility/conflict checks | VERIFIED IMPLEMENTED |
| Withdraw own application | Self | — | — | Worker + ownership + state | VERIFIED IMPLEMENTED |
| List own applications | Self | — | — | Worker + self scope | VERIFIED IMPLEMENTED |
| View applicant queue | — | Owner | — | Employer + job ownership | VERIFIED IMPLEMENTED |
| Hire / reject / release | — | Owner | — | Employer + job ownership + state | VERIFIED IMPLEMENTED |
| Bulk decisions | — | Owner | — | Employer + ownership; **not atomic** | PARTIALLY IMPLEMENTED |
| View crew roster | — | Owner | — | Employer + ownership | VERIFIED IMPLEMENTED |
| Auto-hire | — | — | — | No implementation | NOT FOUND |
| Message applicant | — | — | — | No chat model | NOT FOUND |

### 3.4 QuickMatch

| Capability | Worker | Employer | Admin | Enforcement | Status |
|---|---|---|---|---|---|
| View ranked candidates | — | Owner | — | Employer + job ownership | VERIFIED IMPLEMENTED |
| Create QuickMatch offer | — | Y | — | Employer role | VERIFIED IMPLEMENTED |
| View availability pool | — | Y | — | Employer role | VERIFIED IMPLEMENTED |
| View own offers | Self | — | — | Worker + recipient scope | VERIFIED IMPLEMENTED |
| Accept/decline offer | Self | — | — | Worker + recipient + expiry | VERIFIED IMPLEMENTED |
| Immediate hire on accept | — | — | — | Acceptance creates an application only | NOT FOUND |

### 3.5 Attendance and events

| Capability | Worker | Employer | Admin | Enforcement | Status |
|---|---|---|---|---|---|
| Generate attendance token | — | Owner | — | Employer + job ownership | VERIFIED IMPLEMENTED |
| Check in/out | Y | Y | — | Worker/employer roles; token + assignment | VERIFIED IMPLEMENTED |
| View today's attendance | Y | — | Y | Worker self; admin read path | VERIFIED IMPLEMENTED |
| View roster | — | Owner | — | Employer + ownership | VERIFIED IMPLEMENTED |
| Approve attendance | — | Owner | — | Employer + ownership | VERIFIED IMPLEMENTED |
| Correct attendance | — | Owner | Y | Employer/admin + audit | VERIFIED IMPLEMENTED |
| Geofence check | — | — | — | No distance calculation | NOT FOUND |
| Scan QR in app | — | — | — | No camera/scanner code | NOT FOUND |
| Event staff assignment | — | Owner | — | Employer + ownership; worker must be eligible | VERIFIED IMPLEMENTED |
| Event attendance marking | Job | — | — | Worker must be the assigned event manager; employer cannot mark | VERIFIED IMPLEMENTED |
| Event incentive | Job | Owner | — | Scoped to job assignment | VERIFIED IMPLEMENTED |

### 3.6 Money

| Capability | Worker | Employer | Admin | Enforcement | Status |
|---|---|---|---|---|---|
| View own earnings | Self | — | — | Worker + self scope | VERIFIED IMPLEMENTED |
| View job earnings | — | Owner | — | Employer + ownership | VERIFIED IMPLEMENTED |
| Approve earnings | — | Owner | — | Employer + ownership + state | VERIFIED IMPLEMENTED |
| Record manual payment | — | Owner | — | Employer + exact reconciliation + idempotency | VERIFIED IMPLEMENTED (record-only) |
| Create checkout order | — | Y | — | Employer role | MOCK / SIMULATED |
| Confirm mock payment | — | Owner | — | Employer + ownership + HMAC event | MOCK / SIMULATED |
| View payouts | Self | — | Y | Worker-only self route; admin oversight | MOCK / SIMULATED |
| Refund order | — | — | Y | Admin only | MOCK / SIMULATED |
| Retry/fail payout | — | — | Y | Admin only, reason required | MOCK / SIMULATED |
| Release earnings hold | — | — | Y | Admin only, audited | VERIFIED IMPLEMENTED |
| Real gateway/UPI/card/bank transfer | — | — | — | No real adapter | NOT FOUND |
| Invoice/GST | — | — | — | No model | NOT FOUND |

### 3.7 Trust, safety, and reputation

| Capability | Worker | Employer | Admin | Enforcement | Status |
|---|---|---|---|---|---|
| Rate counterparty | Y | Y | — | Party of `COMPLETED` job; one per pair | VERIFIED IMPLEMENTED |
| View own rating summary | Self | Self | — | Self scope | VERIFIED IMPLEMENTED |
| View pending ratings | Self | Self | — | Self scope | VERIFIED IMPLEMENTED |
| Read revealed comments | Y | Y | — | Double-blind 48 h rule | VERIFIED IMPLEMENTED |
| File complaint | Y | Y | — | Party/role checks | VERIFIED IMPLEMENTED |
| Reply to complaint | Party | Party | Y | Party membership | VERIFIED IMPLEMENTED |
| Attach evidence | — | — | — | API accepts keys; mobile sends none; URLs null | PARTIALLY IMPLEMENTED |
| View complaint evidence | — | — | — | No route/UI | NOT FOUND |
| Move complaint state/decide | — | — | Y | Admin only | VERIFIED IMPLEMENTED |
| Sanction account | — | — | Y | Admin only; audited | VERIFIED IMPLEMENTED |
| Reinstate account | — | — | Y | Admin only; audited | VERIFIED IMPLEMENTED |
| SOS/emergency | — | — | — | No implementation | NOT FOUND |

### 3.8 Notifications

| Capability | Worker | Employer | Admin | Enforcement | Status |
|---|---|---|---|---|---|
| Read own inbox | Self | Self | Self | Self scope | VERIFIED IMPLEMENTED |
| Mark read | Self | Self | Self | Self scope | VERIFIED IMPLEMENTED |
| Manage preferences | Self | Self | Self | Self scope | VERIFIED IMPLEMENTED |
| Register push token | Self | Self | Self | Self scope | VERIFIED IMPLEMENTED |
| Receive real push | — | — | — | Dev-sim only | MOCK / SIMULATED |
| Receive real notification SMS | — | — | — | Dev-sim only | MOCK / SIMULATED |

### 3.9 Admin-only capabilities

| Capability | Enforcement | Status |
|---|---|---|
| Dashboard statistics | `@Roles('admin')` | VERIFIED IMPLEMENTED |
| Search accounts / view detail | `@Roles('admin')` | VERIFIED IMPLEMENTED |
| Apply sanctions | `@Roles('admin')` + audit | VERIFIED IMPLEMENTED |
| KYC queue and document review | `@Roles('admin')` + access log | VERIFIED IMPLEMENTED |
| KYC decision | `@Roles('admin')` + audit | VERIFIED IMPLEMENTED |
| Job moderation | `@Roles('admin')` | VERIFIED IMPLEMENTED |
| Complaint queue/decision | `@Roles('admin')` | VERIFIED IMPLEMENTED |
| Payments overview and holds | `@Roles('admin')` | VERIFIED IMPLEMENTED |
| Mock order refund / payout retry | `@Roles('admin')` + audit | MOCK / SIMULATED |
| Platform config and commission | `@Roles('admin')` + audit | VERIFIED IMPLEMENTED |
| Audit trail | `@Roles('admin')` | VERIFIED IMPLEMENTED (exposes actor phone) |
| Create/manage other admins | No route | NOT FOUND |

---

## 4. Public / unauthenticated surface

| Route | Why public | Risk assessment |
|---|---|---|
| `POST /auth/otp/request` | Login | OTP rate limits and simulation controls apply; SMS is dev-only by default. |
| `POST /auth/otp/verify` | Login | Challenge-bound, single-use. |
| `POST /auth/msg91/verify` | Login | Requires vendor config; 503 otherwise. |
| `POST /auth/refresh` | Token rotation | Refresh token required. |
| `GET /health` | Liveness | Minimal disclosure. |
| `GET /catalog` | Pre-login taxonomy | Read-only. |
| `GET /config` | Client bootstrap | Must be checked for secret leakage; inspected config is runtime flags only. |
| `GET /welfare/catalog` | Pre-login taxonomy | Read-only. |
| `POST /payments/webhook/:provider` | Provider callback | HMAC verification with timestamp/replay checks; mock-only today. |

No other public handlers exist.

---

## 5. Role-enforcement findings

1. **Backend is the source of truth.** Mobile role layouts are redirects, not security controls; the API rejects wrong-role calls.
2. **Admin is a single role.** Every admin can review KYC, move complaints, sanction users, and operate payments. There is no separation of duties.
3. **Event manager is a scoped capability, not a role.** The staff service checks assignment; this is the correct pattern and the only non-global capability in the system.
4. **Admin audit leaks actor phone numbers.** `admin.service.ts:91-103` includes `phone` in audit responses. This should be minimized before external demos.
5. **Ownership checks are not centralized.** They are implemented per service and were inspected in jobs, applications, attendance, payments, and staff. A missed check would not be caught by a generic guard.
6. **17 handlers use plain `@Body()`.** Role enforcement still applies, but payload shape is not Zod-validated at the boundary. Affected: admin (6), attendance (3), complaints (4), matching (2), payments webhook (1), ratings (1).

---

## 6. Status roll-up by role

| Role | Core journey status | Main limitation |
|---|---|---|
| **Guest** | VERIFIED IMPLEMENTED | Login depends on simulated SMS unless MSG91 is configured. |
| **Worker** | VERIFIED IMPLEMENTED for discovery, apply, attendance, earnings, ratings, complaints | No real payout, no QR scanner, no geofence, complaint evidence incomplete. |
| **Employer** | VERIFIED IMPLEMENTED for posting, hiring, attendance, approvals, manual settlement | Bulk hiring is non-atomic; payments are mock or record-only; no messaging. |
| **Admin** | VERIFIED IMPLEMENTED for operations | No separation of duties; audit PII; no complaint evidence viewer. |
| **Event manager** | VERIFIED IMPLEMENTED | Capability is assignment-scoped; no dedicated UI role. |
| **System** | PARTIALLY IMPLEMENTED | Sweeps are in-process and single-node; complaint timeout sweep is unscheduled. |
