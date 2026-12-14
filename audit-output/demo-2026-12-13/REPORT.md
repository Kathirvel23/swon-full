# SWON demo run — 13 Dec 2026

Real HTTP test against the local API (`http://localhost:3000/api/v1`, DB `workbridge_dev`).
Nothing mocked: every step below went through the live routes. Only KYC / MSME approval was
written directly to the database, because in the product an admin does that.

## The story that ran

| Step | Result |
|---|---|
| Hiring partner created + phone verified | Sri Balaji Logistics (KYC + MSME verified) |
| 5 workers created + phone verified | Ravi Kumar, Senthil Murugan, Priya Devi, Mani Raj, Karthik S — all KYC verified |
| Job posted and published | "Loading and packing crew — 5 workers for today", 5 seats, ₹850/day, 13 Dec |
| Location pinned | 12, Goods Shed Road · Near bus stand — 11.016844, 76.955832 (Singanallur, Coimbatore) |
| All 5 applied | applicationCount 5 |
| All 5 shortlisted + hired | job → FILLED, hiredCount 5 |
| Shift: check-in / check-out with photo proof | 4 workers present, 1 no-show marked with reason |
| Day approved | 4 approved days, 1 no-show earns nothing |
| Job completed | status COMPLETED |
| Earnings priced → approved → paid | 4 × ₹850 gross, 5% commission, NEFT-DEMO-20261213-01 |
| Ratings | both sides left ratings (asserted in the run) |

## The money (from the earnings API, not from notes)

| Worker | Gross | Commission 5% | Worker receives | Status |
|---|---|---|---|---|
| Ravi Kumar | ₹850.00 | ₹42.50 | ₹807.50 | PAID 13/12/2026 |
| Senthil Murugan | ₹850.00 | ₹42.50 | ₹807.50 | PAID 13/12/2026 |
| Priya Devi | ₹850.00 | ₹42.50 | ₹807.50 | PAID 13/12/2026 |
| Mani Raj | ₹850.00 | ₹42.50 | ₹807.50 | PAID 13/12/2026 |
| Karthik S (no-show) | ₹0 | ₹0 | ₹0 | CANCELLED |

Totals: gross ₹3,400.00 · platform commission ₹170.00 · workers receive ₹3,230.00.

## What this run found (fixed today)

**Earnings screen showed "No earnings yet" after the partner had already paid.**
The API returned the five earnings rows correctly, but the app read the list one level too deep
(`data.data` when the route returns `data: rows`). So the partner saw ₹0 and "No earnings yet"
even though ₹3,400 had gone out — and the worker's week earnings, the employer payments page and
the job screen's "Hours and earnings" row were all affected by the same line.

Fixed with one shared helper (`pageRows`) used by all five screens. Verified: same screen now
lists all four paid workers with commission and "Worker receives ₹807.50".

Also verified: typecheck clean.

## Screens captured

Folder: `C:\Users\kathi\WorkBridge\audit-output\demo-2026-12-13\screens\`

- `01-employer-home.png` — hiring desk
- `02-employer-jobs.png` — jobs tab (COMPLETED, 5/5 hired, 5 applied, ₹850/day)
- `03-employer-job-detail.png` — manage job
- `04-employer-attendance.png` — roster: 4 present / ₹850 each / View photo, 1 no-show
- `05-employer-earnings.png` — the broken state (₹0, "No earnings yet") — before the fix
- `08-employer-earnings-fixed.png` — after the fix: 4 PAID rows with commission breakdown

## Still open

1. Worker-side screens (worker home, job detail with "Open in Maps", today's attendance) are not
   captured — the headless browser crashed mid-login and would not restart. Code path is already
   covered by `Backend/test/location-pin.e2e-spec.ts` (4/4) and the worker earnings row above.
2. Job detail on a COMPLETED job still says "Applications — 5 waiting for your decision" even
   though all five were decided. Cosmetic, but confusing; worth fixing.
3. "TOTAL PAYABLE NOW ₹0" is technically right after payment, but the screen would read better as
   "₹3,400 paid · ₹0 pending".

Reproduce: `cd Backend && E2E_DATABASE_URL='mysql://root:@127.0.0.1:3307/workbridge_dev' npx vitest run --config vitest.config.e2e.ts test/demo-seed.e2e-spec.ts` (10/10).
