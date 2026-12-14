"""Build a single self-contained HTML clone of the SWON app.

Snapshots in Documentation/capture/*.json were captured from the REAL app running
as an Expo web export (http://localhost:8080), so the markup and CSS are the app's
own output — not a lookalike written by hand.

Emits one file: a 390x844 phone that mounts a FRESH copy of a captured screen on
each navigation (reusing a node kept the app's stale transform state and rendered
a blank canvas, hence the re-mount), with every font inlined as base64 so the file
works offline by double-click.
"""
import base64
import glob
import json
import os
import re

CAPTURE = r"C:/Users/kathi/WorkBridge/Documentation/capture"
ASSETS = r"C:/Users/kathi/WorkBridge/Mobile App/dist-local/assets"
OUT = r"C:/Users/kathi/WorkBridge/Documentation/swon-app-exact.html"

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

css = max((s["css"] for s in snaps.values()), key=len)

by_base = {}
for path in glob.glob(os.path.join(ASSETS, "**", "*.*"), recursive=True):
    by_base.setdefault(os.path.basename(path), path)

inlined, skipped = 0, 0
MIME = {"ttf": "font/ttf", "otf": "font/otf", "woff": "font/woff", "woff2": "font/woff2"}


def inline_url(match):
    global inlined, skipped
    base = os.path.basename(match.group(1).split("?")[0])
    path = by_base.get(base)
    if not path:
        skipped += 1
        return match.group(0)
    ext = os.path.splitext(path)[1].lstrip(".").lower()
    with open(path, "rb") as f:
        data = base64.b64encode(f.read()).decode()
    inlined += 1
    return 'url("data:%s;base64,%s")' % (MIME.get(ext, "application/octet-stream"), data)


css = re.sub(r"@import[^;]+;", "", re.sub(r'url\("([^"]+)"\)', inline_url, css))
print(f"fonts inlined: {inlined}, unresolved urls: {skipped}")

screens_json = json.dumps({route: snaps[name]["html"] for name, route, _ in SCREENS if name in snaps})
nav = "".join(
    f'<button data-go="{route}">{label}</button>'
    for name, route, label in SCREENS
    if name in snaps
)

page = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>SWON — the app, screen for screen</title>
<style>
/* ── the app's own stylesheet, captured from the running build ── */
__APP_CSS__

/* ── shell: a 390x844 phone showing one real screen at a time ── */
html,body{margin:0;height:100%;background:#0d1513;overflow:hidden;
  font:13px/1.4 -apple-system,"Segoe UI",system-ui,sans-serif}
#shell{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:20px}
#phone{position:relative;width:390px;height:844px;background:#F6F3EC;overflow:hidden;
  border-radius:44px;box-shadow:0 0 0 11px #070b0a,0 0 0 13px #22302d,0 40px 80px -30px rgba(0,0,0,.75)}
@media (max-height:900px){#phone{transform:scale(.92)}}
@media (max-height:820px){#phone{transform:scale(.84)}}
nav{display:flex;flex-direction:column;gap:6px;width:158px}
nav b{color:#7E948D;font:700 10px/1 inherit;letter-spacing:.12em;text-transform:uppercase;margin:0 0 2px 3px}
nav button{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#EAF2EF;
  border-radius:10px;padding:8px 11px;text-align:left;font:600 12px/1.2 inherit;cursor:pointer}
nav button.on{background:#0F766E;border-color:#0F766E}
@media (max-width:860px){nav{display:none}#shell{gap:0}}
</style></head>
<body>
<div id="shell">
  <div id="phone">__SECTIONS__</div>
  <nav><b>Screens</b>__NAV__</nav>
</div>
<script>
const SCREENS = __SCREENS__;
const phone = document.getElementById('phone');

function show(route){
  if (!SCREENS[route]) route = '/worker';
  const secs = phone.querySelectorAll('.sc');
  secs.forEach(s => s.classList.toggle('on', s.dataset.route === route));
  const hit = phone.querySelector('.sc.on');
  // re-mount the captured markup into the section that is already positioned in
  // the shell: mounting into #phone directly collapsed the flex layout to zero
  // height and showed a blank canvas
  if (hit && !hit.dataset.filled) {
    hit.innerHTML = SCREENS[route];
    hit.dataset.filled = '1';
    // force the app's layout to measure a visible, sized container before paint
    void hit.offsetHeight;
    requestAnimationFrame(() => { void hit.offsetHeight; });
  }
  document.querySelectorAll('nav button').forEach(b =>
    b.classList.toggle('on', b.dataset.go === route));
  history.replaceState(null, '', '#' + route);
}

document.querySelectorAll('nav button').forEach(b => b.onclick = () => show(b.dataset.go));

// the captured tab bars are real DOM, so their labels can navigate
phone.addEventListener('click', (e) => {
  const el = e.target.closest('div,span,a,button,[role=button]');
  if (!el) return;
  const map = {'Home':'/worker','Explore':'/jobs','My Work':'/work','Work':'/work',
               'Earnings':'/earnings','Profile':'/profile'};
  const hit = map[(el.innerText || '').trim()];
  if (hit) { e.preventDefault(); e.stopPropagation(); show(hit); }
});

window.addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1) || '/worker');
</script>
</body></html>
"""

sections = "".join(
    f'<section class="sc" data-route="{route}"></section>' for name, route, _ in SCREENS if name in snaps
)
shell_css = """
.sc{position:absolute;inset:0;display:none;overflow:hidden}
.sc.on{display:block}
.sc>div{height:100%}
"""
page = (page.replace("__APP_CSS__", css + shell_css)
            .replace("__NAV__", nav)
            .replace("__SECTIONS__", sections)
            .replace("__SCREENS__", screens_json))

with open(OUT, "w", encoding="utf-8") as f:
    f.write(page)
print("wrote", OUT, round(len(page) / 1024 / 1024, 2), "MB")
