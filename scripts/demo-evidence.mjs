// Reads the seeded demo back over HTTP (as a client would) and writes evidence.json.
const API = 'http://localhost:3000/api/v1';
const EMP = '+919000019001';
const WRK = '+919000019002';

async function login(phone) {
  const r = await fetch(`${API}/auth/otp/request`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ phone }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`otp ${r.status} ${JSON.stringify(j)}`);
  const v = await fetch(`${API}/auth/otp/verify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ challengeId: j.data.challengeId, code: j.data.devCode }),
  });
  const vj = await v.json();
  if (!v.ok) throw new Error(`verify ${v.status} ${JSON.stringify(vj)}`);
  // Refresh so the access token carries the account's current role claim.
  const rf = await fetch(`${API}/auth/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken: vj.data.refreshToken }),
  });
  const rj = await rf.json();
  if (!rf.ok) throw new Error(`refresh ${rf.status} ${JSON.stringify(rj)}`);
  return rj.data.accessToken;
}

const get = async (path, token) => {
  const r = await fetch(`${API}${path}`, { headers: { authorization: `Bearer ${token}` } });
  const j = await r.json();
  if (!r.ok) throw new Error(`${path} -> ${r.status} ${JSON.stringify(j)}`);
  return j.data;
};

const seed = JSON.parse(await (await import('node:fs/promises')).readFile(
  new URL('../audit-output/demo-2026-12-13/seed.json', import.meta.url),
  'utf8',
));

const emp = await login(EMP);
const wrk = await login(WRK);
const jobId = seed.job.publicId;

const [job, roster, earnings, ratings, empearnings] = await Promise.all([
  get(`/jobs/${jobId}`, emp),
  get(`/jobs/${jobId}/roster`, emp),
  get(`/jobs/${jobId}/earnings`, emp),
  get(`/ratings/mine`, emp).catch(() => null),
  get(`/earnings?limit=10`, wrk).catch(() => null),
]);

const today = await get('/attendance/today', wrk).catch((e) => ({ error: String(e) }));

const evidence = {
  job: {
    publicId: job.publicId,
    title: job.title,
    status: job.status,
    hiredCount: job.hiredCount,
    applicationCount: job.applicationCount,
    addressLine: job.addressLine,
    lat: job.lat,
    lng: job.lng,
    payType: job.payType,
    payAmountPaise: job.payAmountPaise,
    startsOn: job.startsOn,
    endsOn: job.endsOn,
  },
  roster: roster.rows.map((r) => ({
    worker: r.worker.fullName,
    attendance: r.attendance
      ? {
          status: r.attendance.status,
          checkInAt: r.attendance.checkInAt,
          checkOutAt: r.attendance.checkOutAt,
          minutes: r.attendance.minutesWorked ?? r.attendance.workedMinutes ?? null,
          hasProof: Boolean(r.attendance.proofUrl ?? r.attendance.proofAvailable ?? r.attendance.proofCapturedAt),
        }
      : null,
    earningStatus: r.earningStatus,
  })),
  earnings: (earnings.rows ?? earnings.items ?? earnings).map?.((e) => ({
    worker: e.worker?.fullName,
    status: e.status,
    grossPaise: e.grossPaise,
    commissionPaise: e.commissionPaise,
    netPaise: e.netPaise,
    amountPaise: e.amountPaise,
    paidAt: e.paidAt,
  })),
  workerEarnings: empearnings,
  workerToday: today,
  ratings,
};

const fs = await import('node:fs/promises');
await fs.writeFile(new URL('../audit-output/demo-2026-12-13/evidence.json', import.meta.url), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify(evidence.job, null, 1));
console.log('roster:', JSON.stringify(evidence.roster, null, 1));
console.log('earnings:', JSON.stringify(evidence.earnings, null, 1));
console.log('worker today:', JSON.stringify(evidence.workerToday).slice(0, 400));
