# SWON technical stack

This is what the product is actually built with, as pinned in the repo on 29 Nov 2026.
Four parts: a NestJS API, a React admin console, an Expo mobile app, and a static download
page. Everything is TypeScript except that download page. There is no PHP anywhere in this
product, and no Python in the runtime either (a couple of one-off probe scripts in
`scripts/` are Python, they are not part of the app).

Internal package names still say `workbridge-*`. The brand users see is SWON.

## Repo layout

    Backend/            NestJS API, Prisma schema, migrations
    Admin/              React console (ops, finance, KYC queue)
    Mobile App/         Expo app for workers and employers
    packages/contracts/ Shared TypeScript types between API and clients
    webapp/             Static APK download page
    Database/           ERD, state machines, migration notes
    scripts/            deploy.sh, probes, env checks

## Backend

Node 24, NestJS 12, TypeScript 6. Package name `workbridge-backend`.

- HTTP: Express 5 through `@nestjs/platform-express`
- Auth: JWT signed with `jose`. Login is phone + OTP; admin access is gated by a phone
  allowlist (`ADMIN_PHONES`) plus a recovery code
- Validation: `zod` 4 on request bodies
- Database access: `@prisma/client` 7 with `@prisma/adapter-mariadb`, datasource provider
  is `mysql`
- File uploads: `multer` 2, written to disk under `UPLOAD_DIR` (default `./uploads`)
- Rate limiting: `@nestjs/throttler` 6
- Money is stored as paise in BigInt, never float. ID numbers are encrypted at the app
  layer, with a SHA-256 hash beside them for duplicate detection
- Tests: `vitest` 4 with `supertest` 7, plus coverage via v8. Lint is `oxlint`
  (with `oxlint-tsgolint`), format is `prettier` 3.x

Feature modules under `Backend/src`: auth, profiles, jobs, applications, matching,
attendance, kyc, payments, ledger, finance, reconciliation, welfare, complaints, ratings,
notifications, staff, admin, ops, meta, health. Twenty in all.

There is no Redis, no message queue, and no scheduler package. The two pieces of
background work (payout worker, attendance token timer) run as in-process timers inside
the API.

## Database

MySQL 8.4.11 on the server. Prisma schema has 59 models and 25 migrations.

Conventions the schema comment states up front: snake_case tables and columns via
`@map`/`@@map`, BigInt surrogate keys with a cuid `public_id` on anything exposed
externally, timestamps in UTC, status as text with CHECK constraints applied in the
migration SQL, foreign keys `ON DELETE RESTRICT`.

`Backend/prisma/schema.prisma` is the machine-readable source. `Database/ERD.md`,
`Database/STATE_MACHINES.md` and `Database/MIGRATION_PLAN.md` are the written versions and
are supposed to be kept in sync with it.

KYC document photos live on the API server's local disk, keyed by a UUID filename, with
content hash and mime recorded in `kyc_document`. Not object storage. That is fine on one
box and becomes a problem the day a second API box exists, because the files would not be
shared.

## Admin console

React 19.2, Vite 7, TypeScript 6. That is the whole dependency list, no router and no
component library. Pages sit in `pages.tsx` behind one switch, small components are
hand-written in `ui.tsx`, styling is plain CSS in `styles.css` with a theme file, and the
charts are inline SVG rather than a charting package.

Deliberate: the console is used by a handful of ops staff, so it favours a small build over
a design system.

## Mobile app

Expo SDK 57, React Native 0.86.3, React 19.2.3, TypeScript. App name SWON,
package `com.swon.app`, deep link scheme `workbridge`.

- Navigation: `expo-router` 57, file based routes
- Local state: `zustand` 5. Server state and caching: `@tanstack/react-query` 5
- Forms: `react-hook-form` 7.88 with `zod` 4 resolvers
- Motion: `react-native-reanimated` 4.5 with `react-native-worklets`
- Maps: `react-native-maps` 1.27 (job area, attendance check-in)
- Token storage: `expo-secure-store`
- OTP: `@msg91comm/sendotp-react-native` (MSG91 widget flow)
- Other Expo modules in use: image-picker, location, web-browser, video, glass-effect,
  linear-gradient, splash-screen, font, status-bar, system-ui, device, constants, linking
- Graphics: `react-native-svg` 15 and `react-native-qrcode-svg` 6 for the attendance QR
- Fonts: Manrope and Bricolage Grotesque, plus Noto Sans Tamil and Noto Sans Devanagari
  for the worker side
- Tests: `jest` 29 with `jest-expo`

Builds: `android/` is prebuilt, so release APKs come from Gradle on this machine.
`eas.json` exists with three profiles (development with dev client, preview as APK,
production as AAB) if we ever want cloud builds, but day to day builds are local because
the APK gets handed around directly.

## Shared contracts

`packages/contracts` holds the request and response types: auth, jobs, applications,
attendance, kyc, payments, employer verification, complaints, errors. The API imports it as
a `file:` dependency, so a shape change breaks the build instead of silently drifting from
the clients.

## Third-party services

MSG91 for SMS and OTP. There is an SMS adapter and a switch for MSG91's default template,
so login keeps working before our own DLT template is approved.

Razorpay for payments: order creation, webhook verification, account number for payouts,
plus a payout worker with per-payout and daily caps. In development the payment provider
switches to a mock (`PAYMENT_PROVIDER=mock`) and OTP can be simulated (`OTP_SIM`).

DigiLocker is not integrated yet. It is the one external service in the plan that has no
code behind it today.

## Hosting and deploys

One VPS: 201.18.204.161, Ubuntu 26.04, MySQL 8.4.11, Node 24, nginx 1.28.3 in front of the
API on port 3000, systemd unit, UTC timezone, no swap. DNS for `api.`, `admin.` and `www.`
points at the VPS; the bare `swon.in` domain still sits on Hostinger's shared hosting.

Deploy is `scripts/deploy.sh`, and it exists because hand-copying source onto the box caused
three 502 outages in October. It runs in order: preflight checks, backup (code tarball plus
`mysqldump`), `npm ci` from the lockfile, `prisma generate`, build contracts then Nest,
verify that the expected files landed in `dist/`, `prisma migrate deploy` (additive, never a
reset), systemd restart, then a health check from the box itself. It stops at the first
failure.

Backups from that script go to `/root/backups` and `/root/migration` on the server.

## Versions that matter

    Node                    24
    NestJS                  12
    Prisma                  7 (mysql provider, mariadb adapter)
    MySQL                   8.4.11
    TypeScript              6
    React                   19.2
    React Native            0.86.3
    Expo SDK                57
    Vite                    7
    Vitest                  4

## What we chose not to use

No Docker. One small VPS, and a container layer would add work without solving anything.
No Redis or queue. All background work is in-process timers, which is honest at this size.
No S3 or object storage, KYC photos sit on local disk.
No admin UI kit, no charting library.
No PHP framework. The download page is one HTML file with an APK in `downloads/`.

## Things a new developer should know before touching this

The API is the only thing that talks to MySQL. Clients never do.
`prisma migrate deploy` is the only migration path on the server; never `migrate reset`.
KYC is a manual admin decision today. Nothing auto-approves, by design.
The docs in `Database/` and the Prisma schema drift apart easily, trust the schema first.
