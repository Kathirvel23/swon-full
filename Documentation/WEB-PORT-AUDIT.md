# SWON — Mobile → Web Port Audit

Read-only audit. Nothing in `WorkBridge-Web` was modified.
Date: 2026-11-05

---

## 0. Headline

The website is **one design generation behind the app**. It still runs the original teal system
(`--primary: #0f766e`), while the app moved to navy + mint. Radii already match exactly, so the port
is mostly colour, type, money formatting, and missing states — not a rebuild.

`DESIGN-SPEC.md` v1.0 still declares `Mobile App/src/constants/theme.ts` as the source of truth while
documenting the old teal values. The spec text is stale even though its principle is right.

---

## 1. What changed in the app (the list to port)

### 1.1 Palette — complete replacement
| Role | Old (web today) | New (app) |
|---|---|---|
| Brand / primary | `#0f766e` teal | `#0F1E3D` navy |
| Primary dark | `#115e59` | `#0A162D` |
| Primary deep | `#0b4540` | `#0A162D` |
| Selected / light | `#ccfbf1` | `#E8FBF5` (accentTint) |
| Soft tint / tint-2 | `#effcf9` / `#e6f5f1` | `#F1FBF8` / `#E8FBF5` |
| Canvas | — | `#F3F6F9` |
| Accent | — | `#14B8A6` mint (fill only) |
| Accent ink | — | `#0F766E` (mint-family text/icons) |
| Border | — | `#E4E7EC` |
| Border strong | — | `#7E8A9C` |

**Hard rule:** white text on mint is `2.49:1` — mint is a **fill only**. Text on mint uses
`accentInk #0F766E`. Navy is the primary button background.

### 1.2 Typography
- Display face changed: Bricolage Grotesque → **Quicksand 700/600** (`--font-display` on web).
- Body stays **Manrope** (400/500/600/700/800).
- Type scale normalised to 8 steps: 10 / 12 / 13 / 14 / 16 / 18 / 22 / 28.
- Rule: hierarchy by weight + colour, not by inventing a new size per component.

### 1.3 Money display rule (functional, not cosmetic)
Approved rule: **preserve paise when they exist, never show fake decimals.**
`₹450` · `₹450.50` · `₹1,250.75` · `₹450` never `₹450.00`.
Implemented in the app with integer arithmetic (`% 100` + subtraction), never float division.

### 1.4 Terminology
"Bond" was retired from all user-facing copy — DB values and API fields untouched.
Now: `HIRED → "Hired"`, the queue is "Hiring management", copy says "hire", never "bond".

### 1.5 Rules carried across the app
- `borderStrong #7E8A9C` mandatory for input/control edges; `#E4E7EC` on canvas is only `1.14:1`.
- Empty states never appear while loading or after an error.
- Loading uses skeletons, not blank screens.
- Errors are retryable and say what failed.
- Status is one shared `StatusChip` component, not per-screen pills.
- Section headings are one shared component.
- Money rows are one shared component.
- Radii from one scale (already matches the web: 8/12/14/18/24/30).

### 1.6 Motion (mostly native — see §4)
- Tab switches fade 160ms instead of sliding; drill-down screens push from the right.
- Buttons scale to 0.98 on press alongside opacity.
- Glass sheen on navy headers; 3px mint rule on the dashboard hero.

---

## 2. What the website needs — by file

### 2.1 `public/assets/css/app.css`
1. **Replace the palette block.** Map `--primary*` to navy; add `--accent`, `--accent-ink`,
   `--canvas`, `--border`, `--border-strong`. Every existing `.btn-primary`, `.chip`, `.nav`
   rule keeps working — they read the tokens — but the values change.
2. **Swap `--font-display`** to Quicksand; load it (self-host or Google Fonts) with 600/700.
3. **Add `--border-strong`** and apply it to `input`, `select`, `textarea`, `.btn-outline`.
4. **Normalise font sizes** to the 8-step scale; remove ad-hoc sizes.
5. **Add missing state classes**: `.empty-state`, `.skeleton`, `.error-card` (no `.empty-state`
   or `.skeleton` class exists in `app.css` today — states are ad-hoc per view).

### 2.2 `app/helpers.php`
- **L89 `number_format($rupees, 0, '.', ',')`** — this *always* drops paise. Replace with an integer
  split that keeps paise only when non-zero. This is the single most important functional port.
- **L166 `'HIRED' => 'Bonded'`** → `'Hired'`.
- **L157** comment mentioning "Hiring → Bond" → update the wording.

### 2.3 `app/Services/MarketplaceService.php`
- **L81** `'Worker bonded to this opportunity.'` → `'Worker hired for this opportunity.'`.

### 2.4 `app/views/employer/dashboard.php`
- **L21** "…bond your Formation…" → hiring wording.

### 2.5 Views generally
- Replace any hand-rolled status pill with one shared partial.
- Add empty / loading / error states to list screens (jobs, workers, applications, payments).
- Ensure money renders through `helpers.php` only — no inline `₹` + `number_format` in views.

---

## 3. Rules that must carry over (not visual)

1. **Paise preservation** — the one rule with money consequences. Verify with `₹450`, `₹450.50`,
   `₹1,250.75` and negatives (`-₹50`).
2. **Terminology** — no "Bond" anywhere user-facing; identifiers unchanged.
3. **Contrast** — mint fill only; controls use `border-strong`; AA on every text pair.
4. **States** — every list has designed loading, empty-with-nothing, empty-because-no-results,
   and error-with-retry. No empty state while loading.
5. **Keyboard + focus** — visible focus ring on every control (spec already claims this; verify).
6. **Reduced motion** — `prefers-reduced-motion` must disable transitions (spec claims it; verify).
7. **Mobile 390px** — the web must remain usable at phone width, since workers arrive from the app.

---

## 4. What should NOT be ported

- **Tab fade / stack slide** — native navigation concepts. The web equivalent is a page load; no
  animation work is needed, and faking one would slow the site.
- **Press-scale 0.98** — a touch affordance. Web should use `:active` colour/edge change instead.
- **Glass sheen on every header** — the web hero already carries brand weight; sheen is a mobile
  treatment for small screens.
- **Native splash choreography** — not applicable.

---

## 5. Suggested order

1. Palette + font tokens (`app.css`) — one edit, changes every screen at once.
2. Money formatter (`helpers.php`) + its 4 verification cases.
3. Terminology sweep (`helpers.php`, `MarketplaceService.php`, `dashboard.php`, any view copy).
4. Border-strong on controls + focus states.
5. Empty / loading / error state partials, applied to the four list screens.
6. Update `DESIGN-SPEC.md` to v2 so it stops describing teal.

Items 1–3 are the ones with real user impact: 1 is the visible lag, 2 is money correctness,
3 is brand vocabulary. Items 4–6 are polish and robustness.
