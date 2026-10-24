# Report 3 — Master Feature Matrix

Legend for **Status** (Report 1 taxonomy): **I&V** = Implemented & Verified (test/execution evidence found) · **I-NV** = Implemented, Not Runtime-Verified · **PART** = Partially Implemented · **UI/MOCK** = UI Only / Mocked · **PLAN** = Planned / Placeholder · **NF** = Not Found.

> A route, table, or screen alone was not accepted as proof. Evidence column cites the implementing file/function.

## A. Registration, Authentication & Account Management

| ID | Feature | Role | What it does | Status | Backend / API evidence | DB evidence | Limitations |
|----|---------|------|--------------|--------|------------------------|-------------|-------------|
| A1 | Phone registration (find-or-create on first verify) | Shared | On first successful OTP/MSG91 verify an `Account` is created with `phoneVerifiedAt`; welcome notification + audit | I&V | `auth.service.ts` `completeLogin` (79-149); `POST /auth/otp/verify`, `POST /auth/msg91/verify` | `Account` (schema:23), `AuditLog`, `Notification` | One account per phone; single role per account (V1) |
| A2 | OTP request / cooldown / TTL / max attempts | Shared | Emits 4-digit code hashed at rest; 60s cooldown, 120s TTL, 5 attempts | I&V | `otp.service.ts` `request` (52-83), `verify` (85-102); `services: otp` config | `OtpChallenge` (218) | Vendor delivery is **simulated** (`DevSmsAdapter`) unless MSG91 widget used |
| A3 | OTP resend | Shared | Re-request after cooldown creates a new challenge | PART | `assertActive` cooldown blocks until `cooldownUntil`; no dedicated resend endpoint/reuse UX | `OtpChallenge.cooldownUntil` | "Resend" is a fresh request; old challenge stays until consumed/expired |
| A4 | MSG91 WhatsApp/widget OTP (server token verification) | Shared | App verifies OTP via MSG91 widget → sends access token → server verifies with Authkey | I&V | `msg91.service.ts` `verifyAccessToken` (51-88); `auth.service.ts` `verifyMsg91` (60-71) | `Account`, `AuditLog` | Requires `MSG91_AUTHKEY` + egress IP allow-list; returns 503 if unconfigured |
| A5 | Login (OTP verify → tokens) | Shared | Mints access JWT + rotating refresh session; blocks SUSPENDED/CLOSED | I&V | `auth.service.ts` `completeLogin`; `assertLoginAllowed` (215-218) | `Session` (199) | — |
| A6 | Logout (this device / by refresh token / all devices) | Shared | Revokes session, session-by-refresh, or all sessions | I&V | `auth.service.ts` `logout` (178-190); `POST /auth/logout` | `Session.revokedAt` | — |
| A7 | Session/token management (list + revoke) | Shared | Lists active non-revoked sessions, marks current; revoke one | I&V | `auth.service.ts` `listSessions` (192-204), `revokeSession` (206-213); `GET /auth/sessions`, `DELETE /auth/sessions/:publicId` | `Session` | — |
| A8 | Token refresh + rotation + theft detection | Shared | Rotates refresh token, keeps family; replay of rotated token revokes family | I&V | `token.service.ts` `rotateRefresh` (114-147) | `Session.familyId`, `lastUsedAt` | — |
| A9 | Access token (JWT HS256, 15 min) | Shared | Signed JWT with sub/publicId/role/sid; verified by global guard | I&V | `token.service.ts` `signAccessToken`/`verifyAccessToken`; `common/guards.ts` `JwtAuthGuard` | — | — |
| A10 | Role-based access (worker/employer/admin) | Shared | Global `RolesGuard`; null role blocks role routes with `ROLE_REQUIRED` | I&V | `common/guards.ts` `RolesGuard` (68-79); `@Roles(...)` across controllers | `Account.role` | One role per account (V1) |
| A11 | Role selection + minimal profile (one-time onboarding) | Worker/Employer | Creates worker OR employer profile, sets role + status ACTIVE | I&V | `profiles.service.ts` `onboard` (118-191); `POST /me/onboarding` | `WorkerProfile`, `EmployerProfile`, `Account.status` | Irreversible (STATE_INVALID if already set) |
| A12 | Admin bootstrap by phone allow-list | Admin | Phones in `ADMIN_PHONES` get role admin at login | I&V | `auth.service.ts` (85-116); `config admin.phones` | `Account.role='admin'` | No separate admin password system (by design) |
| A13 | Account suspension / closed enforcement | Admin/Shared | SUSPENDED/CLOSED cannot obtain tokens; guard re-checks status | I&V | `auth.service.ts` `assertLoginAllowed`; `guards.ts` comment (28-31) | `Account.status`, `Sanction` | — |
| A14 | Account deletion / closure self-service | Shared | — | **NF** | No delete/close endpoint; `closedAt` column exists unused | `Account.closedAt`, `status CLOSED` | No user-initiated deletion/recovery |
| A15 | Phone number change | Shared | — | **PLAN** | `OtpChallenge.purpose` allows `PHONE_CHANGE`; service hardcodes `'LOGIN'` | `OtpChallenge.purpose` | Not implemented |
| A16 | Email / password auth | — | — | **NF** | Phone-only | — | — |
