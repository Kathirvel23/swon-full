# Report 8 — Implementation Gaps & Risks

Severity: **P0** launch-blocking · **P1** high (fix before scale) · **P2** medium · **P3** low/enhancement.
"Launch-blocking?" is judged for a production launch with real users, not for a demo.

## P0 — Launch-blocking

| # | Gap | What exists | What is missing | Impact | Dependencies | Blocking? |
|---|---|---|---|---|---|---|
| P0-1 | Real OTP SMS vendor | `DevSmsAdapter` logs a simulated send; MSG91 widget path is real | No SMS provider + DLT registration | Without MSG91 fully configured, real users cannot log in | MSG91 account, DLT, egress IP allow-list, `MSG91_AUTHKEY` | **Yes** (owner action, external) |
| P0-2 | Push notifications | Outbox + `PushToken` table + registration endpoint | Real push provider; mobile never registers a token (no `expo-notifications`) | Users miss offers/hire/payment alerts when app is closed — core to a marketplace | Expo push/FCM/APNs project; mobile token registration | **Yes** for a usable launch |
| P0-3 | Production deployment & first-run migrations | Local dev server verified; production API previously served an older build | Deploy current backend + run migrations + secrets + TLS | Users hit 404/old API | Host, DB, DNS (`api.swon.in`), secrets rotation | **Yes** |
| P0-4 | KYC document storage hardening | Local disk, private access, validated bytes | Object storage + per-file encryption at rest + retention/erasure | Sensitive ID images at rest unencrypted; DPDP exposure | S3-compatible bucket | **Yes** for compliance |

## P1 — High

| # | Gap | Now | Missing | Impact |
|---|---|---|---|---|
| P1-1 | Rate limits are per-process memory | OTP/KYC/refresh windows in maps | Redis/shared store | Multi-instance deploy silently weakens abuse protection |
| P1-2 | Complaint timeout sweep unscheduled | `complaints.sweepTimeouts()` exists, tested | A scheduler caller | Cases never auto-close on silence; holds linger |
| P1-3 | `quietHours` ignored | Stored and returned | Dispatcher enforcement | Users can be notified during quiet hours |
| P1-4 | No HTTP security headers | CORS allowlist + guards | `helmet` (CSP/HSTS/X-Frame) | Reduced defense-in-depth |
| P1-5 | Employer worker search absent | Per-job scored candidates only | Cross-job worker search/directory | Weaker employer acquisition/fulfilment vs competitors |
| P1-6 | Job editing not in the app | `PATCH /jobs/:id` exists | UI + client call | Employers cannot fix a posted job without cancel/repost |
| P1-7 | No account deletion / phone change | `closedAt`, `PHONE_CHANGE` placeholders | Endpoints + flows | No self-service lifecycle; compliance gap |
| P1-8 | Payment settlement manual & record-only | Reconciliation + ledger | Gateway/payouts/invoices | Operational load; no in-app money movement |

## P2 — Medium

| # | Gap | Now | Missing | Impact |
|---|---|---|---|---|
| P2-1 | No chat / direct messaging | Complaints thread + notifications | Real-time or async messaging | Weaker coordination between host and crew |
| P2-2 | No SOS / emergency | — | Panic flow with location | Field-worker safety gap |
| P2-3 | Email channel absent | Schema allows it | Provider + templates | No email receipts/notices |
| P2-4 | Tamil coverage below English | 549 vs 580 keys | Complete translation | Some strings fall back to English |
| P2-5 | Feed uses ScrollView, not virtualized | Full render | `FlatList`/`FlashList` | Large feeds could jank on low-end devices |
| P2-6 | `q` search uses LIKE | `contains` on title/description | Indexed full-text | Slow at scale; no fuzzy/relevance |
| P2-7 | No radius filter in worker feed | Per-item distance badge | Server-side radius | Users can't constrain discovery by distance |
| P2-8 | Employer `verificationStatus` unused | Column defaults UNVERIFIED | Any writer/reader beyond display | Dead field; verification semantics live in KYC only |
| P2-9 | Some seeded `platform_config` keys unconsumed | 12 rows seeded | Code reading e.g. `RATING_WINDOW_DAYS`, `GRACE_DAYS_CLOSE` | Config appears tunable but is inert |
| P2-10 | Admin analytics limited | Counters only | Time-series/exports | Weak operational insight |
| P2-11 | No iOS build verified | Android APK built | iOS build/sign/run | Platform coverage unknown |

## P3 — Low / enhancement

| # | Gap | Notes |
|---|---|---|
| P3-1 | No re-apply after withdrawal | Explicit V1 rule (`applications.service`) |
| P3-2 | No one-tap "replace worker" | Release + re-hire manually |
| P3-3 | `DocumentAccessLog` has no admin UI | Data exists; only in audit trail |
| P3-4 | `MatchLog` pool capped at 500 | Fine for launch scale; revisit |
| P3-5 | No CI workflow files in tree | `.github/workflows` absent though README references `ci.yml` |
| P3-6 | No a11y automated tests | 236 manual a11y props present |

## Risk themes

1. **External integrations are the real launch gate**, not code completeness: SMS/OTP, push, storage, deployment.
2. **Simulated channels can masquerade as working features** in demos — push/SMS must be labelled as simulated in any client-facing material until wired.
3. **Single-process assumptions** (rate limits, in-process sweeps/outbox drain) are safe now but must move to shared infra before horizontal scaling.
4. **Privacy/compliance depth** is strong for IDs but incomplete for documents/media and retention.
