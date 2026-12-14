# DigiLocker — Use Case Submission (SWON / WorkBridge)

Status: DRAFT ready to paste into the DigiLocker Partner Portal
Portal: https://partners.apisetu.gov.in  (Requestor / Requester role)
Prepared: 2026-11-29

---

## PART 0 — What DigiLocker actually asks for (so we answer the right thing)

From the NeGD/MeitY "Partner Organisation Onboarding SOP":

1. Register the organisation on the Partner Portal with an **official-domain email**
   (personal Gmail/Outlook IDs are rejected outright).
2. Verify the entity with CIN / GSTIN / PAN / Udyam, authenticated by the **Nodal Officer
   using Aadhaar OTP**.
3. Declare whether we are an **Aggregator** or an **End User** partner, and give an
   **escalation matrix (L1 / L2 / L3)**.
4. Register a **server-based digital signature** (needed for API integration).
5. Submit **use case details + proposed integration flow / user journey**. This is the
   part that gets vetted line by line by a BDM and then a committee. The SOP says:
   *"Use case details provided should be thoroughly submitted and no deviation shall be
   allowed."* → whatever we write here is what we are allowed to build. Nothing temporary
   or "for testing" is approved.
6. Share a **demo flow + test data** before go-live, then appear for a telephonic/video
   verification call.
7. Submit periodic usage reports after go-live.

So "the use case" is not a free-form essay. It is judged on six things:

| # | What the reviewer checks | Where it goes in the form |
|---|---|---|
| 1 | Who we are and what the business does | Organisation profile |
| 2 | The exact problem being solved | Purpose / use case summary |
| 3 | Exactly **which documents** we will pull, and why each one | Requested document list |
| 4 | The **step-by-step user journey**, including the consent screen | Integration flow |
| 5 | What we store, for how long, who sees it (DPDP Act 2023) | Data handling declaration |
| 6 | Volumes + security controls | Scale & security |

Anything vague on items 3–5 is the usual rejection reason. Part 1 below answers all six
for SWON.

---

## PART 1 — Use Case document for SWON (paste-ready)

### 1. Organisation

- Legal name: WorkBridge (operating brand: **SWON**) — [FILL: exact registered entity name]
- Entity type: Private Limited / LLP — [FILL]
- CIN / GSTIN / PAN / Udyam: [FILL]
- Registered address: Coimbatore, Tamil Nadu — [FILL full address]
- Official email for the portal: [FILL — must be on our own domain, e.g. ops@swon.in]
- Nodal Officer (name, designation, mobile, email): [FILL]
- Escalation matrix L1 / L2 / L3 (name + phone + email each): [FILL]
- Partner category declared: **End User** (we consume documents for our own platform,
  we do not resell or redistribute them to third parties)
- Website / app: swon.in — Android app "SWON" (Expo/React Native)

### 2. What our business does (2 lines)

SWON is a verified temporary-workforce marketplace for Coimbatore and Tiruppur. Workers
(gig, shift, delivery, driver and helper roles) create a profile and apply to short-term
jobs posted by local employers; employers pay through the platform and the worker is paid
to their bank account. Both sides must be identity-verified before a job can be posted or
accepted, because the platform handles money and places unknown people at employer
premises.

### 3. Problem statement

Today verification is manual: the worker uploads phone photos of a PAN / Voter ID /
Driving Licence / Passport, and an operations reviewer eyeballs it and approves or rejects.
This has three problems:

- Photos can be edited or borrowed; our reviewer cannot detect a forged document.
- A human review queue delays a worker's first job by hours-to-days.
- We hold photo copies of ID documents, which is more personal data at rest than the
  purpose actually needs.

DigiLocker lets us replace the photo with the **digitally signed, issuer-published
original**, verify the signature, and store only the verified attributes we need.

### 4. Requested documents (and why, per document)

| DigiLocker document | Who | Why we need exactly this |
|---|---|---|
| PAN Verification Record (PANCR) | Worker | Confirms legal name + PAN for payout and TDS/194-series compliance. Already the primary ID type in our KYC. |
| Driving Licence (DRVLC) | Worker (only for driver / delivery roles) | Proves the worker is licensed to drive the vehicle for the specific job category. Not requested for non-driving roles. |
| Aadhaar (demographic / masked) | Worker | Name, DOB, gender, photo and masked Aadhaar for identity + age-eligibility (18+) checks. We do **not** ask for or store the full Aadhaar number, and we do not do biometric/UIDAI eKYC at this stage. |
| Udyam Registration Certificate | Employer | Confirms the hiring business is a genuine registered MSME. Today the employer types the Udyam number by hand and we check it manually. |

No other document types are requested. We are not asking for educational certificates,
vehicle RC, or family details.

### 5. User journey (what a reviewer will see in the demo)

Worker side — signup / KYC:

1. Worker registers with mobile + OTP, then opens **Profile → Verification → Verify with
   DigiLocker**.
2. Before redirect we show our own consent screen: what will be fetched, the purpose
   ("identity verification for job eligibility and payouts"), that the data is stored
   encrypted and used only for verification, and a link to our privacy policy. Tapping
   "I agree" records consent with version, timestamp, IP hash and the exact wording
   snapshot (already implemented in `kyc_consent`).
3. The app opens the DigiLocker authorisation URL (OAuth 2.0, PKCE) in the system browser.
   The worker logs into DigiLocker and sees the **DigiLocker-generated consent screen**
   listing the same documents.
4. DigiLocker redirects back to our registered callback with an authorisation code.
5. Our backend exchanges the code for a token, fetches the selected document(s) as
   signed XML/PDF, **verifies the issuer's digital signature**, and extracts only:
   name, DOB, gender, masked Aadhaar (or PAN / DL number), photo, issuer, issued date.
6. We compare the extracted name against the worker's profile name. Match → KYC marked
   VERIFIED automatically, worker can apply to jobs immediately. Mismatch → falls back to
   the existing manual review queue with the discrepancy noted.
7. The raw DigiLocker file is **not** kept. We store the extracted attributes, a hash of
   the file for audit, the issuer and verification timestamp. The stored document images
   for that submission are deleted on success.

Employer side — MSME check:

1. Employer opens **Company → Verification → Fetch Udyam certificate from DigiLocker**.
2. Same consent → DigiLocker → callback flow.
3. We extract enterprise name, Udyam number, organisation type, date of registration,
   compare against the profile, and mark the MSME check VERIFIED. Job publishing stays
   blocked until this and the employer's own KYC are both verified.

Failure / expiry handling: an expired token, user-cancelled consent, or a document not
present in the worker's DigiLocker account shows a plain message and offers the existing
manual upload path, so no user is dead-ended.

### 6. Data handling and DPDP Act 2023

- **Consent**: two consents — ours (purpose-specific, versioned, revocable) and
  DigiLocker's own OAuth consent. No fetch happens without both.
- **Purpose limitation**: documents are used only for identity/eligibility verification
  and statutory payout compliance. Not used for marketing, profiling, or sold/shared.
- **Storage**: only extracted attributes + file hash + issuer + timestamp. Raw files
  deleted after processing. ID numbers stored app-layer encrypted; a SHA-256 hash is kept
  for duplicate/fraud detection.
- **Access**: verification records visible to the worker, to our ops reviewers (view is
  logged in `document_access_log`), and never to employers — an employer only ever sees
  a "Verified" badge, never the document or the number.
- **Retention**: verification record kept while the account is active, plus the statutory
  period required for payout/tax records; then purged. Raw files: not retained.
- **Revocation / grievance**: worker can withdraw consent and request deletion from
  in-app support; deletion completes within the DPDP timelines; a named Grievance Officer
  is published in the privacy policy.
- **Aggregator declaration**: we are an End User partner. Documents are never passed to
  any third party, API, or client.

### 7. Volumes and security

- Expected volume at launch: [FILL — e.g. 300–500 worker verifications/month, 30–60
  employer Udyam checks/month, growing with city expansion].
- Transport: HTTPS/TLS 1.2+ only. Tokens in server-side env, never in the app bundle.
- Signature verification of every fetched document before we trust any field.
- Rate limiting and per-account attempt caps on the verification endpoints.
- Audit log of every fetch, view and deletion.
- Signing of a server-based digital signature certificate for API authentication.
- Inactive API credentials rotated/disabled if unused for 90 days.

### 8. Demo and test plan

- Sandbox demo on request: worker KYC (success path, name-mismatch path, consent-denied
  path) and employer Udyam fetch, using test accounts.
- Test data set (masked IDs, screenshots of each screen, sample signed XML) shared with
  the DigiLocker onboarding team before go-live.

### 9. Contact

- Nodal Officer: [FILL] · Technical contact: [FILL] · Grievance Officer: [FILL]

---

## PART 2 — What only you can fill in

1. Exact legal entity name, CIN/GSTIN/PAN/Udyam on the registration certificates.
2. An email on an official domain (not Gmail) — the portal rejects personal domains.
3. Nodal Officer + L1/L2/L3 escalation names and numbers.
4. Real launch volumes (approximate is fine, but it must be a number).
5. Server-based Digital Signature Certificate (Class 3, organisation) if we do not have
   one yet — this takes a few days to procure and is required before integration.

Total pasted text: Parts 1.1–1.9. Everything in [FILL] must be replaced before submitting;
the rest is final wording that matches what is already built in the backend
(`kyc_submission`, `kyc_document`, `kyc_consent`, `document_access_log`,
`employer_verification`).
