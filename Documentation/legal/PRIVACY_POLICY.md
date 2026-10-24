# SWON — Privacy Policy

**Version:** 1.0 (draft for publication) · **Prepared:** 2026-10-23 · **Applies to:** the SWON mobile application (Android package `com.swon.app`) and the SWON admin console.

> **Before publishing:** the operating entity's legal name, registered address, contact email and Grievance Officer details must be filled in (§12). Everything else in this document is derived from how the software actually behaves — see `Documentation/RELEASE-FIX-AUDIT-2026-10-23.md` for the code evidence behind each statement.

## 1. Who we are

SWON is a temporary-workforce marketplace for Coimbatore and Tiruppur. Workers ("you", also shown in the app as the Worker role) find day and contract work; hosts (employers) post work and hire; SWON operates the platform in between.

## 2. What we collect

| Data | When we collect it | Why |
|---|---|---|
| Mobile number | At sign-in (OTP) | Account identity, login codes, one account per number |
| Name, city, area, skills, work preference, optional bio and profile photo | When you complete your profile | So hosts can see who they are hiring and workers can be matched to nearby work |
| Identity document type, ID number and photograph of the document | KYC verification | Required to verify workers and hosts before hiring; protects both sides |
| Your consent record for KYC | When you submit verification | Proof that you agreed to the exact wording shown |
| Approximate and precise location | While using discovery, check-in and check-out | Show work near you; confirm you are at the worksite when you check in |
| Attendance records, QR check-in tokens, worked hours | During a shift | Proof of work, which determines pay |
| Job, application, crew and offer records | While using the app | The service itself |
| Earnings, payout and payment records | When work is completed and paid | Paying you correctly and keeping books |
| Ratings, complaints and support messages | When you rate, complain or reply | Trust and dispute resolution |
| Push notification token and notification preferences | When you allow notifications | Deliver updates; you can mute them |
| Audit records (who did what, when) | Throughout | Security, abuse prevention, dispute resolution |

We do **not** collect: your contacts, your SMS inbox, your call logs, microphone recordings, health data, or your location in the background while the app is closed.

## 3. How we use it

To create and secure your account, deliver login codes, verify identity, show relevant work, operate hiring, attendance and payments, send service notifications, prevent fraud and abuse, meet legal and tax obligations, and improve the service.

We do not sell your personal data, and we do not use it for third-party advertising.

## 4. Who else sees it

| Recipient | What they receive | Why |
|---|---|---|
| MSG91 (messaging provider) | Your mobile number | Deliver the login code (WhatsApp/SMS) |
| Google Maps | Map area of the screen you are viewing | Render maps and distances |
| Our hosting provider | All data at rest (server + database) | Running the service |
| A payment provider (when live payments launch) | Identity and payout details required by law | Move money to you |
| Hosts / workers you transact with | The parts of your profile the flow requires (name, photo, skills, ratings, and — once hired — the worksite address) | The transaction you asked for |
| Law enforcement | Only on valid legal demand | Legal obligation |

Your exact address is never shown to workers before they are hired. Identity documents are visible only to SWON's verification team, and every view is logged.

## 5. Security

ID numbers are stored encrypted; document images are stored outside the public web root and served only through an authenticated, logged route; passwords do not exist (login is OTP-only); sessions can be revoked; access to the admin console is restricted by phone number and re-checked server-side on every request.

No system is perfect. If we ever suffer a breach affecting your data, we will notify you and the relevant authority as required by law.

## 6. How long we keep it

- Account and profile data: until you delete your account.
- Identity documents: until verification is decided and any legal retention period ends.
- Attendance, earnings, payouts and payment records: retained after deletion because accounting and tax law requires it — with your personal details removed.
- Audit logs: retained for security and dispute purposes.
- Login codes: expire within minutes and are deleted.

## 7. Your choices

- **Access and correction:** your profile is editable in the app; contact us for anything you cannot change.
- **Notifications:** mute push or SMS in Settings (login codes are always delivered).
- **Location:** deny the permission in Android settings — discovery and check-in will not work, everything else will.
- **Permissions:** photo library access is used only when you upload a photo or a document.
- **Delete your account:** see §8.

## 8. Deleting your account

In the app: **Profile → Notification settings → Danger zone → Delete my account**.
On the web (for users who no longer have the app): see the published account-deletion page.

When you delete: your profile, photo, verification documents and device tokens are erased; you are signed out on every device; your number is closed to the account. We keep earnings, attendance and payment history (without your personal details) because the law requires the books to survive, and we keep a record that the deletion happened.

## 9. Children

SWON is for people aged 18 and over. We do not knowingly collect data from children. If we learn we have, we delete it.

## 10. Where your data is processed

Data is processed on servers in India (and by the processors listed in §4). If you access the app from outside India, your data still travels to and is processed in India.

## 11. Changes

We will publish any change on this page and update the version and date at the top. Material changes will be announced in the app before they take effect.

## 12. Contact and grievance officer

- **Operating entity:** _OWNER TO FILL — legal name and registered address_
- **Support email:** _OWNER TO FILL — e.g. support@swon.in_
- **Grievance Officer (India, IT Rules):** _OWNER TO FILL — name, email, postal address_
- **Response time:** within 24 hours of receipt, resolved within 15 days.

_Last updated: 2026-10-23_
