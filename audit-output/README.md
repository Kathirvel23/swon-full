# SWON — Product Feature Audit & Capability Inventory

**Audit date:** 2026-10-19
**Scope:** Whole repository (`WorkBridge/`) — Worker + Employer mobile app, NestJS backend, Prisma schema, Admin web console, shared contracts, tests, configuration.
**Method:** Direct source inspection (read-only). No project files were modified; this folder (`audit-output/`) is the only addition.
**Product name:** SWON. Repo folder `WorkBridge/` and package prefix `workbridge-*` are legacy identifiers, not branding (`README.md`).

---

## Report index

| # | Report | Contents |
|---|--------|----------|
| 1 | [01-executive-summary.md](01-executive-summary.md) | What SWON is, readiness, top 10 strengths / limitations |
| 2 | [02-architecture.md](02-architecture.md) | Stack, modules, data model, deployment |
| 3a | [03-feature-matrix.md](03-feature-matrix.md) | Master feature table — Category A (Auth) |
| 3b | [03-feature-matrix-b.md](03-feature-matrix-b.md) | Categories B–C (KYC, Worker) |
| 3c | [03-feature-matrix-c.md](03-feature-matrix-c.md) | Category D (Employer) |
| 3d | [03-feature-matrix-d.md](03-feature-matrix-d.md) | Categories E–J (Search, Payments, Comms, Admin, Security, UX) |
| 4 | [04-screens-navigation.md](04-screens-navigation.md) | Mobile routes + admin pages inventory |
| 5 | [05-api-inventory.md](05-api-inventory.md) | Every endpoint, method, role, logic, tables |
| 6 | [06-business-rules.md](06-business-rules.md) | Gates, state machines, limits, permissions |
| 7 | [07-journeys.md](07-journeys.md) | Five end-to-end user journeys traced |
| 8 | [08-gaps-risks.md](08-gaps-risks.md) | Implementation gaps + severity |
| 9 | [09-testing-evidence.md](09-testing-evidence.md) | Tests actually run in this audit |
| 10 | [10-competitor-readiness.md](10-competitor-readiness.md) | Capability groups + evidence needed for comparison |
| 11 | [11-open-questions.md](11-open-questions.md) | Findings needing owner clarification + evidence file list |

---

## Status taxonomy used throughout

- **Implemented & Verified** — code exists and this audit found test/execution evidence.
- **Implemented, Not Runtime-Verified** — code complete; no execution evidence in this audit.
- **Partially Implemented** — core exists, important parts missing.
- **UI Only / Mocked** — screen exists; backend absent or simulated.
- **Planned / Placeholder** — references only (schema field, enum value, TODO).
- **Not Found** — no implementation found.
- **Blocked / Unknown** — insufficient evidence.

> A screen, button, table, or route alone was never treated as proof a feature works.

## Evidence conventions

- Paths are relative to the repository root.
- Line numbers are from the files as inspected on 2026-10-19.
- No secret values, keys, tokens, OTPs, or personal data are reproduced in this audit.
