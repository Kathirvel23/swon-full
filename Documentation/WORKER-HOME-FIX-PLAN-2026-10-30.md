# Worker home — fix plan (2026-10-30)

Screen: `Mobile App/src/app/worker/index.tsx` (1,077 lines)
Issues came from reading the file and its APIs; every item cites its evidence.

## Step 0 — data before pixels
The screen judges badly on an empty database. Before any visual work: seed one employer account and
three Coimbatore jobs (daily, hourly, multi-day) plus one approved earning, through the API, so the
rails, the counts and the week card all have real content. ~15 min, no code.

## Phase 1 — make the screen tell the truth (client only, ~half a day)

| # | Fix | Evidence | Work |
|---|---|---|---|
| 1.1 | **Category tiles must filter.** Pass `{ pathname: '/jobs', params: { category: c.name } }` from the home tiles, and make `jobs.tsx` read `category` from `useLocalSearchParams` and seed the filter hook (`explore-filters.tsx` already supports `category`). | home `onPress` line 395 passes no params; `jobs.tsx:210` only reads `q`; `explore-filters.tsx:252` already filters by category | 2 files, no backend |
| 1.2 | **Attribute money to the approval date, not the job end date**, and relabel the caption ("approved this week"). Fall back to `paidAt`, then `endsOn`, when a row has no approval stamp. | lines 276–296 bucket by `r.job.endsOn`; `EarningRow` already carries `approvedAt` / `paidAt` (`api/attendance.ts:90`) | 1 file, no backend |
| 1.3 | **Show distance on the cards** — the shared card already renders it. | `JobCard.distanceKm` (`api/jobs.ts:51`), rendered by `marketplace.tsx:321`; the home's photo card shows pay + area only (513–519) | 1 file |
| 1.4 | **Make "Recommended" mean something**: rank the loaded page by distance, then pay, then recency — or rename the section to "New near you" if you prefer no ranking. | line 267 is `jobs.slice(0, 8)` — raw feed order | 1 file, ~10 lines |

## Phase 2 — never leave a section silently empty (~half a day)

| # | Fix | Evidence |
|---|---|---|
| 2.1 | Per-section error + retry for earnings, offers and unread (compact AttentionBanner). Today only the feed has one. | feed 410–418; earnings/offers gated on `data != null` (456, 539) so a failure just hides the block |
| 2.2 | Delete the "Nearby" skeleton group — it advertises a section that no longer exists | 433–436, plus `en.worker.homeNearby` |
| 2.3 | Hide the profile strip once `pct >= 100` | 441–454 renders unconditionally |
| 2.4 | Pull-to-refresh on this screen first. It is a decision to make app-wide: 0 of 39 screens have `RefreshControl` today, so start here and schedule the rest. | `ScrollView` 307–311 has no `refreshControl` |

## Phase 3 — the visual pass (~1 day)

| # | Fix | Evidence |
|---|---|---|
| 3.1 | Delete dead styles (`listRow`, `rowTile`, `rowLabel`, `rowLabelDanger`, `rowPressed`, `profileRow`, `profileCol`, `profileBtns`, `railItem`) and rewrite the header comment, which still describes nearby cards, a profile card and shortcuts | 1022–1076, 41–53 |
| 3.2 | Category tiles: two-line labels or a 2-row grid — "Healthcare Support" and "Construction & Labour" both truncate today | `catLabel` numberOfLines={1}, width 62 (740–762) |
| 3.3 | Pick icons and photos by category **code**, not by substring of the name | `tileFor` 57–84, `photoSourceForCategory(name)` 476 |
| 3.4 | Put the decision facts on the card: dates, seats left, shift length | card body 502–520 has pay + area only |
| 3.5 | i18n the leftovers: day letters and three accessibility labels | 197, 218, 385, 394 |
| 3.6 | Replace the hero's third line ("Signed in as Worker") with something useful — ID-verified chip, or nothing | 348 |
| 3.7 | Empty-chart state: "No earnings yet" instead of seven 8px stubs | 199 |
| 3.8 | Decide section order — money sits below a horizontal rail, off-screen on arrival | order at 440–560 |

## Verification per phase
`npx tsc --noEmit` 0 · `npx expo lint` 0 · `npx jest` all green · then a static web export rendered at
390×844 and inspected as frames (see the `expo-android-builds` skill) — the phone build comes once at
the end, not per phase.

## Two decisions only the owner can make
1. **Phase 1.4** — rank "Recommended" (distance → pay → newest) or rename the section?
2. **Phase 3.8** — money card above the Recommended rail, or keep the current order?
