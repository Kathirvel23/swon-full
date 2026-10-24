# Changes Made During This Audit

**Only two source changes were made.** No schema, API contract, authentication, payment rule, design system, or business rule was altered.

| # | File | Defect addressed | Change | Reason | Verification |
|---|---|---|---|---|---|
| 1 | `Mobile App/src/app/employer/pay/[publicId].tsx` | UTF-8 BOM caused an ESLint `unicode-bom` warning | Removed the BOM (no content change) | Clean lint | `npm run lint`: 0 errors; BOM warning removed |
| 2 | `Mobile App/src/app/dev.tsx` | Dev hub (with a button that injects a fake token) was reachable in a **release** build via `workbridge:///dev`; admins were routed there by `index.tsx` | Added a `!__DEV__` guard that renders a “Not available in this build” screen with a Sign out action instead of the dev tools | Release safety; no functional change in development | `npx tsc --noEmit` PASS; must be included in the rebuilt APK |

## Not changed (reported only)

- Localization coverage (30 files still import English; employer selector absent) — a broad mechanical migration that should be done deliberately and reviewed, not as a last-minute release change.
- Hardcoded English strings in key screens — requires approved copy/translations.
- Debug keystore signing — needs a production keystore decision/secret provisioning.
- Cleartext traffic and Android permissions — product/security decision.
- `env.ts` localhost fallback — behaviour change with deployment implications.
- The 2 pre-existing staff e2e failures — pre-existing and time-dependent; not modified to force green.
- Payment provider integration — explicitly out of scope.

## Pre-existing work not authored by this audit

The Phase 1 payment system (schema, commission engine, mock gateway, payouts, refunds, mobile/admin payment UI, tests) was implemented in the immediately preceding task and is described in `audit-output/PHASE1-IMPLEMENTATION-REPORT.md`. It is **not** part of this release audit's diff.
