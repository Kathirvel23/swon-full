/**
 * UI gate — mock API fixtures (harness only; no app code, no backend).
 *
 * One coherent dataset shared by every screen so lists, detail pages and money
 * figures agree with each other. Employer figures are DERIVED from the same job
 * rows the Host sees, so the summary can never contradict the lists (the defect
 * that made the earlier Earnings capture read ₹1,800 vs ₹1,200.50 + ₹1,570).
 */

const worker = {
  publicId: 'wrk_asha_01',
  fullName: 'Asha R',
  phoneMasked: '+91 90000 00001',
  city: 'Coimbatore',
  areaName: 'Peelamedu',
};

const org = {
  publicId: 'org_balaji_01',
  orgName: 'Sri Balaji Logistics',
  orgType: 'FIRM',
  contactName: 'Karthik S',
  city: 'Coimbatore',
  areaName: 'Peelamedu',
  addressLine: '14/2, Avinashi Road, Peelamedu',
};

const employerCard = (name, rating) => ({
  publicId: `org_${name.toLowerCase().replace(/[^a-z]+/g, '_')}`,
  orgName: name,
  orgType: 'FIRM',
  avgRatingMilli: rating,
  ratingsCount: 42,
  kycBadge: true,
});

const job = (o) => ({
  description:
    'Reporting to the site supervisor. Carry, sort and stack cartons on the loading bay. Safety shoes and gloves provided on site.',
  status: 'OPEN',
  category: { publicId: 'cat_wl', code: 'WAREHOUSE', name: 'Warehouse & Loading' },
  city: 'Coimbatore',
  addressLine: 'Loading bay 2, SIDCO Industrial Estate, Peelamedu',
  coordinatesAvailable: true,
  dayStartTime: '09:00',
  dayEndTime: '18:00',
  workDays: [],
  payType: 'DAY',
  hiredCount: 0,
  applicationCount: 0,
  minExperienceYears: 0,
  requirementsNote: null,
  welfare: [
    { code: 'WATER', label: 'Drinking water', note: null },
    { code: 'MEAL', label: 'One meal', note: null },
  ],
  employer: employerCard('Sri Balaji Logistics', 4600),
  publishedAt: '2026-11-01T04:30:00.000Z',
  cancelReason: null,
  viewerState: { applied: false, hasCrewSeat: false, isOwner: false },
  distanceKm: 3.4,
  viewerBadges: { matchesSkills: true, experienceOk: true, kycOk: true },
  createdAt: '2026-11-01T04:30:00.000Z',
  ...o,
});

export const JOBS = [
  job({
    publicId: 'job_demo_001',
    title: 'Warehouse Loader',
    area: { publicId: 'area_peelamedu', name: 'Peelamedu' },
    startsOn: '2026-11-04',
    endsOn: '2026-11-06',
    payAmountPaise: 65000,
    payLabel: '₹650 / day',
    headcountRequired: 5,
    hiredCount: 3,
    applicationCount: 7,
    skills: [
      { skillId: 'sk_loading', name: 'Loading & unloading' },
      { skillId: 'sk_stock', name: 'Stock handling' },
    ],
    viewerState: { applied: true, applicationStatus: 'HIRED', hasCrewSeat: true, isOwner: false },
  }),
  job({
    publicId: 'job_demo_002',
    title: 'Event Catering Helper',
    description:
      'Serve guests at a wedding reception. Uniform shirt provided. Two shifts with a break between them.',
    status: 'HIRING',
    category: { publicId: 'cat_cat', code: 'CATERING', name: 'Catering Service' },
    area: { publicId: 'area_rspuram', name: 'R.S. Puram' },
    startsOn: '2026-11-08',
    endsOn: '2026-11-08',
    payAmountPaise: 80000,
    payLabel: '₹800 / day',
    headcountRequired: 6,
    hiredCount: 2,
    applicationCount: 11,
    employer: employerCard('Annapoorna Caterers', 4300),
    skills: [{ skillId: 'sk_serve', name: 'Food service' }],
    distanceKm: 6.1,
    viewerState: { applied: true, applicationStatus: 'SHORTLISTED', hasCrewSeat: false, isOwner: false },
  }),
  job({
    publicId: 'job_demo_003',
    title: 'Retail Sales Assistant',
    category: { publicId: 'cat_sales', code: 'SALES', name: 'Sales Assistant' },
    area: { publicId: 'area_gandhipuram', name: 'Gandhipuram' },
    startsOn: '2026-11-05',
    endsOn: '2026-11-20',
    payType: 'TOTAL',
    payAmountPaise: 900000,
    payLabel: '₹9,000 total',
    headcountRequired: 2,
    hiredCount: 1,
    applicationCount: 4,
    employer: employerCard('Karpagam Stores', 4100),
    skills: [{ skillId: 'sk_billing', name: 'Billing' }],
    distanceKm: 8.9,
    viewerState: { applied: true, applicationStatus: 'APPLIED', hasCrewSeat: false, isOwner: false },
  }),
  job({
    publicId: 'job_demo_004',
    title: 'Decoration Crew',
    category: { publicId: 'cat_dec', code: 'DECORATION', name: 'Decoration' },
    area: { publicId: 'area_saibaba', name: 'Saibaba Colony' },
    startsOn: '2026-11-10',
    endsOn: '2026-11-11',
    payAmountPaise: 90000,
    payLabel: '₹900 / day',
    status: 'FILLED',
    headcountRequired: 4,
    hiredCount: 4,
    applicationCount: 9,
    employer: employerCard('Utsav Events', 4500),
    skills: [{ skillId: 'sk_decor', name: 'Stage decoration' }],
    distanceKm: 11.2,
    viewerState: { applied: false, hasCrewSeat: false, isOwner: false },
  }),
];

const EMP = (j, status, extra) => ({
  publicId: `app_${j.publicId}`,
  status,
  source: 'APPLY',
  appliedAt: '2026-11-01T06:15:00.000Z',
  decidedAt: status === 'APPLIED' ? null : '2026-11-02T05:00:00.000Z',
  decisionNote: null,
  job: {
    publicId: j.publicId,
    title: j.title,
    city: j.city,
    areaName: j.area.name,
    startsOn: j.startsOn,
    endsOn: j.endsOn,
    payAmountPaise: j.payAmountPaise,
    payType: j.payType,
    headcountRequired: j.headcountRequired,
    hiredCount: j.hiredCount,
    employerName: j.employer.orgName,
    status: j.status,
  },
  crewSeat: status === 'HIRED' ? 'ACTIVE' : 'NONE',
  ...extra,
});

export const APPLICATIONS = [
  EMP(JOBS[0], 'HIRED'),
  EMP(JOBS[1], 'SHORTLISTED'),
  EMP(JOBS[2], 'APPLIED'),
];

const earning = (o) => ({
  adjustmentPaise: 0,
  adjustmentReason: null,
  currency: 'INR',
  attendanceMinutes: 480,
  approvedAt: '2026-11-02T05:30:00.000Z',
  paidAt: null,
  grossPaise: o.amountPaise,
  commissionPaise: Math.round(o.amountPaise * 0.08),
  netPaise: o.amountPaise - Math.round(o.amountPaise * 0.08),
  commissionRateBp: 800,
  ...o,
});

export const EARNINGS = [
  earning({
    publicId: 'ern_001',
    status: 'PAID',
    amountPaise: 65000,
    paidAt: '2026-11-02T09:00:00.000Z',
    job: { publicId: 'job_demo_001', title: 'Warehouse Loader', startsOn: '2026-11-04', endsOn: '2026-11-06' },
  }),
  earning({
    publicId: 'ern_002',
    status: 'PAID',
    amountPaise: 55000,
    paidAt: '2026-10-29T09:00:00.000Z',
    job: { publicId: 'job_demo_003', title: 'Retail Sales Assistant', startsOn: '2026-10-27', endsOn: '2026-10-28' },
  }),
  earning({
    publicId: 'ern_003',
    status: 'PENDING',
    amountPaise: 80000,
    approvedAt: null,
    job: { publicId: 'job_demo_002', title: 'Event Catering Helper', startsOn: '2026-11-08', endsOn: '2026-11-08' },
  }),
];

export const CATALOG = {
  categories: [
    { publicId: 'cat_wl', code: 'WAREHOUSE', name: 'Warehouse & Loading' },
    { publicId: 'cat_cat', code: 'CATERING', name: 'Catering Service' },
    { publicId: 'cat_sales', code: 'SALES', name: 'Sales Assistant' },
    { publicId: 'cat_dec', code: 'DECORATION', name: 'Decoration' },
    { publicId: 'cat_kit', code: 'KITCHEN', name: 'Kitchen Helper' },
    { publicId: 'cat_pro', code: 'PROMOTIONS', name: 'Promotions & Field Sales' },
  ],
  skills: [
    { publicId: 'sk_loading', name: 'Loading & unloading' },
    { publicId: 'sk_stock', name: 'Stock handling' },
    { publicId: 'sk_serve', name: 'Food service' },
    { publicId: 'sk_billing', name: 'Billing' },
    { publicId: 'sk_decor', name: 'Stage decoration' },
  ],
  cities: [{ name: 'Coimbatore', areas: [{ publicId: 'area_peelamedu', name: 'Peelamedu' }] }],
  areas: [
    { publicId: 'area_peelamedu', name: 'Peelamedu', city: 'Coimbatore' },
    { publicId: 'area_rspuram', name: 'R.S. Puram', city: 'Coimbatore' },
    { publicId: 'area_gandhipuram', name: 'Gandhipuram', city: 'Coimbatore' },
    { publicId: 'area_saibaba', name: 'Saibaba Colony', city: 'Coimbatore' },
  ],
};

const workerProfile = {
  publicId: worker.publicId,
  fullName: worker.fullName,
  photoUrl: null,
  city: worker.city,
  area: { publicId: 'area_peelamedu', name: 'Peelamedu' },
  bio: 'Warehouse and event crew. Available for daily shifts across Coimbatore.',
  experienceYears: 4,
  openToWork: true,
  workType: 'DAILY',
  skills: [
    { skillId: 'sk_loading', name: 'Loading & unloading', yearsHint: 4 },
    { skillId: 'sk_stock', name: 'Stock handling', yearsHint: 3 },
  ],
  avgRatingMilli: 4600,
  ratingsCount: 12,
  jobsDoneCount: 18,
  profileCompletePct: 92,
  kycBadge: true,
  availability: [
    { publicId: 'av_1', date: '2026-11-04', fromTime: '09:00', toTime: '18:00', areaId: 'area_peelamedu' },
  ],
};

export const ME_WORKER = {
  account: {
    publicId: worker.publicId,
    role: 'worker',
    phoneMasked: worker.phoneMasked,
    status: 'ACTIVE',
  },
  workerProfile,
  org: null,
  notificationPrefs: { pushEnabled: true, smsEnabled: true, quietHours: null },
};

export const ME_EMPLOYER = {
  account: {
    publicId: org.publicId,
    role: 'employer',
    phoneMasked: '+91 90000 00002',
    status: 'ACTIVE',
  },
  workerProfile: null,
  org: {
    publicId: org.publicId,
    orgName: org.orgName,
    orgType: org.orgType,
    contactName: org.contactName,
    city: org.city,
    area: { publicId: 'area_peelamedu', name: 'Peelamedu' },
    addressLine: org.addressLine,
    verificationStatus: 'VERIFIED',
    avgRatingMilli: 4600,
    ratingsCount: 42,
    jobsPostedCount: 6,
    completenessPct: 88,
  },
  notificationPrefs: { pushEnabled: true, smsEnabled: true, quietHours: null },
};

const crewer = (o) => ({
  status: 'ACTIVE',
  hiredAt: '2026-11-02T05:00:00.000Z',
  releasedAt: null,
  releasedReason: null,
  ...o,
});

export const QUEUE = [
  {
    application: {
      publicId: 'app_job_demo_001_w1',
      status: 'APPLIED',
      source: 'APPLY',
      appliedAt: '2026-11-01T07:10:00.000Z',
      decidedAt: null,
      decisionNote: null,
      coverNote: 'Worked 3 years in a SIDCO warehouse. Can start tomorrow morning.',
      worker: {
        publicId: 'wrk_vel_02',
        fullName: 'Velmurugan K',
        photoUrl: null,
        avgRatingMilli: 4500,
        ratingsCount: 9,
        jobsDoneCount: 14,
        kycBadge: true,
        skills: [{ skillId: 'sk_loading', name: 'Loading & unloading' }],
      },
      conflictWarning: false,
    },
  },
  {
    application: {
      publicId: 'app_job_demo_001_w2',
      status: 'SHORTLISTED',
      source: 'APPLY',
      appliedAt: '2026-11-01T08:40:00.000Z',
      decidedAt: '2026-11-02T04:20:00.000Z',
      decisionNote: null,
      coverNote: null,
      worker: {
        publicId: 'wrk_priya_03',
        fullName: 'Priya M',
        photoUrl: null,
        avgRatingMilli: 4800,
        ratingsCount: 21,
        jobsDoneCount: 33,
        kycBadge: true,
        skills: [
          { skillId: 'sk_stock', name: 'Stock handling' },
          { skillId: 'sk_loading', name: 'Loading & unloading' },
        ],
      },
      conflictWarning: false,
    },
  },
  {
    application: {
      publicId: 'app_job_demo_001_w3',
      status: 'WAITLISTED',
      source: 'QUICK_MATCH',
      appliedAt: '2026-11-01T09:05:00.000Z',
      decidedAt: '2026-11-02T04:25:00.000Z',
      decisionNote: 'Backup for the Monday shift',
      coverNote: null,
      worker: {
        publicId: 'wrk_suresh_04',
        fullName: 'Suresh Babu',
        photoUrl: null,
        avgRatingMilli: 4100,
        ratingsCount: 4,
        jobsDoneCount: 6,
        kycBadge: false,
        skills: [{ skillId: 'sk_loading', name: 'Loading & unloading' }],
      },
      conflictWarning: true,
    },
  },
];

export const CREW = {
  items: [
    crewer({
      publicId: 'crew_1',
      applicationPublicId: 'app_job_demo_001_w1',
      worker: {
        publicId: 'wrk_vel_02',
        fullName: 'Velmurugan K',
        photoUrl: null,
        avgRatingMilli: 4500,
        ratingsCount: 9,
        experienceYears: 3,
        skills: [{ skillId: 'sk_loading', name: 'Loading & unloading' }],
        kycBadge: true,
      },
    }),
    crewer({
      publicId: 'crew_2',
      status: 'COMPLETED',
      applicationPublicId: 'app_job_demo_001_w2',
      worker: {
        publicId: 'wrk_priya_03',
        fullName: 'Priya M',
        photoUrl: null,
        avgRatingMilli: 4800,
        ratingsCount: 21,
        experienceYears: 5,
        skills: [{ skillId: 'sk_stock', name: 'Stock handling' }],
        kycBadge: true,
      },
    }),
    crewer({
      publicId: 'crew_3',
      applicationPublicId: 'app_job_demo_001_w3',
      worker: {
        publicId: 'wrk_asha_01',
        fullName: 'Asha R',
        photoUrl: null,
        avgRatingMilli: 4600,
        ratingsCount: 12,
        experienceYears: 4,
        skills: [{ skillId: 'sk_loading', name: 'Loading & unloading' }],
        kycBadge: true,
      },
    }),
  ],
  summary: { seatsRequired: 5, seatsFilled: 3, seatsReleased: 0, jobStatus: 'OPEN' },
};

export const ROSTER = {
  date: '2026-11-03',
  rows: [
    {
      worker: { publicId: 'wrk_vel_02', fullName: 'Velmurugan K', photoUrl: null, crewStatus: 'ACTIVE' },
      attendance: {
        publicId: 'att_1',
        status: 'APPROVED',
        workDate: '2026-11-03',
        checkInAt: '2026-11-03T03:32:00.000Z',
        checkOutAt: null,
        checkSource: 'QR',
        durationMinutes: null,
        correctionReason: null,
      },
      earningStatus: 'PENDING',
    },
    {
      worker: { publicId: 'wrk_priya_03', fullName: 'Priya M', photoUrl: null, crewStatus: 'ACTIVE' },
      attendance: {
        publicId: 'att_2',
        status: 'PRESENT',
        workDate: '2026-11-03',
        checkInAt: '2026-11-03T03:41:00.000Z',
        checkOutAt: null,
        checkSource: 'QR',
        durationMinutes: null,
        correctionReason: null,
      },
      earningStatus: 'PENDING',
    },
    {
      worker: { publicId: 'wrk_asha_01', fullName: 'Asha R', photoUrl: null, crewStatus: 'ACTIVE' },
      attendance: null,
      earningStatus: 'NONE',
    },
  ],
};

export const TODAY = {
  token: null,
  record: null,
  job: { publicId: 'job_demo_001', title: 'Warehouse Loader', city: 'Coimbatore', areaName: 'Peelamedu' },
  workDate: '2026-11-03',
};

export const JOB_EARNINGS = EARNINGS.filter((e) => e.job.publicId === 'job_demo_001');

export const NOTIFICATIONS = [
  {
    publicId: 'ntf_1',
    eventKey: 'APPLICATION_HIRED',
    titleKey: 'notif.hired.title',
    bodyParams: { jobTitle: 'Warehouse Loader' },
    context: { type: 'job', publicId: 'job_demo_001' },
    readAt: null,
    createdAt: '2026-11-02T05:10:00.000Z',
  },
  {
    publicId: 'ntf_2',
    eventKey: 'PAYMENT_PAID',
    titleKey: 'notif.paid.title',
    bodyParams: { amount: '₹650' },
    context: { type: 'earning', publicId: 'ern_001' },
    readAt: null,
    createdAt: '2026-11-02T09:05:00.000Z',
  },
  {
    publicId: 'ntf_3',
    eventKey: 'APPLICATION_SHORTLISTED',
    titleKey: 'notif.shortlisted.title',
    bodyParams: { jobTitle: 'Event Catering Helper' },
    context: { type: 'job', publicId: 'job_demo_002' },
    readAt: '2026-11-02T10:00:00.000Z',
    createdAt: '2026-11-02T04:22:00.000Z',
  },
  {
    publicId: 'ntf_4',
    eventKey: 'KYC_VERIFIED',
    titleKey: 'notif.kyc.title',
    bodyParams: {},
    context: { type: 'kyc', publicId: 'kyc_01' },
    readAt: '2026-11-01T12:00:00.000Z',
    createdAt: '2026-11-01T09:30:00.000Z',
  },
];

export const KYC = {
  submission: {
    publicId: 'kyc_01',
    status: 'VERIFIED',
    idType: 'AADHAAR',
    idNumberMasked: 'XXXX XXXX 4412',
    attempts: 1,
    maxAttempts: 3,
    rejectionReason: null,
    documents: [
      { publicId: 'doc_1', docType: 'ID_FRONT', uploadedAt: '2026-10-30T06:00:00.000Z', sizeBytes: 412000, mime: 'image/jpeg' },
      { publicId: 'doc_2', docType: 'SELFIE', uploadedAt: '2026-10-30T06:01:00.000Z', sizeBytes: 288000, mime: 'image/jpeg' },
    ],
    submittedAt: '2026-10-30T06:02:00.000Z',
    decidedAt: '2026-11-01T09:30:00.000Z',
    createdAt: '2026-10-30T05:58:00.000Z',
  },
};

export const PAYOUTS = [
  {
    publicId: 'po_1',
    status: 'PAID',
    amountPaise: 65000,
    currency: 'INR',
    providerTransferId: 'tr_mock_88121',
    failureReason: null,
    jobPublicId: 'job_demo_001',
    jobTitle: 'Warehouse Loader',
    earningPublicId: 'ern_001',
    createdAt: '2026-11-02T09:00:00.000Z',
    paidAt: '2026-11-02T09:04:00.000Z',
  },
  {
    publicId: 'po_2',
    status: 'PAID',
    amountPaise: 55000,
    currency: 'INR',
    providerTransferId: 'tr_mock_87990',
    failureReason: null,
    jobPublicId: 'job_demo_003',
    jobTitle: 'Retail Sales Assistant',
    earningPublicId: 'ern_002',
    createdAt: '2026-10-29T09:00:00.000Z',
    paidAt: '2026-10-29T09:03:00.000Z',
  },
];

export const COMPLAINTS = [
  {
    publicId: 'cmp_1',
    status: 'IN_REVIEW',
    category: 'PAYMENT',
    subject: 'Short payment for the 28 Oct shift',
    body: 'The shift was 9 hours but only 8 hours were paid.',
    createdAt: '2026-10-31T10:00:00.000Z',
    repliedAt: null,
    reply: null,
    job: { publicId: 'job_demo_003', title: 'Retail Sales Assistant' },
  },
];

export const OFFERS = [
  {
    publicId: 'qm_1',
    status: 'PENDING',
    job: {
      publicId: 'job_demo_001',
      title: 'Warehouse Loader',
      city: 'Coimbatore',
      areaName: 'Peelamedu',
      payAmountPaise: 65000,
      payType: 'DAY',
      employerName: 'Sri Balaji Logistics',
    },
    requirementSnapshot: 'Warehouse & Loading · 1 day · Peelamedu',
    windowStart: '2026-11-04T03:30:00.000Z',
    windowEnd: '2026-11-04T12:30:00.000Z',
    respondBy: '2026-11-03T16:00:00.000Z',
    respondedAt: null,
    distanceBand: 'NEAR',
    expiringSoon: true,
    reasonCodes: ['SKILL_MATCH', 'NEARBY', 'GOOD_RATING'],
  },
  {
    publicId: 'qm_2',
    status: 'PENDING',
    job: {
      publicId: 'job_demo_002',
      title: 'Event Catering Helper',
      city: 'Coimbatore',
      areaName: 'R.S. Puram',
      payAmountPaise: 80000,
      payType: 'DAY',
      employerName: 'Annapoorna Caterers',
    },
    requirementSnapshot: 'Catering Service · 1 day · R.S. Puram',
    windowStart: '2026-11-08T04:00:00.000Z',
    windowEnd: '2026-11-08T15:00:00.000Z',
    respondBy: '2026-11-05T12:00:00.000Z',
    respondedAt: null,
    distanceBand: 'MID',
    expiringSoon: false,
    reasonCodes: ['SKILL_MATCH', 'RELIABILITY'],
  },
];

export const RATING_SUMMARY = {
  avgRatingMilli: 4600,
  ratingsCount: 12,
  distribution: { 5: 8, 4: 3, 3: 1, 2: 0, 1: 0 },
  recent: [],
};

export const RATINGS_PENDING = [
  { publicId: 'job_demo_001', title: 'Warehouse Loader', employerName: 'Sri Balaji Logistics', endsOn: '2026-11-06' },
];

export const EVENT_STAFF = {
  publicId: 'evt_1',
  jobPublicId: 'job_demo_002',
  jobTitle: 'Event Catering Helper',
  venue: 'Annapoorna Convention Hall, R.S. Puram',
  date: '2026-11-08',
  shiftStart: '09:30',
  shiftEnd: '18:00',
  crewCount: 6,
  seatsFilled: 2,
  status: 'OPEN',
};

/** Employer home summary — derived from the same rows the lists render. */
export const EMPLOYER_SUMMARY = {
  seatsRequired: JOBS.reduce((n, j) => n + j.headcountRequired, 0),
  seatsFilled: JOBS.reduce((n, j) => n + j.hiredCount, 0),
  openSeats: JOBS.reduce((n, j) => n + (j.headcountRequired - j.hiredCount), 0),
  applicationsWaiting: 7,
  earningsReadyToApprove: {
    paise: EARNINGS.filter((e) => e.status === 'PENDING').reduce((n, e) => n + e.amountPaise, 0),
    count: EARNINGS.filter((e) => e.status === 'PENDING').length,
  },
  attendanceToday: {
    checkedIn: 2,
    expected: 3,
    absent: [{ jobPublicId: 'job_demo_001', jobTitle: 'Warehouse Loader', names: ['Asha R'] }],
  },
};

export const MATCH_RESULT = {
  jobPublicId: 'job_demo_001',
  weightsVersion: 3,
  logId: 'mlog_1',
  ignoredCount: 4,
  takenMs: 42,
  candidates: [
    {
      workerPublicId: 'wrk_vel_02',
      score: 91,
      distanceBand: 'NEAR',
      signals: {
        proximityMilli: 950,
        skillMatchMilli: 1000,
        reliabilityMilli: 880,
        ratingMilli: 900,
        recencyMilli: 700,
        availabilityMilli: 1000,
        overlapMilli: 1000,
      },
      reasonCodes: ['SKILL_MATCH', 'NEARBY'],
    },
    {
      workerPublicId: 'wrk_priya_03',
      score: 87,
      distanceBand: 'NEAR',
      signals: {
        proximityMilli: 900,
        skillMatchMilli: 1000,
        reliabilityMilli: 940,
        ratingMilli: 960,
        recencyMilli: 760,
        availabilityMilli: 900,
        overlapMilli: 1000,
      },
      reasonCodes: ['SKILL_MATCH', 'RELIABILITY'],
    },
  ],
};

export const UPLOAD_TICKET = {
  uploadUrl: 'http://localhost:3000/api/v1/kyc/upload/tkt_1',
  documentId: 'doc_new',
  maxBytes: 5000000,
  expiresSec: 600,
};

export const WORKER_ACCOUNT = {
  publicId: worker.publicId,
  role: 'worker',
  status: 'ACTIVE',
  phoneMasked: worker.phoneMasked,
  isNewAccount: false,
  profileCompletePct: 92,
  kycStatus: 'VERIFIED',
};

export const EMPLOYER_ACCOUNT = {
  publicId: org.publicId,
  role: 'employer',
  status: 'ACTIVE',
  phoneMasked: '+91 90000 00002',
  isNewAccount: false,
  profileCompletePct: 88,
  kycStatus: 'VERIFIED',
};

export const TOKEN_PAIR = {
  accessToken: 'harness-access-token',
  refreshToken: 'harness-refresh-token',
  tokenType: 'Bearer',
  expiresInSec: 86400,
};
