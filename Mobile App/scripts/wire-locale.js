/**
 * Point screens that imported the English catalog at the live locale object,
 * and subscribe each component so a language change re-renders.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'src');

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (/\.tsx$/.test(ent.name)) out.push(p);
  }
  return out;
}

let changed = 0;
for (const file of walk(root)) {
  let src = fs.readFileSync(file, 'utf8');
  if (!src.includes("from '@/i18n/strings'")) continue;

  const already = src.includes('useT');
  src = src.replace(
    /import \{ en \} from '@\/i18n\/strings';\r?\n/,
    already
      ? "import { activeMessages as en } from '@/i18n';\n"
      : "import { activeMessages as en, useT } from '@/i18n';\n",
  );

  if (!already) {
    src = src.replace(
      /((?:export default )?function [A-Z][A-Za-z0-9]*)\(([^)]*)\) \{/g,
      (match, name, args, offset) => {
        const next = src.slice(offset, offset + 400);
        if (next.includes('useT()')) return match;
        return `${name}(${args}) {\n  useT();`;
      },
    );
  }

  fs.writeFileSync(file, src);
  changed += 1;
  console.log(path.relative(root, file));
}
console.log('files', changed);
