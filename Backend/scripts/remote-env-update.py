"""Remote-side env updater. Reads JSON from stdin, edits KEY=VALUE in place.

Run on the SWON server only. Never prints values — only key names and whether
they were added or replaced.
"""
import json
import re
import sys
from pathlib import Path

ENV = Path("/var/www/swon/Backend/.env")
updates = json.load(sys.stdin)
text = ENV.read_text(encoding="utf-8")
lines = text.splitlines()
report = {}

for key, value in updates.items():
    pattern = re.compile(rf"^{re.escape(key)}=")
    replaced = False
    for i, line in enumerate(lines):
        if pattern.match(line):
            lines[i] = f"{key}={value}"
            replaced = True
    if not replaced:
        lines.append(f"{key}={value}")
    report[key] = "replaced" if replaced else "added"

# drop any duplicate of the keys we own (keep the first occurrence, now updated)
seen = set()
deduped = []
for line in lines:
    m = re.match(r"^([A-Z0-9_]+)=", line)
    if m and m.group(1) in updates:
        if m.group(1) in seen:
            continue
        seen.add(m.group(1))
    deduped.append(line)

ENV.write_text("\n".join(deduped) + "\n", encoding="utf-8")
print("env:", json.dumps(report, sort_keys=True))
