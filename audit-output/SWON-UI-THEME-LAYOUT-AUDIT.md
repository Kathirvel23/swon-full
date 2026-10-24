# SWON — Current UI Theme & Layout Audit

**Audit date:** 2026-10-22
**Scope:** Mobile app (`Mobile App/src`), admin console (`Admin/src`), runtime assets, and the design documents that claim to describe them.
**Mode:** Read-only. No source, config, asset, or database changes.

---

## 1. Executive read

The current UI is **not one theme**. It is four visual languages:

| # | Visual language | Where it lives | Status |
|---|---|---|---|
| 1 | **Warm Teal / V3 “Vibrant & Dynamic”** | Mobile `constants/theme.ts` light palette | **Active everywhere** |
| 2 | **Slate/Mint dark palette** | Same file, `dark` object | **Defined but not wired** |
| 3 | **Admin Light** | `Admin/src/theme.ts` + `styles.css` | **Active, but drifted from mobile** |
| 4 | **Photographic / gradient hero exceptions** | Login, OTP, worker home, job detail, offers, QuickMatch detail | **Hard-coded per screen** |

The product reads as a warm, editorial, teal-branded mobile app with white cards, large rounded surfaces, photographic job cards, and heavy display typography. The admin console is a denser desktop SaaS interpretation of the same brand.

The biggest finding for a theme change is architectural:

> **There is no runtime theme system.** The mobile app has **1,356 direct `Colors.light.*` references across 56 files** and **zero `useColorScheme` / theme-provider code**. The dark palette is effectively a swatch library, not a shipped mode.

A token-value swap is cheap. A real theme system, dark mode, or brand overhaul is a refactor.

---

## 2. Theme inventory at a glance

| Property | Mobile — active light | Mobile — dormant dark | Admin — active light |
|---|---|---|---|
| Canvas | `#F6F3EC` warm cream | `#0F172A` slate-900 | `#F6F3EC` |
| Card | `#FFFFFF` | `#1E293B` | `#FFFFFF` |
| Ink | `#10201E` | `#F1F5F9` | `#10201E` |
| Muted | `#4F5F5C` | `#94A3B8` | `#4F5F5C` |
| Brand | `#0F766E` teal-700 | `#B9D4B5` mint | `#0F766E` |
| Deep brand | `#0B4540` | `#042F2E` | `#0B4540` |
| Soft tint | `#E6F5F1` | `#0A2E2B` | `#EFFCF9` |
| Border / line | `#E4DDD0` / `#ECE7DB` | `#334155` | `#E4DDD0` / `#EFEAE0` |
| Display face | Bricolage Grotesque 600/800 | same | Bricolage Grotesque, remote |
| Body face | Manrope 400/600/700/800 | same | Manrope, remote |
| Dark mode | No | Not selectable | No |
| Token source | `Mobile App/src/constants/theme.ts` | same | `Admin/src/theme.ts` + CSS variables |
| Status colors | Mobile map | Mobile map | Separate, different map |

Evidence: `Mobile App/src/constants/theme.ts:21-196`, `Admin/src/theme.ts:17-104`, `Admin/src/styles.css:9-71`.

---

## 3. Mobile active theme — “Warm Teal”

### 3.1 Palette

| Role | Value | Observed use |
|---|---|---|
| `background` | `#F6F3EC` | Every screen canvas |
| `card` | `#FFFFFF` | Cards, inputs, tab bar |
| `text` | `#10201E` | Primary copy |
| `textMuted` | `#4F5F5C` | Secondary copy, labels |
| `primary` | `#0F766E` | CTAs, active icons, links |
| `primaryDark` | `#115E59` | Active tab label, headings |
| `primaryDeep` | `#0B4540` | Hero gradients, dark surfaces |
| `primaryLight` | `#CCFBF1` | Active tab pill |
| `tint` | `#E6F5F1` | Soft teal blocks |
| `success` | `#15803D` | Paid / approved / money |
| `warning` | `#B45309` | Pending / attention |
| `danger` | `#B91C1C` | Errors / destructive |
| `info` | `#1D4ED8` | Informational states |
| `orange` | `#C2762B` | FlashMatch / warm accent |
| `amber` | `#B45309` | Warning / urgent |
| `yellow` | `#FDE047` | Highlights on dark |
| `coral` | `#B91C1C` | Urgent |
| `green` | `#15803D` | Money |
| `blue` | `#1D4ED8` | Today / info |
| `lavender` | `#6D5FA3` | Part-time accent (rarely used) |

The real visual weighting is teal + cream + neutral. Accent usage counts:

| Token | Usages | Token | Usages |
|---|---:|---|---:|
| `primary` | 109 | `orange` | 28 |
| `tint` | 57 | `amber` | 26 |
| `danger` | 57 | `primaryLight` | 23 |
| `success` | 46 | `yellow` | 22 |
| `primaryDark` | 43 | `green` | 19 |
| `primaryDeep` | 30 | `coral` | 10 |
| `warning` | 25 | `blue` | 10 |
| `info` | 8 | `lavender` | 3 |
| | | `sage` | 0 |

So the palette is **teal-first**, with semantic colors doing the functional work. Lavender/sage are effectively dead tokens.

### 3.2 Typography

| Role | Family | Weights loaded | Use |
|---|---|---|---|
| Display | **Bricolage Grotesque** | 600, 800 | Headers, money, big numbers |
| Body | **Manrope** | 400, 600, 700, 800 | Body, labels, buttons |
| Tamil | **Noto Sans Tamil** | 500, 700 | Tamil script |
| Devanagari | **Noto Sans Devanagari** | 500, 700 | Hindi/Marathi |

Loaded once in `Mobile App/src/app/_layout.tsx:51-62`.

Canonical type scale (`theme.ts:247-258`):

| Token | Size / line |
|---|---|
| caption | 12 / 16 |
| bodySm | 14 / 20 |
| body | 16 / 24 |
| titleSm | 18 / 24 |
| title | 22 / 28 |
| display | 30 / 36 |
| heroAmount | 34 / 40 |
| mega | 44 / 48 |

**Actual usage drift:** **232 inline `fontSize` declarations across 36 files**, with **32 distinct sizes**, including `9.5, 10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 16.5, 17.5` and `7px`. Only **9** declarations use `16px`. Most microcopy is `11.5–14px`.

This matters for the stated outdoor, low-literacy audience: the design comment says “min body 16 for readability outdoors,” but much of the interface is below that.

### 3.3 Shape, spacing, elevation, motion

| System | Values | Notes |
|---|---|---|
| Spacing | 2, 4, 8, 12, 16, 24, 32, 64 | 4dp grid, but screens frequently use 10, 14, 18, 20 |
| Radius | 8, 12, 14, 18, 24, 30, pill | Shared tokens are clean |
| Actual radius drift | **29 distinct numeric `borderRadius` values** | Includes 2, 3, 5, 9, 11, 13, 19, 22, 23, 25, 27, 29, 32, 36, 66, 86 |
| Elevation | card, lift, btn, barTop, pop, sheet | Soft, low-contrast shadows |
| Touch | `48dp` minimum | Applied to shared Button; not universal |
| Motion | 140 / 220 / 250 / 750 ms | Reanimated entrances, count-up, press scale |
| Max content width | 800 | `Screen` only |
| Tab bar height | 48 + safe area | Fixed, 5 equal columns |

### 3.4 Status language

The mobile status map covers 29 states (`theme.ts:59-92`). Status is not just color: `StatusChip` uses label + tone + derived pastel border (`components/ui.tsx:39-63`).

Important semantic pairings:

| Status | Mobile |
|---|---|
| OPEN | teal on soft teal |
| HIRING | amber on peach |
| FILLED | deep teal on mint |
| COMPLETED | blue |
| PAID / APPROVED | green |
| CANCELLED / NO_SHOW / SUSPENDED | red |
| DRAFT / WITHDRAWN | warm grey |

**Admin does not use the same map.** Example: mobile `OPEN` is teal (`#0F766E` on `#E6F5F1`); admin `OPEN` is green (`#15803D` on `#DCFCE7`). Mobile `DRAFT` is warm grey; admin `DRAFT` is slate. Same status can look different across surfaces.

---

## 4. Mobile dormant dark theme

Defined in `theme.ts:113-194`:

| Role | Value |
|---|---|
| background | `#0F172A` |
| card | `#1E293B` |
| text | `#F1F5F9` |
| muted | `#94A3B8` |
| primary | `#B9D4B5` (mint, not teal) |
| primaryDeep | `#042F2E` |
| tint | `#0A2E2B` |
| border | `#334155` |

The palette is coherent, but:

- There is **no provider, hook, context, or `useColorScheme`** anywhere in `Mobile App/src`. The only match is a comment saying it will be wired later (`theme.ts:12`).
- `Colors.dark.*` is referenced only **8 times**, in `attendance.tsx` (live status dot) and `design-kit.tsx` (swatch display).
- `statusColors(status, mode)` supports a mode argument, but all **34 call sites omit it**, defaulting to light.
- `app.json` sets `userInterfaceStyle: "automatic"`, and the root uses `<StatusBar style="auto" />` (`_layout.tsx:76`). On a device in dark mode, the OS may render light status-bar icons over the cream header. The app itself stays light. This is a concrete mismatch.

**Conclusion:** dark mode is designed, not shipped. Enabling it is not a token flip; it requires converting static styles to theme-aware styles.

---

## 5. Admin theme — “Admin Light”

The admin is intentionally light-only (`Admin/src/theme.ts:10`). It has the same brand families and a desktop shell, but its token values do **not** match mobile despite the file claiming “Every hex below matches the mobile `light` palette verbatim” (`theme.ts:14`).

### 5.1 Actual drift examples

| Token | Mobile | Admin | Visible effect |
|---|---|---|---|
| `tint` | `#E6F5F1` | `#EFFCF9` | Softer admin teal |
| `backgroundSelected` | `#E6F5F1` | `#EAE4D7` | Different selected states |
| `line` | `#ECE7DB` | `#EFEAE0` | Slightly different hairlines |
| `orange` | `#C2762B` | `#F97316` | More saturated admin accent |
| `amber` | `#B45309` | `#F59E0B` | Brighter admin warning |
| `coral` | `#B91C1C` | `#EF5B47` | Different urgent tone |
| `green` | `#15803D` | `#16A34A` | Different money tone |
| `blue` | `#1D4ED8` | `#2563EB` | Different info tone |
| `lavender` | `#6D5FA3` | `#8B7CF6` | Different part-time tone |
| `Elevation.btn` | forest `rgba(23,77,56,…)` | teal `rgba(15,118,110,…)` | Different CTA shadow |

Status maps also differ for `DRAFT`, `OPEN`, `APPLIED`, `WITHDRAWN`, `EXPIRED`, and others. This is not a cosmetic detail: operators and workers see different meanings for the same state.

### 5.2 Admin visual layout

| Property | Value |
|---|---|
| Shell | Fixed 244px deep-teal sidebar + fluid content |
| Sidebar | Sticky, 100vh, dark gradient, 8 nav items |
| Content | 26px / 30px padding, max 1200px |
| Page header | Full-width teal gradient block with wing motif, 24px radius |
| Cards | White, 1px hairline, 18px radius, soft shadow |
| Tables | Horizontally scrollable (`overflow-x:auto`) |
| Grids | `auto-fill minmax(150px,1fr)` stat cards; `auto-fit minmax(320px,1fr)` charts |
| Body text | 13.5px; labels 11.5px |
| Controls | 40px default, 34px compact |
| Responsive | **No breakpoints** except `prefers-reduced-motion` |
| Fonts | Remote Google Fonts (`Admin/index.html:11`) |

At tablet/mobile widths the fixed 244px sidebar consumes most of the viewport. The admin is a desktop console, not responsive.

---

## 6. The four visual sub-styles in mobile

### 6.1 Shared `Screen` — flat cream header
**28 route files** use `components/screen.tsx`. The header is:

- cream background (`Colors.light.background`), not the gradient the design doc specifies;
- 20px horizontal padding, 6px top, 12px bottom;
- 22px Bricolage title;
- optional 44px left/right slots;
- hairline bottom border;
- content in a `ScrollView`, 16px padding, 16px gap, max 800px.

Evidence: `screen.tsx:69-111`, `231-323`.

**Contradiction:** the component comment says “every screen opens on a brand-filled header block” (`screen.tsx:31-33`), and `UI_UX_DESIGN.md:58` specifies “gradient teal→deep block, white title, 24dp bottom radius, wing motif.” The actual shared header is flat cream. Only custom heroes use gradients.

### 6.2 Photographic auth — login
`(auth)/login.tsx` is a full-bleed photographic layout:

- `Login_BG.jpeg` covers the screen;
- gradient fades into the cream canvas;
- white wordmark at top;
- two-line display headline;
- white elevated card with phone field and primary CTA;
- keyboard avoidance and scroll-to-field behavior.

This is the most distinctive screen and the least token-driven. A palette change without replacing/retinting the photo will not fully change the first impression.

### 6.3 Deep teal transactional screens — OTP, offers, QuickMatch
These use `primaryDeep` as the root background and white/glass surfaces:

- OTP: deep teal gradient + card.
- Offers: deep teal root + translucent white panels + yellow/orange accents.
- QuickMatch detail: deep teal root + glass cards.

Evidence: `(auth)/otp.tsx:228-238`, `offers.tsx:259-341`, `employer/quickmatch/[publicId].tsx:186-216`.

These screens look like a **dark theme** even though the app has no dark mode. They are hard-coded exceptions.

### 6.4 Gradient dashboard heroes — worker home, employer home, job detail
- Worker home: custom full-bleed teal gradient hero, avatar/greeting, overlapping search pill, horizontal category rail, cards, manual `TabBar`.
- Employer home: shared `Screen`, but gradient “Workforce today” hero with seat counter and motif.
- Job detail: custom photo hero, floating back/favorite controls, sticky bottom CTA.

Evidence: `worker/index.tsx:385-460`, `employer/index.tsx:502-608`, `job/[publicId].tsx:220-516`.

**Result:** the header language is not shared. Flat cream, gradient teal, deep teal glass, and photography all coexist.

---

## 7. Mobile layout architecture

### 7.1 Navigation shell

| Layer | Implementation |
|---|---|
| Root | `Stack` with `headerShown:false` (`app/_layout.tsx:79`) |
| Auth group | `Stack` |
| Worker group | Role-gated `Stack` |
| Employer group | Role-gated `Stack` |
| Tabs | **A visual component**, not an Expo Router `Tabs` navigator |
| Tab items | 5 worker, 5 employer |
| Tab screens | 10 via `Screen tab=...` + worker home manually |
| Detail screens | Stack push, no tab bar |

Evidence: `app/_layout.tsx`, `worker/_layout.tsx`, `employer/_layout.tsx`, `components/TabBar.tsx:30-108`.

**Implication:** tabs do not preserve independent stacks or state. `router.navigate` switches routes inside one stack. This is a layout/navigation choice, not just styling.

### 7.2 Screen archetypes

| Archetype | Screens | Layout trait |
|---|---|---|
| **Auth** | login, OTP, role, auth profile | Photographic / deep teal / role cards |
| **Worker home** | `worker/index` | Custom gradient hero + vertical sections + horizontal rails + manual tab bar |
| **Dashboard tab** | employer home | Shared header + gradient hero + stat cards + tab bar |
| **Map-first discovery** | jobs | Shared header, `fullBleed`, Google Maps stage + draggable sheet |
| **List/feed** | applications, employer jobs, workers, queue, candidates | Shared `Screen` + stacked cards |
| **Detail with sticky CTA** | job detail | Custom photo hero + scroll + absolute bottom CTA |
| **Transactional** | attendance, earnings, payments, pay, payouts | Shared header + summary cards + CTA blocks |
| **Offers** | offers, quickmatch detail | Deep teal full-screen + glass cards |
| **Forms** | post job, profiles, KYC verify, prefs | Shared `Screen` + fields/cards |
| **Case/complaint** | complaints | Shared `Screen` + form + history |
| **Internal** | design-kit, dev | Component gallery / developer tools |

### 7.3 Layout inconsistencies found

1. **Seven screens bypass the shared shell** — login, OTP, role, worker home, job detail, offers, QuickMatch detail. Each rebuilds safe area, scroll, and header.
2. **Two header paddings** — shared header 20px; content 16px. Titles do not align with card edges.
3. **Header is not constrained to 800px.** On tablets/web, the title sits at the far-left 20px while content is centered at max 800px.
4. **`fullBleed` has no max width.** The jobs map stretches edge-to-edge on tablets while every other screen is capped.
5. **Tab bar is not a navigator.** Six primary worker sub-screens (applications, inbox, offers, payouts, complaints, verify) have no tab bar and rely on back navigation.
6. **No virtualized lists.** Zero `FlatList`, `SectionList`, or `FlashList` usage in the mobile app. All lists are `map()` inside `ScrollView`. This is fine for demos and risky for long queues/feeds.
7. **Keyboard avoidance is auth-only.** Only login and OTP use `KeyboardAvoidingView`. Post-job, profile, KYC, complaint, and preference forms rely on OS resize.
8. **Bottom safe area is inconsistent.** Shared `Screen` only pads top; tabbed screens get inset via `TabBar`; some detail screens handle inset manually, others use fixed 64px bottom padding.
9. **Dynamic type risk.** Header slots, tab glyphs (28px), chips, and fixed-height cards do not adapt to large text. Only login sets `maxFontSizeMultiplier`.

---

## 8. Admin layout detail

| Area | Layout |
|---|---|
| Login | Centered 440px card on cream canvas |
| Shell | 244px left rail + content |
| Header | Teal gradient block, wing motif, title + subtitle |
| Dashboard | Stat grid + queue tables + charts |
| KYC | 1/3 queue list + 2/3 detail with document figures |
| Users | Search + detail + sanctions/actions |
| Jobs | Moderation table with hide/restore |
| Complaints | Case list + detail + state actions |
| Payments | Summary cards + order/payout tables + Phase 1 controls |
| Config | Config cards + commission editor + match weights |
| Audit | Filterable append-only table |

The visual hierarchy is consistent: gradient page header → white cards → data tables. The layout is strong for 1280px+ desktop use and breaks below roughly 900px because the sidebar is fixed and there are no breakpoints.

---

## 9. Accessibility and contrast

Measured WCAG contrast:

| Pair | Ratio | Verdict |
|---|---:|---|
| Light text on canvas | 15.19:1 | Excellent |
| Light muted on canvas | 6.07:1 | AA |
| White on primary | 5.47:1 | AA |
| Warning chip fg/bg | 4.51:1 | Borderline AA |
| Danger chip fg/bg | 5.51:1 | AA |
| Dark text on dark canvas | 16.3:1 | Excellent |
| Dark muted on dark canvas | 6.96:1 | AA |
| Dark mint primary on dark canvas | 11.18:1 | Excellent |
| Mobile orange on white | 3.55:1 | **Fails AA normal text** |
| Mobile orange on canvas | 3.20:1 | **Fails AA normal text** |
| Mobile yellow on white | 1.32:1 | **Fails; only safe on dark** |
| Admin orange on white | 2.80:1 | **Fails AA normal text** |
| Admin amber on white | 2.15:1 | **Fails AA normal text** |

The main text/surface pairs are strong. The risk is accent-colored **small text** (orange kickers at 11.5px, yellow labels). Some are on deep teal where contrast is fine; others are on light surfaces where they are not.

Additional risks:

- Admin controls are 40px (34px compact), below the 44–48px touch guidance.
- Mobile dynamic type can clip fixed-height chips, tab glyphs, and 44px header slots.
- Status is never color-only in the mobile `StatusChip` (label is present); this is good.
- Focus-visible is defined in admin (`:focus-visible`), good.
- No theme/contrast tests exist.

---

## 10. Theme-change impact map

### If the goal is only “recolor the current design”

| Surface | Files to change | Risk |
|---|---|---|
| Mobile palette | `constants/theme.ts` light object | Low |
| Mobile gradients | same file | Low |
| Mobile one-off hex | 8 literals in 4 files | Low |
| Mobile one-off RGBA | 61 values in 10 files | Medium; mostly scrims/glass |
| Status maps | mobile + admin | Medium; semantic consistency |
| Admin palette | `Admin/src/theme.ts` + CSS `:root` | Low |
| Admin one-off CSS colors | 43 hex outside `:root` | Medium |
| Brand imagery | login photo, splash, app icons, logos | Asset work |

Because styles reference `Colors.light.*` statically, a token-value swap recolors the app after reload without touching screen files. This is the cheapest path.

### If the goal is “a real theme system” (light/dark/user-selectable)

| Requirement | Work |
|---|---|
| Theme provider/context | New |
| Convert static `StyleSheet.create` colors | **1,356 references / 56 files** |
| Status chips | Pass mode through **34 call sites** |
| Status bar / native appearance | Change `StatusBar style="auto"` strategy |
| Splash / app icon | Dark variants |
| Maps | Map style per mode |
| Sheets/toasts | Theme-aware surfaces |
| Tests | New contrast/token tests |

This is a refactor, not a palette edit.

### If the goal is a full rebrand

Add:

- new display/body font selection and loading;
- new radii/elevation language;
- new header/navigation pattern;
- asset shoot/retouch (login hero, job photos);
- admin visual refresh;
- design-token sync between mobile and admin.

The existing layout system can survive a rebrand, but the **type and radius drift must be cleaned first**, or the new theme will inherit 32 font sizes and 29 corner radii.

---

## 11. Priority findings for the theme change

| Priority | Finding | Why it matters |
|---|---|---|
| **P0** | No runtime theme system; 1,356 static light references | Any dark/user-selectable theme requires a refactor |
| **P0** | Mobile and admin token values drift | A “shared brand” change will produce two different brands |
| **P0** | Header language is inconsistent (flat cream vs gradient vs photo vs dark teal) | Theme change will expose, not fix, the split |
| **P1** | 232 font-size literals / 32 sizes | New type theme will look uneven |
| **P1** | 29 border-radius values | New shape language will look uneven |
| **P1** | Tab bar is visual only, not a navigator | Changing tab styling is safe; changing navigation is not |
| **P1** | Header not aligned to 800px content on large screens | Tablet/web polish issue |
| **P1** | No virtualized lists | Long lists will feel heavy as data grows |
| **P2** | Auth-only keyboard avoidance | Form usability on iOS |
| **P2** | Accent contrast failures on light surfaces | Accessibility |
| **P2** | Admin has no responsive breakpoints | Desktop-only console |
| **P2** | `global.css` references Spline Sans/Inter, not the loaded fonts | Web fallback mismatch |
| **P2** | Splash/icon/login assets are teal-mint while canvas is cream | Rebrand asset work |

---

## 12. Recommended sequence

1. **Decide the target**: token-only recolor, full light/dark theme system, or complete rebrand.
2. **Consolidate the source of truth first.** One palette/type/shape contract for mobile and admin. Today the admin file claims parity but does not have it.
3. **Do the token recolor before layout changes.** This gives a fast visual read of the new direction without destabilizing 35 screens.
4. **Then normalize type and radius.** Replace inline sizes with the canonical scale where it matters; do not attempt a blind codemod across every micro-label.
5. **Then unify headers and navigation chrome.** Pick one header language: flat cream, gradient, or photo. Apply it consistently to shared and custom screens.
6. **Treat dark mode as a separate project.** Do not promise it as part of a recolor.
7. **Refresh assets last**, once the palette is locked: splash, app icon background, login photography, brand marks, admin logo treatment.

---

## 13. Decisions needed before implementation

1. **Brand direction:** keep teal, or replace the primary hue entirely?
2. **Canvas:** keep warm cream `#F6F3EC`, move to white, or move to a dark-first surface?
3. **Scope:** mobile only, or mobile + admin together?
4. **Modes:** light only, or light + dark from day one?
5. **Typography:** keep Bricolage + Manrope, or change the type pairing?
6. **Header language:** flat editorial, gradient brand block, or photographic?
7. **Migration style:** token swap now, or theme-provider refactor first?

The current system is strong enough to restyle cheaply. It is not yet structured to support multiple live themes.
