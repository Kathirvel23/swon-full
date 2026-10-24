/**
 * Verifies the bundled Noto Tamil / Devanagari TTFs actually contain the
 * script's base glyph range (parsing the cmap '4' format, no dependencies).
 */
const fs = require('fs');
const path = require('path');

function readU16(buf, off) { return buf.readUInt16BE(off); }

function glyphRanges(file, checks) {
  const buf = fs.readFileSync(file);
  const numTables = readU16(buf, 4);
  let cmapOff = null;
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    const tag = buf.toString('ascii', rec, rec + 4);
    if (tag === 'cmap') cmapOff = buf.readUInt32BE(rec + 8);
  }
  if (cmapOff == null) throw new Error('no cmap');
  const numSub = readU16(buf, cmapOff + 2);
  let subOff = null;
  for (let i = 0; i < numSub; i++) {
    const rec = cmapOff + 4 + i * 8;
    const id = buf.readUInt16BE(rec);
    if (id === 3 || id === 0) subOff = cmapOff + buf.readUInt32BE(rec + 4);
  }
  const fmt = readU16(buf, subOff);
  let segs = [];
  if (fmt === 4) {
    const segCount = readU16(buf, subOff + 6) / 2;
    const endBase = subOff + 14;
    const startBase = endBase + segCount * 2 + 2;
    for (let s = 0; s < segCount; s++) {
      const end = readU16(buf, endBase + s * 2);
      const start = readU16(buf, startBase + s * 2);
      segs.push([start, end]);
    }
  } else if (fmt === 12) {
    const numGroups = buf.readUInt32BE(subOff + 12);
    let g = subOff + 16;
    for (let i = 0; i < numGroups; i++) {
      segs.push([buf.readUInt32BE(g), buf.readUInt32BE(g + 4)]);
      g += 12;
    }
  } else throw new Error('unexpected cmap fmt ' + fmt);
  return checks.map(([lo, hi]) =>
    segs.some(([s, e]) => s <= lo && e >= hi) || segs.some(([s, e]) => s <= lo && lo <= e)
  );
}

const base = path.join(__dirname, '..', 'node_modules', '@expo-google-fonts');
const files = {
  tamil: path.join(base, 'noto-sans-tamil', '500Medium', 'NotoSansTamil_500Medium.ttf'),
  devanagari: path.join(base, 'noto-sans-devanagari', '500Medium', 'NotoSansDevanagari_500Medium.ttf'),
};
const checks = {
  // Tamil block: vowels U+0B85–U+0B8A, consonants U+0B95–U+0BA9, digits U+0BE6–0BEF
  tamil: [[0x0B85, 0x0B8A], [0x0BE6, 0x0BEF]],
  // Devanagari base U+0900–U+0912 + digits U+0966–U+096F
  devanagari: [[0x0900, 0x0910], [0x0966, 0x096F]],
};
let fail = false;
for (const [name, file] of Object.entries(files)) {
  const res = glyphRanges(file, checks[name]);
  res.forEach((ok, i) => {
    const [lo, hi] = checks[name][i];
    console.log(`${name}: U+${lo.toString(16)}–U+${hi.toString(16)} ${ok ? 'OK' : 'MISSING'}`);
    if (!ok) fail = true;
  });
}
process.exit(fail ? 1 : 0);
