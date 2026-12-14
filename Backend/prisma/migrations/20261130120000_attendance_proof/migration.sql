-- Proof-of-work photo on attendance (paid only after a verified photo).
ALTER TABLE `attendance_record`
  ADD COLUMN `proof_storage_key`   VARCHAR(120) NULL,
  ADD COLUMN `proof_captured_at`   DATETIME(3)  NULL,
  ADD COLUMN `proof_lat`           DECIMAL(10, 7) NULL,
  ADD COLUMN `proof_lng`           DECIMAL(10, 7) NULL,
  ADD COLUMN `proof_approved_note` VARCHAR(255) NULL;
