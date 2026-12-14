"""Build a single self-contained HTML clone of the SWON app from captured DOM snapshots.

The snapshots in Documentation/capture/*.json were taken from the REAL app running
as an Expo web export (http://localhost:8080), so the markup and CSS are the app's
own output, not a lookalike written by hand.

What this script does:
  1. loads every snapshot (html + the app's stylesheet text)
  2. finds every @font-face the app declares and inlines the font files as
     base64 data URIs, so the single HTML file needs no server and no assets dir
  3. emits one file with a tiny hash router that swaps snapshots in place
"""
import base64
import glob
import json
import os
import re

CAPTURE = r"C:/Users/kathi/WorkBridge/Documentation/capture"
ASSETS = r"C:/Users/kathi/WorkBridge/Mobile App/dist-local/assets"
OUT = r"C:/Users/kathi/WorkBridge/Documentation/swon-app-exact.html"

# route -> snapshot file, in the order the router will expose them
SCREENS = [
    ("auth-login", "/login", "Log in"),
    ("auth-otp", "/otp", "OTP"),
    ("worker-home", "/worker", "Worker home"),
    ("jobs", "/jobs", "Explore jobs"),
    ("job-detail", "/job", "Job detail"),
    ("attendance", "/work", "My work"),
    ("earnings", "/earnings", "Earnings"),
    ("payouts", "/payouts", "Payouts"),
    ("offers", "/offers", "Offers"),
    ("inbox", "/inbox", "Inbox"),
    ("worker-profile", "/profile", "Profile"),
]

def load(name):
    with open(os.path.join(CAPTURE, name + ".json"), encoding="utf-8") as f:
        return json.load(f)

snaps = {name: load(name) for name, _, _ in SCREENS if os.path.exists(os.path.join(CAPTURE, name + ".json"))}
missing = [n for n, _, _ in SCREENS if n not in snaps]
if missing:
    print("missing snapshots:", missing)

# the stylesheet is the same in every snapshot; take the longest one
css = max((s["css"] for s in snaps.values()), key=len)

# --- inline fonts -----------------------------------------------------------
by_base = {}
for path in glob.glob(os.path.join(ASSETS, "**", "*.*"), recursive=True):
    by_base.setdefault(os.path.basename(path), path)

inlined, skipped = 0, 0

def inline_url(match):
    global inlined, skipped
    url = match.group(1)
    base = os.path.basename(url.split("?")[0])
    path = by_base.get(base)
    if not path:
        skipped += 1
        return match.group(0)
    ext = os.path.splitext(path)[1].lstrip(".").lower()
    mime = {"ttf": "font/ttf", "otf": "font/otf", "woff": "font/woff", "woff2": "font/woff2"}.get(ext, "application/octet-stream")
    with open(path, "rb") as f:
        data = base64.b64encode(f.read()).decode()
    inlined += 1
    return 'url("data:%s;base64,%s")' % (mime, data)

css_ff = re.sub(r'url\("([^"]+)"\)', inline_url, css)
print(f"fonts inlined: {inlined}, unresolved urls: {skipped}")

# --- strip anything that needs the network ---------------------------------
css_ff = re.sub(r"@import[^;]+;", "", css_ff)

screen_blocks = []
for name, route, label in SCREENS:
    if name not in snaps:
        continue
    html = snaps[name]["html"]
    screen_blocks.append(
        f'<section class="sc" data-route="{route}" aria-label="{label}">{html}</section>'
    )

nav = "".join(
    f'<button data-go="{route}">{label}</button>'
    for name, route, label in SCREENS
    if name in snaps
)

page = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>SWON — exact app screens</title>
<style>
/* ── the app's own stylesheet, captured from the running build ── */
%s

/* ── prototype shell: a 390x844 phone that shows one real screen at a time ── */
html,body{margin:0;height:100%%;background:#10201E;overflow:hidden;
  font:13px/1.4 -apple-system,"Segoe UI",system-ui,sans-serif}
#shell{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:18px}
#phone{position:relative;width:390px;height:844px;background:#F6F3EC;overflow:hidden;
  border-radius:44px;box-shadow:0 0 0 11px #0b0f0e,0 0 0 13px #26302f,0 40px 80px -30px rgba(0,0,0,.7)}
@media (max-height:900px){#phone{transform:scale(.92)}}
@media (max-height:820px){#phone{transform:scale(.84)}}
.sc{position:absolute;inset:0;display:none;overflow:hidden}
.sc.on{display:block}
.sc>div{height:100%%}
nav{display:flex;flex-direction:column;gap:6px;width:150px}
nav button{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#EAF2EF;
  border-radius:10px;padding:9px 11px;text-align:left;font:600 12px/1.2 inherit;cursor:pointer}
nav button.on{background:#0F766E;border-color:#0F766E}
nav button small{display:block;opacity:.55;font-weight:500;margin-top:2px}
@media (max-width:820px){nav{display:none}#shell{gap:0}}
</style></head>
<body>
<div id="shell">
  <div id="phone">%s</div>
  <nav>%s</nav>
</div>
<script>
const routes = Array.from(document.querySelectorAll('.sc'));
function show(route){
  let hit = routes.find(s => s.dataset.route === route) || routes[0];
  routes.forEach(s => s.classList.toggle('on', s === hit));
  document.querySelectorAll('nav button').forEach(b =>
    b.classList.toggle('on', b.dataset.go === hit.dataset.route));
  history.replaceState(null, '', '#' + hit.dataset.route);
  // each screen starts scrolled to the top
  const scroller = hit.querySelector('[data-scroll]') || hit;
  if (scroller.scrollTo) scroller.scrollTop = 0;
}
document.querySelectorAll('nav button').forEach(b =>
  b.onclick = () => { location.hash = b.dataset.go; location.reload(); });
// the captured tab bars are real DOM: make their labels navigate
document.getElementById('phone').addEventListener('click', (e) => {
  const el = e.target.closest('div,span,a,button');
  if (!el) return;
  const t = (el.innerText || '').trim();
  const map = { 'Home':'/worker', 'Explore':'/jobs', 'My Work':'/work', 'Work':'/work',
                'Earnings':'/earnings', 'Profile':'/profile' };
  if (map[t]) { e.preventDefault(); e.stopPropagation(); location.hash = map[t]; location.reload(); }
});
window.addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1) || '/worker');
</script>
</body></html>
""" % (css_ff, "".join(screen_blocks), nav)

with open(OUT, "w", encoding="utf-8") as f:
    f.write(page)
print("wrote", OUT, round(len(page) / 1024 / 1024, 2), "MB")
