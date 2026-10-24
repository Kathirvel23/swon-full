/** Verifies the babel locale-text plugin rewrites project files but skips node_modules. */
const babel = require('@babel/core');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const configLoc = path.join(root, 'babel.config.js');

function transform(filename) {
  return babel.transformSync(fs.readFileSync(filename, 'utf8'), {
    filename,
    configFile: configLoc,
  }).code;
}

// 1. Project file gets rewritten.
const proj = transform(path.join(root, 'src/components/feedback.tsx'));
console.log('project rewritten:', proj.includes('@/components/LocaleText'));

// 2. A node_modules-shaped file is left untouched (no LocaleText injection).
const nmFile = path.join(root, 'node_modules/expo/src/errors/AppEntryNotFound.tsx');
const nm = transform(nmFile);
console.log('node_modules untouched:', !nm.includes('@/components/LocaleText'));
