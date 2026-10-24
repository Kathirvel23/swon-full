# SWON — Competitor-Readiness Brief

**Audit date:** 2026-10-22
**Scope:** Evidence-based readiness assessment of the current repository for a future SWON vs Ziggers comparison.
**Important:** No competitor product was researched for this brief. It assesses **SWON's readiness to be compared**, not Ziggers' capabilities. No claim about Ziggers appears here.

---

## 1. Bottom line

SWON is a **substantial, working product prototype** with a real backend, a coherent domain model, a role-gated mobile app, and an operational admin console. It is **not a production-ready marketplace** because money movement, notification delivery, OTP SMS, and several trust-and-safety paths are simulated or incomplete.

| Readiness level | Verdict |
|---|---|
| **Guided demo** | Ready. The core worker and employer journeys are implemented and typecheck cleanly. |
| **Internal pilot with seeded data and mock payments** | Ready with constraints. Must disclose that payments and messaging are simulated. |
| **Public launch / real-money operation** | Not ready. No real gateway, payout rail, SMS vendor, push vendor, or geofence enforcement. |
| **Feature-by-feature competitor comparison** | Ready for most workforce flows, **not** ready for payments, messaging, compliance, or scale claims. |

The single most important sentence for any external audience:

> SWON currently demonstrates the complete workflow in software; it does not yet move real money, send real messages, or verify physical presence.

---

## 2. What is genuinely built

These are source-verified and test-backed, not roadmap claims.

| Capability | Evidence | Why it matters competitively |
|---|---|---|
| Phone-first onboarding with worker/employer roles | `Backend/src/auth`; mobile `(auth)/*` | Low-friction entry for blue-collar users. |
| Worker profiles, skills, availability, photos | `/me`, `/me/skills`, `/me/availability`, `/me/photo` | Basic supply-side identity. |
| Employer organisation profiles | `/me/org` | Demand-side identity and job ownership. |
| KYC submission, document upload, admin review | `/kyc/*`, `/admin/kyc/*` | Trust gate before publishing/hiring. |
| Job creation, publish gates, discovery, detail | `/jobs/*`; 10 handlers | Core marketplace loop. |
| Applications, hiring, release, crew roster | `/applications/*`; 7 handlers | Core matching-to-hire loop. |
| QuickMatch ranked offers with expiry | `/quick-match/*`; 60 s sweep | Faster short-notice staffing. |
| Attendance with signed rotating QR tokens | `/attendance/*`, `/jobs/:id/attendance/token` | Time and attendance capture. |
| Earnings ledger, approval, manual settlement | `/earnings/*` | Payroll-adjacent workflow. |
| Double-blind ratings | `/ratings/*`; 48 h rule | Reputation without retaliation. |
| Complaints, sanctions, reinstatement | `/complaints/*`, `/admin/complaints` | Trust and safety operations. |
| In-app inbox and preferences | `/notifications/*`, `/me/notification-prefs` | Retention and transactional messaging. |
| Event staff assignment and incentives | `/jobs/:id/event-staff/*` | Adjacent event-staffing use case. |
| Admin console with eight operational pages | `Admin/src/App.tsx`, `pages.tsx` | Real operations tooling, not a mock dashboard. |
| Mock payment order/payout/refund lifecycle | `PaymentsPhase1.tsx`; mock adapter | Demonstrates the payment UX and state machine. |

**Scale of implementation:** 108 API handlers, 45 data models, 35 mobile screens, 276 passing backend unit tests, passing typechecks in all three apps.

---

## 3. What is simulated, partial, or missing

### 3.1 Simulated (works in software, no real-world effect)

| Area | What actually happens | Evidence |
|---|---|---|
| OTP SMS | `DevSmsAdapter` returns a development code; no SMS is sent. | `Backend/src/auth/auth.module.ts` |
| Payment checkout | Mock order state changes; no gateway call, no money. | `MockPaymentGateway`, `payments.module.ts:22-29` |
| Payouts | Mock payout/attempt records; no bank/UPI transfer. | `Payout`, `PayoutAttempt`, mock adapter |
| Refunds | Mock refund records. | `PaymentRefund`; admin refund route |
| Push notifications | Delivery row with `push-dev-sim`. | `dispatcher.service.ts:114-117` |
| SMS notifications | Delivery row with `sms-dev-sim`. | `dispatcher.service.ts:119-121` |

Production boot rejects `PAYMENT_PROVIDER=mock`, so this is not a configuration oversight; it is an explicit boundary (`configuration.ts:70-80`).

### 3.2 Partial

| Area | What works | What is missing or wrong |
|---|---|---|
| Bulk hiring | Per-row hire/reject/release with per-row results | Not atomic. Comment claims one transaction (`applications.service.ts:791`), but per-row cores open separate transactions (lines 822-829). Earlier rows commit on later failure; error text admits it. |
| Complaints | Filing, replies, admin decisions, sanctions | Mobile hardcodes `MEDIUM` severity; evidence URLs are always `null`; mobile sends no evidence; admins cannot view evidence. |
| Complaint timeout closure | `sweepTimeouts` implemented | No scheduler and no route invoke it. Only E2E calls it directly. |
| Welfare | Catalog and job tagging | No claims, redemption, budget, or benefit administration. |
| Ratings | Double-blind comments and aggregates | No scheduler to expire rating windows; no public reputation profile. |
| i18n | English/Tamil infrastructure | Mobile test fails on three missing Tamil keys. |
| Audit | Append-only admin audit trail | Responses include actor phone numbers (PII). |

### 3.3 Missing

| Area | Status | Consequence |
|---|---|---|
| Real payment gateway (UPI/card/netbanking) | NOT FOUND | Cannot take money. |
| Real worker payout rail | NOT FOUND | Cannot pay workers. |
| Invoices, receipts, GST | NOT FOUND | Not finance-ready. |
| Real SMS vendor for OTP | NOT FOUND (default path) | Cannot onboard real users at scale. |
| Real push vendor | NOT FOUND | No reliable re-engagement. |
| Geofence enforcement | NOT FOUND | Attendance can be marked remotely. |
| In-app QR scanner | NOT FOUND | Worker check-in does not use the displayed QR. |
| Chat / in-app messaging | NOT FOUND | No worker-employer conversation. |
| Saved jobs / alerts | NOT FOUND | Weak retention loop. |
| SOS / emergency | NOT FOUND | Trust gap for field work. |
| Multi-admin roles / separation of duties | NOT FOUND | Every admin has full power. |
| Multi-node scheduling | NOT FOUND | In-process sweeps duplicate across replicas. |
| Resumable uploads | NOT FOUND | Weak-network onboarding risk. |

---

## 4. Readiness scorecard by domain

Ratings are qualitative and evidence-based; no numeric maturity scores are implied.

| Domain | Demo | Pilot | Production | Rationale |
|---|---|---|---|---|
| Authentication | Yes | Yes, with MSG91 | No | Default OTP SMS is simulated; MSG91 path exists but unverified. |
| Worker onboarding | Yes | Yes | Partial | Profiles and KYC work; upload resilience missing. |
| Employer onboarding | Yes | Yes | Partial | Org profile and publish gates work. |
| Job marketplace | Yes | Yes | Yes, functionally | Core loop is implemented; scale/concurrency unproven. |
| Hiring | Yes | Yes | Partial | Bulk atomicity defect; no messaging. |
| QuickMatch | Yes | Yes | Partial | Works, but acceptance is not immediate hire and sweep is single-node. |
| Attendance | Yes | Yes | No | No geofence, no in-app scanner; location is audit-only. |
| Earnings | Yes | Yes | Partial | Ledger and approval work; settlement is record-only. |
| Payments | Demo only | No | No | Entire stack is mock; production boot blocks mock provider. |
| Ratings | Yes | Yes | Yes, functionally | 48 h double-blind implemented; expiry scheduling absent. |
| Complaints | Yes | Partial | No | Evidence path incomplete; timeout sweep unscheduled. |
| Notifications | Yes | Partial | No | Inbox works; push/SMS simulated. |
| Admin operations | Yes | Yes | Partial | Strong tooling; no separation of duties, audit PII. |
| Welfare | Partial | No | No | Taxonomy only. |
| Reporting/analytics | Partial | Partial | No | Admin stats exist; no export, cohort, or financial reporting. |
| Compliance/privacy | Unknown | No | No | Retention, consent withdrawal, export, and deletion flows not verified. |

---

## 5. Honest claims for a comparison

### Can be claimed today

- “End-to-end job discovery, application, hiring, attendance, and earnings workflow.”
- “Role-gated worker, employer, and admin experiences.”
- “KYC review with logged document access.”
- “Signed, rotating attendance tokens with employer approval and correction.”
- “QuickMatch short-notice offers with automatic expiry.”
- “Double-blind ratings to reduce retaliation.”
- “Operational admin console for KYC, users, jobs, complaints, payments oversight, config, and audit.”
- “276 backend unit tests passing; all three apps typecheck.”

### Must be qualified

- “Payments” → **mock payment lifecycle and record-only manual settlement**; no real money.
- “Notifications” → **in-app inbox is real; push and SMS are simulated**.
- “OTP login” → **works in simulation; real SMS requires MSG91 configuration**.
- “Attendance” → **QR token and approvals are real; geofence and in-app scanning are not**.
- “Complaints” → **case workflow works; evidence capture and viewing are incomplete**.
- “Bulk hiring” → **works per row, but is not atomic**.
- “Welfare” → **catalog/tagging only**.

### Cannot be claimed

- Real payments, payouts, refunds, or reconciliations.
- Real SMS or push delivery.
- GPS/geofence-verified attendance.
- Production scale, uptime, or multi-node safety.
- Regulatory compliance certification.
- Chat/messaging between workers and employers.
- Invoice/GST readiness.

---

## 6. Differentiators vs. table stakes (for the future comparison)

### Potential differentiators visible in source

1. **QuickMatch with expiring offers** — short-notice staffing is a first-class flow, not a generic job board.
2. **Signed rotating attendance tokens** — stronger than a static QR, even without geofence.
3. **Event staffing and incentives** — an adjacent segment most general marketplaces do not model.
4. **Double-blind ratings** — deliberate trust design.
5. **Operational admin depth** — KYC, sanctions, complaint cases, payment holds, config, audit in one console.
6. **Explicit mock/production boundary** — the system refuses to boot production with mock payments, which is unusually honest engineering.

### Table stakes gaps

1. Real payments and payouts.
2. Real OTP/SMS and push.
3. Chat.
4. Geofence or another credible presence proof.
5. Saved jobs/alerts.
6. invoices/receipts.
7. SOS.
8. Separation of admin duties.
9. Reporting/export.
10. Multi-node-safe scheduling.

---

## 7. Demo guidance

### Safe to demo live

- Worker login with simulated OTP (disclose simulation).
- Profile, KYC submission, admin KYC approval.
- Employer job creation, publish gate, worker discovery, apply.
- Employer queue, hire, crew roster.
- Attendance token display, check-in, approval, correction.
- Earnings approval and manual settlement record.
- QuickMatch offer and response.
- Ratings and complaint case movement.
- Admin dashboard, user sanctions, job moderation, config, audit.

### Demo only with explicit labeling

- Checkout, payout, refund, retry/fail — label as **mock payment lifecycle**.
- Push/SMS notifications — label as **simulated delivery records**.
- QR — label as **display-only; check-in is a button**.
- Bulk hire — avoid claiming atomicity.

### Do not demo as working

- Real money movement.
- Real SMS/push.
- Geofence verification.
- Complaint evidence viewing.
- Chat.
- Welfare claims.

---

## 8. Highest-value fixes before a competitor comparison

Ordered by credibility impact, not engineering effort.

1. **Make the payment boundary unmistakable in the UI.** Every mock screen should say “demo / no money moves.” The backend already enforces this; the UI must not imply otherwise.
2. **Fix or disclose bulk-decision atomicity.** Either wrap the bulk path in one transaction or rename the claim and surface partial results clearly.
3. **Wire complaint evidence end-to-end.** Upload ticket, mobile attachment, admin viewing. This is a visible trust gap.
4. **Schedule the complaint timeout sweep.** The logic exists but never runs.
5. **Remove actor phone numbers from audit responses.** Use public IDs.
6. **Fix the three missing Tamil keys.** A failing test undermines the “localized” claim.
7. **Decide the attendance story.** Either add in-app scanning/geofence or state plainly that attendance is token + approval based.
8. **Add real SMS/push or label every surface as simulated.** OTP is the first thing a reviewer will test.
9. **Separate admin duties or acknowledge the single-role model.**
10. **Document the production boundary.** Current README claims “0% complete,” which is as misleading as overclaiming.

---

## 9. Unverifiable in this audit

These items should not appear in a comparison until separately validated:

- Real MSG91 OTP delivery.
- Real payment authorization, capture, refund, and payout.
- Real push/SMS delivery.
- Production deployment, uptime, and scale.
- Multi-node scheduler behavior.
- Database migration and production data state.
- Device-level app behavior and store builds.
- End-to-end journeys (E2E suites were not run).
- Performance and concurrency under load.
- Legal/compliance readiness (DPDP, KYC retention, invoicing).

---

## 10. Final assessment

SWON's **product logic is ahead of its operations**. The domain model and workflows are coherent enough for a serious feature comparison, and the admin console is real. But the commercial claims must stop at the mock boundary. For a competitor comparison, present SWON as:

> A working, test-backed workforce marketplace prototype with verified core hiring, attendance, and trust workflows — and explicitly simulated payments and messaging.

That framing is defensible today. Claiming a live marketplace would not be.
