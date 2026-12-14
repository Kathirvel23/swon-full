"""Derive the Android/iOS/web icon set from the CLIENT-SUPPLIED app icon.

Source (never modified): assets/assets/brand/swon-app-icon.png
The supplied file is a navy squircle whose corners are pure black; Android legacy
launchers would paint those corners, so the derived copy makes ONLY the black
outside-the-frame pixels transparent (the artwork itself is untouched).
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2] / 'Mobile App'
SRC = ROOT / 'assets' / 'assets' / 'brand' / 'swon-app-icon.png'
OUT = ROOT / 'assets' / 'brand' / 'android'
OUT.mkdir(parents=True, exist_ok=True)

src = Image.open(SRC).convert('RGBA')
w, h = src.size
px = src.load()

# 1. transparent corners: pure-black pixels are outside the rounded frame
clean = src.copy()
cp = clean.load()
outside = 0
for y in range(h):
    for x in range(w):
        r, g, b, a = cp[x, y]
        if r + g + b < 60:                     # black backdrop only
            cp[x, y] = (0, 0, 0, 0)
            outside += 1
clean.save(OUT / 'app-icon-clean.png')
print(f'clean corners: {outside} px transparent of {w*h}')

# 2. navy sampled just inside the frame edge (for the adaptive background)
navy = clean.convert('RGB').getpixel((w // 2, int(h * 0.10)))
print('sampled navy:', navy, '#%02X%02X%02X' % navy)

# 3. android mipmaps — legacy + round launcher (48/72/96/144/192)
DENS = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
res = ROOT / 'android' / 'app' / 'src' / 'main' / 'res'
for dens, size in DENS.items():
    ic = clean.resize((size, size), Image.LANCZOS)
    for name in ('ic_launcher.webp', 'ic_launcher_round.webp'):
        ic.save(res / f'mipmap-{dens}' / name, 'WEBP', quality=95, method=6)
print('legacy mipmaps written')

# 4. adaptive foreground: full artwork on a 108dp canvas (108/162/216/324/432)
for dens, size in {'mdpi': 108, 'hdpi': 162, 'xhdpi': 216, 'xxhdpi': 324, 'xxxhdpi': 432}.items():
    fg = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    fg.paste(clean.resize((size, size), Image.LANCZOS), (0, 0))
    fg.save(res / f'mipmap-{dens}' / 'ic_launcher_foreground.webp', 'WEBP', quality=95, method=6)
    fg.save(res / f'mipmap-{dens}' / 'ic_launcher_background.webp', 'WEBP', quality=95, method=6) if False else None
print('adaptive foreground written')

# 5. monochrome (Android 13 themed icon): emblem silhouette in white
lum = clean.convert('L')
mask = lum.point(lambda v: 255 if v > 120 else 0)
mono_full = Image.new('RGBA', (w, h), (255, 255, 255, 0))
mono_full.putalpha(mask)
for dens, size in {'mdpi': 108, 'hdpi': 162, 'xhdpi': 216, 'xxhdpi': 324, 'xxxhdpi': 432}.items():
    mono_full.resize((size, size), Image.LANCZOS).save(
        res / f'mipmap-{dens}' / 'ic_launcher_monochrome.webp', 'WEBP', quality=95, method=6)
print('monochrome written')

# 6. Expo-level assets
clean.resize((1024, 1024), Image.LANCZOS).save(OUT / 'icon-1024.png')
src.resize((1024, 1024), Image.LANCZOS).convert('RGB').save(OUT / 'icon-1024-opaque.png')
clean.resize((512, 512), Image.LANCZOS).save(OUT / 'icon-512.png')
mask.resize((512, 512), Image.LANCZOS).save(OUT / 'icon-monochrome.png')
clean.resize((1024, 1024), Image.LANCZOS).save(OUT / 'adaptive-foreground.png')
print('expo assets written to', OUT)
