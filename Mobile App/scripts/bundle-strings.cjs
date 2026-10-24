/** Checks whether strings survive into the Hermes bundle (compression-aware). */
const fs = require('fs');
const b = fs.readFileSync('android/app/build/generated/assets/react/release/index.android.bundle', 'utf8');
const tests = [
  'Ready to approve',
  "Today's pay",
  'No payouts yet',
  'How earnings work',
  'Check-in code refreshes in',
  'Payouts',
  'FlashMatch',
  'Once an employer confirms payment',
  'கட்டணம்',
  'भुगतान',
];
for (const s of tests) console.log(JSON.stringify(s), b.includes(s));
