# Competitor analysis — Ziggers (ziggers.in) vs SWON
Date: 2026-11-30 · Method: live site crawl, Play Store listing, legal/terms, and SWON source code (Backend/prisma/schema.prisma, src modules, Mobile App/src/app routes).

Note: the URL given was `zyggers.in`. That domain does not exist (DNS NXDOMAIN on 8.8.8.8).
The actual competitor is **ziggers.in** (www.ziggers.in). Run by Unfounded.in, Chennai jurisdiction.

---

## 1. Who Ziggers is

- Positioning: "India's operating system for on-ground gig work." On-demand temp staffing + gig jobs.
- Operator: Unfounded, Inc / Unfounded.in. Footer: "© 2026 Ziggers Limited — An Unfounded Company".
- Contact published: 94990 08993 (Chennai mobile), WhatsApp, GST invoicing for bulk staffing.
- Live cities claimed (8): Chennai (HQ), Coimbatore, Madurai, Bangalore, Hyderabad, Mumbai, Delhi, Pune.
- Languages: English, Tamil, Hindi (site has real Tamil landing pages + Tamil blog posts).
- App: Google Play, 10K+ downloads, 3.5 stars, 45 reviews, updated 3 Nov 2026.
- Pricing: no public plan/commission page. Fees "disclosed before you confirm a transaction"; bulk staffing quoted by phone.

## 2. Ziggers feature list (as published)

Worker side
- Browse gigs near me (geolocation), filter by city / role / date / pay band / radius (10 km, 25 km).
- 11 categories: Catering, Pamphlet/Flyer, Packers, Driver, Cleaning, MC/Host, Coordinator, Stall Work, Construction, Volunteers, Performers (+ acting drivers, delivery, survey enumerators, brand promoters).
- One-tap apply, no CV/resume.
- Exact pay shown up front; same-day UPI payout on approval.
- GPS check-in at venue ("no phone calls").
- Upload proof of work → employer approves → money releases.
- Rating + work history that improves future job access.
- KYC: biometric Aadhaar, address verification, bank account check ("100% KYC").
- English / Tamil / Hindi.

Employer side
- Post a requirement in ~2 minutes: headcount, shift, location, pay.
- Pre-fund into escrow (Razorpay) before the gig starts — funds released only on verified completion.
- Matched, background-verified workers near the venue.
- "Manager Sign In" web portal for site managers.
- Dashboard: watch workforce live on a map as they check in.
- Approve geofenced proof-of-work photos before money releases.
- 10-minute automated backfill: if a worker drops, a trained replacement is dispatched.
- Headcount scale 5–50+, ops desk for roster coordination + GST invoicing.

Trust / legal mechanics
- Escrow-based prepaid model; worker paid only after verified completion.
- Disputes: employer may raise within 24 hours; Ziggers acts as neutral facilitator, decision final; refunds 7–10 business days.
- GPS anti-spoofing clause: spoofing/VPN = termination + forfeiture of earned pay.
- Two-way ratings; moderate reviews; ratings "directly affect visibility and access to gigs".
- Third-party stack named: Razorpay, Google Maps, Auth0.

Growth engine (this is their real moat)
- SEO: city pages (jobs-in-coimbatore, jobs-in-madurai), role pages (catering staff in Chennai/Coimbatore/Madurai), hire-intent pages (hire event staff, hire brand promoters, hire acting drivers), Tamil-language pages and Tamil blog posts, "residential area x role" variants.
- Content: blog on part-time job safety, pamphlet pay and routes, "gig work problems in India 2026".
- Community Partner program: WhatsApp/Telegram group admins earn ₹20 per referral signup + ₹20 per 5 completed gigs, with an on-site earnings calculator.
- Influencer/UGC creator program with an earnings calculator.
- Startup-directory presence (Product Hunt, F6S, etc.), social links, "ride with us", careers page, team page.

## 3. Verified reality check on Ziggers

- Live supply is thin. On 2026-11-30 the public /work feed showed **4 open gig jobs in total**, all Chennai: 3 × "BIG BLASH LEAGUE T20" (Chepauk stadium, 12 Dec 2026, ₹450/₹450/₹500) + 1 × "smart phone camera handlers" (Pallavaram, 30 Nov 2026, ₹500). Coimbatore and Madurai — their own SEO target cities — show **zero** listings.
- Numbers contradict themselves: home page claims "8,000+ users (as of Oct 2026)"; app-store copy claims "50,000+ active gig workers" and "15-minute matching". 10K+ installs / 45 reviews is the only hard number.
- Review of 18 Nov 2026: "they showed high-paying gigs, but I couldn't even apply because of technical errors … now they're only showing jobs that pay ₹500–₹600 for 12 hours."
- Every trust feature (live map, 10-min backfill, escrow) is described in marketing + terms but cannot be verified without an account; treat as claims, not proven.

## 4. SWON feature inventory (verified in code)

Worker app (`Mobile App/src/app`): OTP login, role pick, profile + skills, job browse/detail, applications, Quick Match offers, availability/prefs, geofenced check-in/out attendance, earnings, payouts, ratings, complaints, inbox + notification prefs, verification/KYC upload, English/Hindi/Tamil strings.

Employer app: post job, Quick Hire, Quick Match + candidate queue, worker list, employer verification, per-job attendance, payments + pay screens, earnings, job management.

Backend (`Backend/src/**`, 55 Prisma models): auth/session/OTP, profiles, employer verification, KYC + consent + document access log, jobs/categories/skills/areas/welfare, work days, crews, staff assignment, applications, quick-match offers, attendance (lat/lng, check source, replay guard), earnings, payments + webhooks + refunds with retry, payouts + payout jobs + day totals, **double-entry ledger** (entries, events, integrity runs, adjustments), financial periods, provider settlements + reconciliation, matching engine (haversine radius, match log), ratings, complaints + complaint events, sanctions, notifications outbox/delivery/prefs, SMS log, audit log, ops alerts + run locks.

Admin console: finance ops, payments phase 1, finance phase 2, commission card, charts, dialogs/toasts.

## 5. What they have that we do not

| # | Their feature | Our status | Why it matters |
|---|---|---|---|
| 1 | Public app on Play Store, 10K+ installs, 45 reviews, 3.5★ | APK-only download page, no store listing | Store presence is the acquisition channel + social proof |
| 2 | SEO demand engine: city × role × hire-intent pages, Tamil pages, blog | One APK landing page | They get free inbound employers/workers; we pay for every user |
| 3 | 11 gig categories (drivers, cleaning, packers, construction, MC/host, stall work, performers) | Catering/event-led temp work | Wider TAM per city, more return visits |
| 4 | Worker uploads proof-of-work photos; employer approves before release | No proof-photo gate (attendance only; "proof" exists only in KYC) | This is the trust loop that makes escrow believable to both sides |
| 5 | Live map tracking of checked-in workers | Lat/lng captured at check-in only, no live map | Employer-side reassurance during the shift |
| 6 | 10-minute auto-backfill replacement on drop-out | Quick Hire/Quick Match offers, no timed auto-backfill | Their headline promise against no-shows |
| 7 | Instant same-day UPI payout on approval | Payout batches / day totals (batch, not instant) | Pay speed is the #1 worker hook |
| 8 | Community Partner + influencer referral programs with earnings calculators | None | Cheapest distribution in this market |
| 9 | "Manager Sign In" client web portal | Employer flow lives in the app; admin is internal-only | Site managers at venues are not the account owner |
| 10 | Zero-CV, one-tap apply, ₹ pay on the card | Present but buried in a compliance-heavy flow | Their UX is simpler at the top of the funnel |
| 11 | Tamil + Hindi live and marketed | Strings exist (en/hi/ta), not shipped | Same capability, no public proof |
| 12 | Bilingual blog + guides (SEO content moat) | No public content | Compounds; costs nothing to copy |

## 6. What we have that they do not

| # | SWON capability | Evidence |
|---|---|---|
| 1 | Double-entry ledger with integrity runs, adjustments, financial periods | `LedgerEntry`, `LedgerEvent`, `LedgerIntegrityRun`, `FinancialAdjustment`, `FinancialPeriod` |
| 2 | Payout operations: payout jobs, attempts, day totals, provider settlements, reconciliation | `Payout`, `PayoutAttempt`, `PayoutJob`, `PayoutDayTotal`, `ProviderSettlement*`, `src/reconciliation` |
| 3 | Refunds with retry + webhook idempotency + audit | `PaymentRefund`, `PaymentRefundAttempt`, `PaymentWebhookEvent`, `IdempotencyKey` |
| 4 | DPDP-grade consent: KYC consent records, document-access audit log | `KycConsent`, `DocumentAccessLog`, `AuditLog` |
| 5 | Worker welfare/benefits attached to jobs | `WelfareItem`, `JobWelfare` |
| 6 | Multi-day jobs, crews, multi-worker assignments | `JobWorkDay`, `CrewMember`, `JobStaffAssignment` |
| 7 | Enforcement layer: sanctions + reliability, not just star ratings | `Sanction`, `MatchLog`, ratings module |
| 8 | Structured grievance engine with SLA events | `Complaint`, `ComplaintEvent` |
| 9 | Offer-based dispatch (expiring Quick Match offers, availability slots, radius matching) | `QuickMatchOffer`, `AvailabilitySlot`, `matching/matching.domain.ts` |
| 10 | Employer verification as its own workflow | `EmployerVerification`, `employer-verification.controller.ts` |
| 11 | Notification delivery tracking (outbox, per-channel prefs, SMS log) | `NotificationOutbox`, `NotificationDelivery`, `NotificationPref`, `SmsLog` |
| 12 | Ops-grade safety: alerting, run locks, audit trail | `OpsAlert`, `OpsRunLock`, `AuditLog` |

## 7. Honest verdict

- Feature depth: SWON wins clearly. Their public surface is a well-marketed CRUD marketplace; ours is a financial-grade operations platform.
- Market position: Ziggers wins today. They are live, installable, indexed in 8 cities and 3 languages, and have a referral engine running. We have code that no user can install from a store.
- Their weakness is supply, not software: 4 live gigs, all in one city, and Coimbatore/Madurai — the two Tamil Nadu cities they advertise hardest — show nothing. Our home market (Coimbatore + Tiruppur) is unserved by them right now.
- Risk to us: if they open Coimbatore supply before we launch, we lose the only market where we have a head start.

## 8. What to copy (2 options, ranked)

1. **Copy the demand engine, not the app** — auto-generate city × role pages and Tamil versions from our own job categories, plus 4–6 plain guides ("catering shift pay in Coimbatore"). Cheap, no product risk, and it starts working before we have an app-store listing. *This is the one I would pick.*
2. **Ship the trust loop: proof-photo approval → same-day payout** — one narrow feature pair that lets us say "photo approves the pay, money the same day". Higher engineering cost, but it is the exact hook their workers respond to.

Skip: their 10-minute backfill and live map are expensive to build and currently unproven at their scale (4 jobs). Do not chase them.
