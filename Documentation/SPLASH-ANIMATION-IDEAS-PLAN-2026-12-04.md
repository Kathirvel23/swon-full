# Splash Animation Ideas — Exploration Plan

**Date:** 2026-12-04
**Scope:** Explore alternative entrance animations for the SWON splash screen.
**Status:** Phase 1 prototype built — all 8 concepts (plus the 3 existing) are now live as tabs in `splash-zoom-preview.html`. No app code changed yet.
**Files in play:**

| File | Role |
|------|------|
| `Mobile App/src/components/SplashScreen.tsx` | Shipped splash (React Native + Reanimated) |
| `Mobile App/splash-zoom-preview.html` | Side-by-side prototype harness (3 variants today) |
| `Mobile App/assets/brand/letters/{sw,o,n}.png` | Sliced wordmark used by both |

---

## 1. Where we are today

The shipped splash is the **"O takes a lap" zoom-in** (owner-picked 2026-10-30):

```
0.00s  O fades in small (scale 0.28)
0.50s  O punches past final size (scale 3.2)   ← "in front of you" beat
0.74s  O retreats into its slot; spin closes
1.10s  O lands in exact slot
1.26s  SW slides in from the left
1.76s  N lands from the right
1.90s  tagline settled
2.85s  overlay fade-out (MIN_VISIBLE_MS)
```

Hard constraints that any new idea must respect:

- **The brand IS the loader.** No spinner, no dot row. If the app is still booting at 2.1s, the O keeps turning slowly (4.4s/lap) until ready.
- **One idea per splash.** The current motion is deliberately a single move, not two beats.
- **Flat sliced PNGs.** `sw/o/n` are raster slices of the 1119×323 wordmark. No vector paths exist, so "draw-on stroke" or "morph" ideas need new art.
- **Brand colours only.** Field `#0A162D` (`Colors.light.primaryDeep`), mint `#A7F3D0` (`accentSoft`) as the single accent. No new hex values.
- **Reduced motion** jumps straight to the final lockup.
- **Do not delay routing** — the app boots underneath the overlay.
- **Timing budget.** Audit flagged 2.85s as too long on warm start; target total **≤ 2.4s**, entrance **≤ 1.4s**, exit **~200–320ms**.

The O is the only shape with rotational/loop potential (it is a ring), so almost every strong idea should give the O the lead role and let SW/N support it.

---

## 2. What "suitable" means for SWON

SWON is a work marketplace built on **trust, reliability and getting paid**. The splash should feel:

- **Confident and calm** — not playful, not techy for its own sake.
- **Inevitable** — the logo assembles as if it was always going to.
- **Premium but quiet** — one accent, one motion, no spectacle.
- **Fast** — a returning user should not feel made to wait for art.

Avoid: bouncing/elastic overshoot, glitch/RGB-split, confetti/particles, neon glow loops, typing-cursor gimmicks, and anything that reads like a game.

**Scoring rubric (1–5 each):**

| Criterion | Question |
|-----------|----------|
| Brand fit | Does it say trustworthy marketplace? |
| Clarity | Is the motion readable in one viewing? |
| Feasibility | Can Reanimated 4.5 do it cleanly (no new native deps)? |
| Cost | Artwork or new dependencies needed? (5 = cheap) |
| Longevity | Will it still feel current in 2 years? |
| Reduced-motion | Is the fallback trivially the final lockup? |

---

## 3. Animation concepts

Eight candidates, ordered from safest to most experimental. Each is a complete entrance; the existing exit (field fades, lockup grows 1.04) and tagline are reused so variants are comparable.

### A. Zoom-out *(already prototyped)* — "the camera pulls back"
- **Story:** The O starts huge (3.8×), already turning, holds for the first third, then shrinks into its slot as the rest of the word assembles.
- **Feeling:** Cinematic, immediate, "you are inside the brand".
- **Timing:** ~1.1s entrance.
- **Tech:** Same as shipped — scale + rotate, already proven in the preview.
- **Fit:** 4 · **Cost:** 5 · **Risk:** low. Reuses all current code; only numbers change.

### B. Light-sweep reveal — "the mint blade"
- **Story:** The lockup is already in place but dark. A soft mint gradient band sweeps left→right across it; each letter brightens as the band passes; the O completes a half-lap behind the band.
- **Feeling:** Premium, editorial, calm. Reads as "being revealed" rather than "arriving".
- **Timing:** ~1.0s sweep, then settle.
- **Tech:** A gradient `View` translated across a letter `overflow: hidden` container, or per-letter opacity interpolated off one shared value. `expo-linear-gradient` is already installed. No masking library needed if we clip with animated width/translate.
- **Fit:** 5 · **Cost:** 4 · **Risk:** low. Strongest "quiet premium" candidate.

### C. Iris / ring-expand — "the O opens"
- **Story:** The O sits small in the centre; its ring expands outward into a thin mint circle that grows to fill the screen, and the full lockup is revealed inside the opening circle as it fades.
- **Feeling:** Aperture/dawn — optimistic, "opening up to work".
- **Timing:** ~1.2s.
- **Tech:** Animated SVG circle radius (`react-native-svg` installed) plus an `overflow: hidden` circular clip, or a scaled ring image. Medium complexity; must be careful the clip does not cost frames.
- **Fit:** 5 · **Cost:** 3 · **Risk:** medium (clip performance on low-end Android).

### D. Orbit-lock — "the O finds its place"
- **Story:** The O orbits a small radius around screen centre while spinning, SW and N slide in beneath it, then the O spirals inward and drops into the slot exactly as the orbit decays.
- **Feeling:** Purposeful, "everything falls into place" — fits a jobs marketplace.
- **Timing:** ~1.2s.
- **Tech:** Polar offset (translate + rotate) on two axes, or a single transform sequence. Reanimated handles it; needs careful easing so the landing does not wobble.
- **Fit:** 4 · **Cost:** 3 · **Risk:** medium (can look toy-like if the orbit is too wide).

### E. Depth dolly — "three planes converge"
- **Story:** SW, O and N start at different scales/opacities (SW far left-back, N far right-back) and converge to the lockup on a shallow dolly; O does one slow turn.
- **Feeling:** Dimensional, modern, "pieces coming together".
- **Timing:** ~1.1s.
- **Tech:** Per-letter scale + translate + opacity. Native blur is not available cheaply, so depth is faked with scale/opacity. Low risk.
- **Fit:** 4 · **Cost:** 5 · **Risk:** low.

### F. Magnetic assembly — "spring snap"
- **Story:** Letters start slightly separated and snap together with a damped spring (small overshoot only), O rotating into alignment.
- **Feeling:** Energetic, tactile.
- **Timing:** ~0.9s.
- **Tech:** `withSpring` on translate/scale. Cheapest to build.
- **Fit:** 3 · **Cost:** 5 · **Risk:** low but easy to make it feel "bouncy app", which is off-brand.

### G. Shutter / panel wipe — "two doors part"
- **Story:** Two `#0A162D` panels covering the screen part vertically (or diagonally) to reveal the already-composed lockup; O does a subtle turn.
- **Feeling:** Crisp, structural, product-like.
- **Timing:** ~0.8s.
- **Tech:** Two animated `View`s sliding apart. Trivial.
- **Fit:** 3 · **Cost:** 5 · **Risk:** low, but generic — many apps do this.

### H. Liquid morph — "the O becomes the word"
- **Story:** The O is a blob that stretches and splits into SW/O/N.
- **Feeling:** Playful, high-craft.
- **Timing:** ~1.4s.
- **Tech:** Needs vector art (Lottie or SVG path interpolation). No vector source exists; would require redrawing the wordmark. New dependency and asset pipeline.
- **Fit:** 3 · **Cost:** 1 · **Risk:** high. Not recommended for this round.

### Considered and rejected
- **Countdown/progress arc** — the keep-alive O already communicates loading; a progress ring would add a second, competing signal.
- **Glitch / RGB split** — wrong tone for trust.
- **Confetti / sparkles / particles** — reads as celebration, not arrival.
- **Typewriter cursor** — gimmicky and slower than the current reveal.

---

## 4. Shortlist to prototype

Prototype **four** so the comparison is fair and the current design remains the control:

| Slot | Variant | Why |
|------|---------|-----|
| Control | **A. Zoom-out** | Already built; establishes the baseline |
| 1 | **B. Light-sweep** | Best quiet-premium fit, no new deps |
| 2 | **C. Iris** | Strong brand metaphor, tests SVG clip perf |
| 3 | **D. Orbit-lock** | Best "falls into place" story for a jobs marketplace |

Keep **E. Depth dolly** and **F. Magnetic** as fall-backs if the top three feel too similar in review.

---

## 5. Execution plan

### Phase 0 — Lock the brief (½ day)
- Confirm the hard constraints in §1 with the owner.
- Agree the scoring rubric in §2 and the timing budget (entrance ≤1.4s, total ≤2.4s).
- Decide whether the shipped zoom-in stays the control or is retired.

### Phase 1 — Build the comparison harness (1–2 days)
- Extend `splash-zoom-preview.html` with tabs for **Light-sweep**, **Iris** and **Orbit-lock** alongside the existing Zoom-out / Zoom-in / Current.
- Reuse the existing shared tail (letters, tagline, exit) so only the entrance differs.
- Add frame capture via `window.seek(ms)` (already supported) and export a contact sheet of key frames per variant.
- Each variant must have: 0 / 25 / 50 / 75 / 100% stills, a scrub slider, and a slow-motion toggle.

### Phase 2 — Review and choose (½ day)
- Review all four at full speed and scrubbed, on a desktop preview **and** a real phone.
- Score each against the rubric; pick one primary and one fall-back.
- Record the decision and the reasoning in this document.

### Phase 3 — Implement in the app (1–2 days)
- Port the chosen entrance into `SplashScreen.tsx` using Reanimated shared values, keeping the existing exit, glow, tagline, keep-alive orbit and reduced-motion path.
- Re-time to the budget: entrance ≤1.4s, `MIN_VISIBLE_MS` reduced from 2850 toward **2200–2400ms** on warm start.
- Do not introduce new native dependencies unless the chosen concept requires it (only Iris is a maybe).
- Add a short doc comment at the top of the component describing the new timeline, as the current file does.

### Phase 4 — QA and handoff (1 day)
- `npx tsc --noEmit`, `npx expo lint`, Jest suite green.
- Device checks: cold start, warm start, slow boot (keep-alive O), reduced motion, no white flash, hand-off to login.
- Update `Documentation/DESIGN-AUDIT-2026-10-31.md` / splash notes with the final timing.
- Capture before/after frames for the repo.

---

## 6. Technical notes per shortlisted concept

**Light-sweep (B)**
- One shared value `sweep` drives a translated gradient band.
- Letters sit in `overflow: 'hidden'` slots; brightness = opacity interpolated from distance to the band.
- Avoid `MaskedView` — not in `package.json`; clipping + gradient is enough.
- Reduced motion: skip the sweep, show lockup.

**Iris (C)**
- `react-native-svg` is installed. Animate a `<Circle>` radius and a circular clip.
- Watch for Android clip cost; if frames drop, fall back to a scaled ring + fade rather than true clipping.
- Reduced motion: final lockup.

**Orbit-lock (D)**
- Compose orbit rotation and radius decay into one transform; land with the same `EASE_OUT` used by the row shift.
- Keep orbit radius small (≈24–40px) so it reads as intent, not a merry-go-round.
- The keep-alive loader must continue from the landed state (same as today).

---

## 7. Recommendation

If the goal is **"nicer but still clearly SWON"**, the shortlist order is:

1. **Light-sweep** — best balance of premium feel, brand fit, and near-zero technical risk.
2. **Iris** — strongest concept, slightly higher risk; the O becomes a doorway to the product.
3. **Orbit-lock** — best narrative fit for a marketplace, but the easiest to overdo.
4. **Zoom-out** — keep as control, not necessarily as the winner.

Do **not** pursue liquid morph or draw-on without commissioning vector art first.

---

## 8. Decisions to confirm before Phase 1

- [ ] Is retiring the current zoom-in acceptable, or must it stay as a fall-back?
- [ ] Is 2.2–2.4s the agreed warm-start ceiling?
- [ ] Can we add a prototype-only dependency if Iris needs it, or must it stay dependency-free?
- [ ] Who signs off the final pick (and on which device)?
