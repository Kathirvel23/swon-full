/** Prints the exact SCREAMING_CASE const lines that remain. */
const fs = require('fs');
for (const f of process.argv.slice(2)) {
  const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
  lines.forEach((l, i) => {
    if (/^const [A-Z][A-Z0-9_]{2,} = ['`"]/.test(l)) console.log(`${f} :: ${i + 1}: ${l.trim().slice(0, 140)}`);
  });
}
