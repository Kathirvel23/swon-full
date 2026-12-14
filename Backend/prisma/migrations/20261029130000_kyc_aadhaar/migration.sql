-- Aadhaar becomes a supported identity document (stored masked: last 4 digits
-- only). Widening the CHECK is backward-compatible: every existing row still
-- satisfies it, and no data is rewritten.
ALTER TABLE `kyc_submission`
  DROP CHECK `chk_kyc_submission_id_type`;

ALTER TABLE `kyc_submission`
  ADD CONSTRAINT `chk_kyc_submission_id_type`
  CHECK (`id_type` IN ('AADHAAR','PAN','VOTER','DRIVING','PASSPORT'));
