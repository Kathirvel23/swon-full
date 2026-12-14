"""Slice the SWON wordmark into the pieces the splash animation needs.

The launch animation reveals the wordmark as three parts — SW, O, N — with the
O spinning first and the letters sliding in around it. The artwork is a single
flat PNG (letters baked together), so it is cut here once and the component
positions the pieces at the exact proportions of the original lockup.

Every slice keeps the FULL canvas height (323px) so vertical alignment — the O
mark is taller than the cap height, it reaches 40..284 while the letters sit
56..276 — is inherited from the artwork instead of being re-derived.

Run from `Mobile App/`:
    python scripts/slice-wordmark.py

It prints the metrics to paste into `src/components/SplashScreen.tsx`
(LOCKUP constants). Re-run if the artwork changes.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "brand" / "swon-wordmark-light.png"
OUT = ROOT / "assets" / "brand" / "letters"

INK = 8  # alpha above this counts as ink (PNG is anti-aliased)


def main() -> None:
    im = Image.open(SRC).convert("RGBA")
    w, h = im.size
    alpha = im.getchannel("A")
    px = alpha.load()

    cols = [any(px[x, y] > INK for y in range(h)) for x in range(w)]
    runs: list[tuple[int, int]] = []
    start = None
    for x, has_ink in enumerate(cols):
        if has_ink and start is None:
            start = x
        elif not has_ink and start is not None:
            runs.append((start, x - 1))
            start = None
    if start is not None:
        runs.append((start, w - 1))

    # Runs smaller than 4px are stray anti-aliasing specks, not letters.
    runs = [r for r in runs if r[1] - r[0] + 1 >= 4]
    if len(runs) != 3:
        raise SystemExit(f"expected SW | O | N, found {len(runs)} runs: {runs}")
    (sw_a, sw_b), (o_a, o_b), (n_a, n_b) = runs

    left, right = sw_a, n_b + 1
    # The O is cut tight to its own ink so it can spin about the glyph's centre;
    # the 14px gap between O and N (and the 2px speck inside it at x=838) is
    # dropped from the O and baked into the N as transparent leading padding.
    cuts = {
        "sw": (sw_a, o_a),
        "o": (o_a, o_b + 1),
        "n": (o_b + 1, right),
    }

    OUT.mkdir(parents=True, exist_ok=True)
    spans = {}
    for name, (x0, x1) in cuts.items():
        piece = im.crop((x0, 0, x1, h))
        if name == "n":
            # x 834..847 is empty apart from that speck: keep the gap, lose the dot,
            # so a sliding N never drags a floating pixel with it.
            p = piece.load()
            for x in range(min(14, x1 - x0)):
                for y in range(h):
                    p[x, y] = (0, 0, 0, 0)
        piece.save(OUT / f"{name}.png")
        spans[name] = x1 - x0

    total = sum(spans.values())
    print(f"source {SRC.name} {w}x{h}; ink {left}..{right - 1} ({right - left}px)")
    print("slices:", {k: f"{v}x{h}" for k, v in spans.items()})
    print("\n// paste into SplashScreen.tsx")
    print(f"const LOCKUP_ASPECT = {total} / {h}; // {total}x{h} ink box")
    parts = ", ".join(f"{k}: {v / total:.6f}" for k, v in spans.items())
    print(f"const LETTER_FRACTIONS = {{ {parts} }};")
    o_centre = (spans["sw"] + spans["o"] / 2) / total
    print(f"const O_CENTRE_FRACTION = {o_centre:.6f};")
    print(f"\nwritten to {OUT}")


if __name__ == "__main__":
    main()
