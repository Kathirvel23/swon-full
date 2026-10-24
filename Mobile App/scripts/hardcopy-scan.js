/** Logs remaining SCREAMING_CASE string consts (threshold arg). */
const fs = require('fs');
const path = require('path');
const min = Number(process.argv[2] || '1');
const out = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.tsx')) {
      const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
      let n = 0;
      for (const l of lines) {
        if (/^const [A-Z][A-Z0-9_]{2,} = ['`"]/.test(l)) n++;
      }
      if (n >= min) out.push(`${String(n).padStart(3)}  ${p.split(path.sep).join('/')}`);
    }
  }
})('src/app');
out.sort();
console.log(out.length ? out.join('\n') : '- none -');
