# USE CASE SUBMISSION — DIGILOCKER REQUESTER INTEGRATION

Document ref: SWON/DL/UC/2026-01
Version: 1.0
Date: 29 November 2026
Classification: Confidential — for DigiLocker onboarding review

Submitted to
The DigiLocker Onboarding Team
National e-Governance Division, Ministry of Electronics and Information Technology
New Delhi

Subject: Application for Requestor (requester) onboarding and API access — SWON
temporary-workforce marketplace, Coimbatore and Tiruppur, Tamil Nadu

---

## 1. Applicant organisation

WorkBridge operates the marketplace product SWON, a web and Android platform that connects
verified temporary workers with local employers in Coimbatore and Tiruppur. The company is
registered in Tamil Nadu and is an MSME registered on the Udyam portal. The full statutory
particulars, registered address and authorised signatory details are set out in Annexure A
and correspond exactly to the registration certificates accompanying this application.

Partner category applied for: End User (Requester).

The organisation is not an aggregator. Documents fetched under this integration are used
only inside the SWON platform for the purposes stated in Section 3, and are never
re-distributed, resold, or passed to any client, employer or third party.

## 2. The platform

SWON connects two sides of the local labour market.

Workers looking for short-term work: masons, carpenters, painters, electricians, plumbers,
welders, loaders, drivers, housekeeping and kitchen staff.

Employers: shops, workshops, construction contractors, event organisers, warehouses and
small factories that need people for a shift, a day or a week.

A worker creates a profile with trade, age and area. An employer posts a job with a date,
wage and site. The platform matches them, records attendance at the site, collects payment
from the employer and pays the worker to their bank account.

Because the platform moves money and sends unknown people to an employer's premises, both
sides are identity-verified before a job can be posted or accepted. That is the process
this integration replaces.

## 3. Purpose of the integration

Verification today is manual. A worker photographs a PAN card, Voter ID, Driving Licence or
Passport, uploads the front and back plus a selfie, and an operations reviewer compares the
photo with the typed ID number before approving. Three problems follow.

First, a photograph of a document proves nothing about the document itself. Edited or
borrowed documents can pass a human eye.

Second, review is queued work, so a worker's first earning is delayed by hours or days with
no visibility of why.

Third, we end up holding photo copies of identity documents, which is more personal data at
rest than the purpose requires.

Fetching the issuer-published, digitally signed document from the worker's own DigiLocker
account removes all three. The signature is verifiable, the data stays under the worker's
control until they consent, and we keep attributes instead of images.

## 4. Scope

In scope: worker identity verification during sign-up and re-verification after a profile
change; employer (hirer) MSME verification before the employer can publish jobs; consent
capture, signature verification, attribute extraction and audit logging inside the SWON
backend.

Out of scope: Aadhaar eKYC through UIDAI, whether biometric or OTP-based, is not requested
in this application. Documents will not be used for marketing, profiling, credit assessment
or resale. No document will be fetched on behalf of an employer or any party other than the
account holder. There is no bulk or scheduled fetching; every fetch follows a live user
consent.

## 5. Documents requested and justification

| Document | Whom | Why this document, and only this document |
|---|---|---|
| Aadhaar (issued e-Aadhaar: demographic data and masked number) | Worker | Legal name, date of birth, gender, photograph and masked Aadhaar. Date of birth is required because the platform may not engage a worker below 18. Masked Aadhaar is sufficient for identity matching; the full number is neither requested nor stored. |
| PAN Verification Record | Worker | Confirms legal name against PAN, the identifier used in payout records and statutory reporting. The worker already submits PAN today; DigiLocker replaces the photograph with the verified record. |
| Driving Licence | Worker, only for roles that require driving a vehicle | Proves the worker holds a licence for the vehicle class the job needs. Not requested for any other role. |
| Udyam Registration Certificate | Employer | Confirms the hiring business is registered and that the Udyam number matches the business name. Today the employer types the number and an operator checks the Udyam portal by hand. |

No other document type is requested. Education certificates, vehicle RC and family details
are outside the scope of this integration.

## 6. Integration design

Standard DigiLocker requester flow over OAuth 2.0, with no deviation.

1. The worker taps "Verify with DigiLocker". The SWON backend generates a state value and a
   PKCE code verifier, and opens the DigiLocker authorisation URL in the system browser.
2. The worker authenticates with DigiLocker and reviews the DigiLocker consent screen,
   which lists the documents being requested.
3. DigiLocker redirects to the registered callback URL with an authorisation code.
4. The backend validates state, exchanges the code for an access token, and calls the
   issued-documents and file endpoints for the consented document.
5. Every fetched file is validated before use. The issuer signature on the XML or PDF is
   verified against the issuer certificate, the document type and issuer are recorded, and
   only the fields listed in Section 8 are read out.
6. Extracted attributes are compared with the profile. A match completes verification. A
   mismatch, a missing document, an expired token or a cancelled consent routes the user to
   the existing manual review path, so nobody is blocked from earning.

The mobile app never holds a DigiLocker token. Only the backend does, in the server
environment; tokens are never written to the app bundle or to device storage.

## 7. User journey

Worker:

1. Registration with mobile number and OTP.
2. Profile: name, date of birth, trades, area.
3. Verification screen. Our own consent notice is shown before the redirect, in the
   worker's language, stating what will be fetched, why, how long it is kept and how to
   withdraw consent. The worker taps "I agree".
4. DigiLocker sign-in, then DigiLocker's own consent screen.
5. Return to the app. Name and date of birth are matched automatically and the verification
   badge appears on the profile.
6. If anything fails, the worker sees one plain sentence and the option to upload documents
   manually instead.

Employer:

1. Business step: organisation name and contact name.
2. Location step: area chosen from the map or from a list.
3. Udyam step: "Fetch Udyam certificate from DigiLocker", same consent sequence. On success
   the enterprise name, Udyam number and registration date are compared with the profile
   and the MSME check is marked verified. Job publishing stays blocked until this and the
   employer's own KYC are both verified.

## 8. Data fields extracted

Worker, from Aadhaar: name, date of birth, gender, masked Aadhaar (last four digits),
photograph, issuer, document issue date.

Worker, from PAN Verification Record: name, PAN, record status, issuer, date.

Worker, from Driving Licence: name, licence number, vehicle classes, validity, issuer.

Employer, from Udyam: enterprise name, Udyam number, organisation type, date of
registration, district and state.

Nothing else is parsed from the documents, and no document is stored whole.

## 9. Consent

Two consents are captured for every fetch: SWON's own purpose-specific consent, recorded
with version, timestamp, IP hash and the exact wording the user accepted, and DigiLocker's
consent screen. Consent wording is versioned; a change to the wording requires a new version
and fresh consent from every user on their next verification.

Sample of the notice shown before the redirect:

> SWON will fetch your Aadhaar, PAN and, if you drive, your Driving Licence from your
> DigiLocker account. We use them to confirm your identity and age before you take jobs,
> and your PAN for payout records. We keep your name, date of birth, masked Aadhaar, PAN
> and licence number, and a verification timestamp. We do not keep the document images. We
> never show your documents or ID numbers to employers; they see only a verified badge. You
> can withdraw this consent at any time in Profile, or by writing to the grievance officer.

## 10. Storage, retention and deletion

Raw fetched files are deleted within 24 hours of extraction, in all cases.

Extracted attributes are held while the account is active, because identity is checked on
every job.

Verification records linked to a payout are retained for eight years from the last payout,
as required for financial records, and then purged.

A SHA-256 hash of the fetched file is retained for audit and duplicate detection. The hash
cannot be reversed into the document.

ID numbers are encrypted at the application layer with a key held outside the database. A
separate salted hash allows duplicate detection without decryption.

Account deletion removes extracted attributes within 30 days, except the payout-linked
records that law requires us to keep.

## 11. Access control and audit

Verification records are visible to the account holder and to SWON operations reviewers
only. Every view or download of a stored document is written to an append-only access log
with actor, action and time. The database role used by the application has no permission to
update or delete audit rows. Employers see a verified badge and nothing else. No external
party or API can query our verification data.

## 12. Security controls

All traffic over TLS 1.2 or above; no document is transferred over plain HTTP.

OAuth tokens live server-side only, are short-lived and are rotated.

Issuer signature verification is performed before any field is trusted.

Verification endpoints are rate limited and attempt-capped; repeated failures are flagged
for review.

Backups are encrypted and the restore procedure is tested before go-live.

A server-based digital signature certificate is used for API authentication.

Credentials and certificates are stored outside the code repository, and dormant
credentials are disabled within 90 days.

## 13. Volumes

At launch, across Coimbatore and Tiruppur:

- Worker verifications: approximately 500 per month, peaking at 40 in a day.
- Employer Udyam verifications: approximately 75 per month.
- Expected within six months, as a third city is added: approximately 1,500 worker
  verifications and 200 employer verifications per month.

Each verification is one consent and one document fetch. There are no background or bulk
fetches.

## 14. Testing and go-live

Before go-live we will demonstrate, on a test account and with masked data: a successful
worker verification, a name mismatch, a worker who cancels consent, a document not present
in the account, and an employer Udyam fetch. Screenshots of each screen and a sample signed
document accompany this submission. We will appear for the onboarding verification call
with the technical and compliance contacts listed in Annexure A.

After go-live we will submit usage reports at the frequency requested by the DigiLocker
team, and report any security incident involving fetched documents within 24 hours.

## 15. Support and escalation

Level 1 handles user-facing verification failures on business days between 10:00 and 19:00
IST, with a first response within four working hours. Level 2 handles integration and
callback failures, with a first response within eight working hours. Level 3 is the
technical owner, reachable within 24 hours for production incidents.

## 16. Declarations

We declare that:

1. The documents requested are limited to those listed in Section 5 and are necessary for
   the stated purpose.
2. Data fetched will not be retained beyond the periods in Section 10, and will not be
   shared with any third party, including employers on the platform.
3. Consent will be obtained for every fetch, and withdrawal of consent will stop further
   fetches for that user.
4. The integration will comply with the Digital Personal Data Protection Act 2023, the
   Information Technology Act 2000 and its rules, and the Aadhaar Act 2016 restrictions on
   storage and sharing of Aadhaar data.
5. No deviation from the use case described in this document will be made without prior
   written approval from the DigiLocker team.
6. Usage reports and incident notifications will be submitted as required.

For WorkBridge (SWON)

Authorised signatory: ______________________________

Name and designation: ______________________________

Place: Coimbatore, Tamil Nadu

Date: ______________________________

Company seal:

---

## Annexure A — Entity particulars

These entries are transcribed from the registration certificates attached to the
application. They are grouped here so the reviewing officer can match them against the
portal record in one pass.

| Field | Entry | Format |
|---|---|---|
| Legal name, as on the GST certificate | | Full registered name |
| Constitution | | Private Limited / LLP / Proprietorship |
| CIN, if a company | | 21 characters |
| Udyam registration number | | UDYAM-TN-01-0000000 |
| GSTIN | | 15 characters, beginning 33 for Tamil Nadu |
| PAN of the entity | | 10 characters |
| Registered office address with PIN | | |
| Portal email | | on the swon.in domain, not a personal mailbox |
| Website and app | swon.in · Android app "SWON" (com.swon.app) | |
| Nodal officer, name and designation | | |
| Nodal officer, mobile | | +91, the number registered on the portal |
| Nodal officer, email | | official domain |
| Technical contact, name and email | | |
| Grievance officer, name and email | | as published in the privacy policy |
| Escalation L1, name, phone, email | | |
| Escalation L2, name, phone, email | | |
| Escalation L3, name, phone, email | | |

## Annexure B — Document types requested

Aadhaar (issued e-Aadhaar), PAN Verification Record, Driving Licence, Udyam Registration
Certificate. No further document type is requested at this stage; any addition will be
raised as an amendment to this use case before it is implemented.
