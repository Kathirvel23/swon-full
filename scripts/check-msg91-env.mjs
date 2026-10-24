#!/usr/bin/env node
/**
 * MSG91 OTP configuration checker (WorkBridge).
 *
 * Reports only STATUSES — never variable values. Safe to run in CI logs.
 *
 *   node scripts/check-msg91-env.mjs           # static check (no network)
 *   node scripts/check-msg91-env.mjs --probe   # + live widget probe (getWidgetProcess)
 *
 * Required for each stage:
 *   initialize/send : EXPO_PUBLIC_MSG91_WIDGET_ID + EXPO_PUBLIC_MSG91_TOKEN_AUTH
 *                     (Mobile App/.env.local, or Mobile App/.env — .env.local wins)
 *   verify (client) : same two widget credentials
 *   session (server): MSG91_AUTHKEY (Backend/.env, server-only) — verified against
 *                     MSG91 by Backend/src/auth/msg91.service.ts
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const parseEnv = (text) => {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
};

const mobileEnv = parseEnv(read(join(ROOT, 'Mobile App', '.env')));
const mobileLocal = parseEnv(read(join(ROOT, 'Mobile App', '.env.local')));
const mobile = { ...mobileEnv, ...mobileLocal }; // .env.local wins (Expo load order)
const backend = parseEnv(read(join(ROOT, 'Backend', '.env')));

const RULES = {
  EXPO_PUBLIC_MSG91_WIDGET_ID: {
    where: 'Mobile App/.env.local',
    pattern: /^[A-Za-z0-9]{12,40}$/,
    hint: 'MSG91 dashboard -> OTP -> Widget -> widget ID',
  },
  EXPO_PUBLIC_MSG91_TOKEN_AUTH: {
    where: 'Mobile App/.env.local',
    pattern: /^[A-Za-z0-9]{20,64}$/,
    hint: 'MSG91 dashboard -> widget -> Token Auth (rotate if ever shared)',
  },
  MSG91_AUTHKEY: {
    where: 'Backend/.env',
    pattern: /^[A-Za-z0-9]{12,64}$/,
    hint: 'MSG91 dashboard -> Settings -> Authkey (server-only secret)',
  },
  MSG91_BASE_URL: {
    where: 'Backend/.env',
    pattern: /^https?:\/\/.+/,
    optional: true,
    hint: 'defaults to https://api.msg91.com/api/v5/widget',
  },
};

function check(name, source) {
  const rule = RULES[name];
  const value = source[name];
  if (value == null) return { status: rule.optional ? 'NOT REQUIRED' : 'ABSENT', rule };
  if (value.length === 0) return { status: 'MISSING (empty)', rule, len: 0 };
  if (rule.pattern && !rule.pattern.test(value)) {
    return { status: 'INVALID FORMAT', rule, len: value.length };
  }
  return { status: 'PRESENT', rule, len: value.length };
}

console.log('MSG91 env check — statuses only, no values');
console.log('==========================================');
const results = {};
for (const name of Object.keys(RULES)) {
  const source = name.startsWith('EXPO_PUBLIC_') ? mobile : backend;
  const r = check(name, source);
  results[name] = r;
  const seen = source[name] == null ? '' : ' (file is ' + r.rule.where + ')';
  const len = r.len ? `, length ${r.len}` : '';
  console.log(`  ${r.status.padEnd(16)} ${name}${len}${r.status === 'PRESENT' || r.status.startsWith('MISSING') || r.status === 'INVALID FORMAT' ? seen : ''}`);
}

const widgetOk =
  results.EXPO_PUBLIC_MSG91_WIDGET_ID.status === 'PRESENT' &&
  results.EXPO_PUBLIC_MSG91_TOKEN_AUTH.status === 'PRESENT';
const authkeyOk = results.MSG91_AUTHKEY.status === 'PRESENT';

console.log('\nStages:');
console.log(`  initialize + send OTP   : ${widgetOk ? 'READY (widget creds present)' : 'BLOCKED (widget creds missing)'}`);
console.log(`  client verify OTP       : ${widgetOk ? 'READY' : 'BLOCKED'}`);
console.log(`  backend token verify    : ${authkeyOk ? 'READY (MSG91_AUTHKEY present)' : 'BLOCKED — fill MSG91_AUTHKEY in Backend/.env'}`);
for (const name of Object.keys(RULES)) {
  if (results[name].status !== 'PRESENT' && !RULES[name].optional) {
    console.log(`  action: ${name} -> ${RULES[name].hint}`);
  }
}

if (!process.argv.includes('--probe')) process.exit(0);
console.log('\nLive widget probe (getWidgetProcess) — redacted output:');
if (!widgetOk) {
  console.log('  skipped: widget credentials not present');
  process.exit(0);
}
const url =
  'https://control.msg91.com/api/v5/widget/getWidgetProcess' +
  `?widgetId=${encodeURIComponent(mobile.EXPO_PUBLIC_MSG91_WIDGET_ID)}` +
  `&tokenAuth=${encodeURIComponent(mobile.EXPO_PUBLIC_MSG91_TOKEN_AUTH)}`;
try {
  const res = await fetch(url, { headers: { 'content-type': 'application/json' } });
  const body = await res.json();
  const redact = (obj, depth = 0) => {
    if (depth > 6) return '<…>';
    if (Array.isArray(obj)) return obj.slice(0, 5).map((v) => redact(v, depth + 1));
    if (obj && typeof obj === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(obj)) {
        out[/token|auth|key|secret|pass/i.test(k) ? k + ' (redacted)' : k] =
          /token|auth|key|secret|pass/i.test(k) ? '<redacted>' : redact(v, depth + 1);
      }
      return out;
    }
    if (typeof obj === 'string' && obj.length > 48) return `<string, ${obj.length} chars>`;
    return obj;
  };
  console.log('  HTTP', res.status);
  console.log(JSON.stringify(redact(body), null, 2));
} catch (error) {
  console.log('  probe failed:', error?.message ?? error);
}
