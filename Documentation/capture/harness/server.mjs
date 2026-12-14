/**
 * UI gate harness — mock API (:3000) + static web export (:8080).
 *
 * Harness only. It imports nothing from the app and changes no app code; the
 * exported bundle simply points its EXPO_PUBLIC_API_URL at this server.
 *
 *   node Documentation/capture/harness/server.mjs [exportDir]
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as F from './fixtures.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EXPORT_DIR = path.resolve(process.argv[2] ?? path.join(HERE, '../../..', 'Mobile App/dist-gate'));
const API_PORT = 3000;
const WEB_PORT = 8080;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8',
};

/** CORS + JSON helper. */
function send(res, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type,authorization,idempotency-key,x-request-id',
    'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'content-length': Buffer.byteLength(payload),
    ...headers,
  });
  res.end(payload);
}

const ok = (res, data) => send(res, 200, { data });
const page = (res, rows, limit = 40) =>
  send(res, 200, { data: { data: rows, meta: { nextCursor: null, limit } } });

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

/** phone → account. 0001 = worker, 0002 = employer. */
function accountFor(phone = '') {
  const digits = String(phone).replace(/\D/g, '').slice(-10);
  return digits.endsWith('0002') ? F.EMPLOYER_ACCOUNT : F.WORKER_ACCOUNT;
}

const ROUTES = [
  // ---------------------------------------------------------------- auth
  ['POST', /^\/auth\/otp\/request$/, async (req, res) => {
    const b = await readBody(req);
    const acct = accountFor(b.phone);
    ok(res, { challengeId: `chl_${acct.role}`, cooldownSec: 30, expiresSec: 300, devCode: '123456' });
  }],
  ['POST', /^\/auth\/otp\/verify$/, async (req, res) => {
    const b = await readBody(req);
    const chl = String(b.challengeId ?? '');
    const acct = chl.endsWith('employer') ? F.EMPLOYER_ACCOUNT : F.WORKER_ACCOUNT;
    ok(res, { ...F.TOKEN_PAIR, account: acct });
  }],
  ['POST', /^\/auth\/refresh$/, (req, res) => ok(res, F.TOKEN_PAIR)],
  ['POST', /^\/auth\/logout$/, (req, res) => ok(res, { ok: true })],
  ['GET', /^\/auth\/sessions$/, (req, res) => ok(res, { sessions: [] })],

  // ------------------------------------------------------- me / profile
  ['GET', /^\/me$/, (req, res) => ok(res, F.ME_WORKER)],
  ['GET', /^\/me\/org$/, (req, res) => ok(res, F.ME_EMPLOYER.org)],
  ['GET', /^\/me\/rating-summary$/, (req, res) => ok(res, F.RATING_SUMMARY)],
  ['GET', /^\/ratings\/pending$/, (req, res) => ok(res, F.RATINGS_PENDING)],
  ['GET', /^\/me\/skills$/, (req, res) => ok(res, { skills: F.ME_WORKER.workerProfile.skills })],
  ['GET', /^\/me\/availability$/, (req, res) => ok(res, { slots: F.ME_WORKER.workerProfile.availability })],
  ['GET', /^\/me\/event-staff$/, (req, res) => ok(res, F.EVENT_STAFF)],
  ['PATCH', /^\/me$/, (req, res) => ok(res, F.ME_WORKER.workerProfile)],
  ['PATCH', /^\/me\/org$/, (req, res) => ok(res, F.ME_EMPLOYER.org)],
  ['PUT', /^\/me\/skills$/, (req, res) => ok(res, F.ME_WORKER.workerProfile)],
  ['PUT', /^\/me\/availability$/, (req, res) => ok(res, { slots: [] })],
  ['GET', /^\/catalog$/, (req, res) => ok(res, F.CATALOG)],
  ['GET', /^\/health$/, (req, res) => ok(res, { ok: true, version: 'harness' })],

  // ---------------------------------------------------------------- jobs
  ['GET', /^\/jobs\/mine\/summary$/, (req, res) => ok(res, F.EMPLOYER_SUMMARY)],
  ['GET', /^\/jobs\/mine$/, (req, res) => ok(res, F.JOBS)],
  ['GET', /^\/jobs$/, (req, res) => ok(res, F.JOBS)],
  ['GET', /^\/jobs\/([^/]+)\/queue$/, (req, res) => ok(res, F.QUEUE)],
  ['GET', /^\/jobs\/([^/]+)\/crew$/, (req, res) => ok(res, F.CREW)],
  ['GET', /^\/jobs\/([^/]+)\/roster$/, (req, res) => ok(res, F.ROSTER)],
  ['GET', /^\/jobs\/([^/]+)\/earnings$/, (req, res) => page(res, F.JOB_EARNINGS)],
  ['GET', /^\/jobs\/([^/]+)\/attendance\/token$/, (req, res) =>
    ok(res, { payload: 'qr-harness', expiresSec: 60, rotateEverySec: 15, jobPublicId: 'job_demo_001', workDate: '2026-11-03' })],
  ['GET', /^\/jobs\/([^/]+)$/, (req, res, m) => {
    const j = F.JOBS.find((x) => x.publicId === m[1]) ?? F.JOBS[0];
    ok(res, j);
  }],
  ['GET', /^\/welfare\/catalog$/, (req, res) => ok(res, F.JOBS[0].welfare.map((w) => ({ code: w.code, label: w.label, note: null })))],

  // -------------------------------------------------------- applications
  ['GET', /^\/applications$/, (req, res) => ok(res, F.APPLICATIONS)],
  ['POST', /^\/applications$/, (req, res) => ok(res, { publicId: 'app_new', status: 'APPLIED', jobId: 'job_demo_004' })],

  // ----------------------------------------------------------- attendance
  ['GET', /^\/attendance\/today$/, (req, res) => ok(res, F.TODAY)],

  // -------------------------------------------------------------- money
  ['GET', /^\/earnings$/, (req, res) => page(res, F.EARNINGS)],
  ['GET', /^\/payments\/payouts$/, (req, res) => ok(res, F.PAYOUTS)],
  ['GET', /^\/payments\/orders\/preview$/, (req, res) =>
    ok(res, {
      jobPublicId: 'job_demo_001',
      jobTitle: 'Warehouse Loader',
      currency: 'INR',
      grossPaise: 195000,
      commissionPaise: 15600,
      netPaise: 179400,
      gatewayFeePaise: 3540,
      taxPaise: 637,
      totalPaise: 199177,
      commissionRateBp: 800,
      commissionPolicyVersion: 2,
      allocations: [
        { earningPublicId: 'ern_001', workerPublicId: 'wrk_vel_02', workerName: 'Velmurugan K', grossPaise: 65000, commissionPaise: 5200, netPaise: 59800 },
        { earningPublicId: 'ern_002', workerPublicId: 'wrk_priya_03', workerName: 'Priya M', grossPaise: 65000, commissionPaise: 5200, netPaise: 59800 },
        { earningPublicId: 'ern_003', workerPublicId: 'wrk_asha_01', workerName: 'Asha R', grossPaise: 65000, commissionPaise: 5200, netPaise: 59800 },
      ],
      collectable: true,
      blockedReason: null,
      existingOrder: null,
    })],
  ['POST', /^\/earnings\/approve$/, (req, res) => ok(res, { approved: 1 })],
  ['POST', /^\/earnings\/mark-paid$/, (req, res) =>
    ok(res, { publicId: 'tx_1', status: 'PAID', reference: 'HARNESS-1', amountPaise: 65000, currency: 'INR', paidAt: '2026-11-03T06:00:00.000Z', earnings: [{ earningId: 'ern_001', amountPaise: 65000 }] })],

  // -------------------------------------------------------- matching
  ['GET', /^\/matching\/jobs\/([^/]+)\/candidates$/, (req, res) => ok(res, F.MATCH_RESULT)],
  ['GET', /^\/quick-match$/, (req, res) => ok(res, F.OFFERS)],
  ['POST', /^\/quick-match$/, (req, res) => ok(res, { created: 2, skipped: 0, waveNo: 1, respondBy: '2026-11-03T16:00:00.000Z' })],
  ['POST', /^\/quick-match\/([^/]+)\/respond$/, (req, res) => ok(res, { status: 'ACCEPTED', application: { publicId: 'app_qm', status: 'APPLIED' } })],

  // -------------------------------------------------------- inbox / kyc
  ['GET', /^\/notifications\/unread-count$/, (req, res) => ok(res, { unread: F.NOTIFICATIONS.filter((n) => !n.readAt).length })],
  ['GET', /^\/notifications$/, (req, res) => ok(res, F.NOTIFICATIONS)],
  ['POST', /^\/notifications\/read$/, (req, res) => ok(res, { unread: 0 })],
  ['GET', /^\/kyc$/, (req, res) => ok(res, F.KYC)],
  ['POST', /^\/kyc$/, (req, res) => ok(res, F.KYC)],
  ['POST', /^\/kyc\/submit$/, (req, res) => ok(res, F.KYC)],
  ['POST', /^\/kyc\/upload\/.*$/, (req, res) => ok(res, { documentId: 'doc_new', uploaded: true })],

  // ---------------------------------------------------------- complaints
  ['GET', /^\/complaints$/, (req, res) => ok(res, F.COMPLAINTS)],
  ['POST', /^\/complaints$/, (req, res) => ok(res, F.COMPLAINTS[0])],
  ['POST', /^\/complaints\/([^/]+)\/reply$/, (req, res) => ok(res, { status: 'REPLIED', repliedAt: '2026-11-03T06:00:00.000Z' })],

  // ------------------------------------------------------------- ratings
  ['POST', /^\/ratings$/, (req, res) => ok(res, { publicId: 'rt_1', stars: 5, comment: null, createdAt: '2026-11-03T06:00:00.000Z' })],
];

const apiServer = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type,authorization,idempotency-key,x-request-id',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    });
    res.end();
    return;
  }
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname.replace(/^\/api\/v\d+/, '');
  for (const [method, re, handler] of ROUTES) {
    if (req.method !== method) continue;
    const m = p.match(re);
    if (m) {
      console.log(`${req.method} ${p} -> fixture`);
      try {
        await handler(req, res, m);
      } catch (e) {
        console.error(e);
        send(res, 500, { error: { code: 'HARNESS', message: String(e) } });
      }
      return;
    }
  }
  console.log(`${req.method} ${p} -> 404`);
  send(res, 404, { error: { code: 'NOT_FOUND', message: `No fixture for ${req.method} ${p}` } });
});

/** Static export server with dynamic-route fallback (job/[publicId].html). */
const webServer = http.createServer((req, res) => {
  try {
    serveStatic(req, res);
  } catch (e) {
    console.error('static error', e);
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end('harness static error');
  }
});

function serveStatic(req, res) {
  const url = new URL(req.url, 'http://localhost');
  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  let file = path.join(EXPORT_DIR, rel);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const dir = path.dirname(file);
    const base = path.basename(file);
    const dyn = fs.existsSync(dir)
      ? fs.readdirSync(dir).find((f) => f.startsWith('[') && f.endsWith('.html'))
      : undefined;
    if (dyn && fs.existsSync(path.join(dir, dyn))) file = path.join(dir, dyn);
    else if (fs.existsSync(path.join(dir, 'index.html'))) file = path.join(dir, 'index.html');
    else file = path.join(EXPORT_DIR, 'index.html');
  }
  if (!fs.existsSync(file)) file = path.join(EXPORT_DIR, '404.html');
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'content-type': MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': body.length,
    'cache-control': 'no-store',
  });
  res.end(body);
}

apiServer.listen(API_PORT, () => console.log(`mock API    http://localhost:${API_PORT}/api/v1`));
webServer.listen(WEB_PORT, () => console.log(`web export  http://localhost:${WEB_PORT}  (${EXPORT_DIR})`));
