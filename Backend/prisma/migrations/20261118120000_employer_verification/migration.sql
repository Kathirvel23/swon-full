-- H3b — hirer verification (MSME / Udyam). KYC keeps using kyc_submission.

CREATE TABLE `employer_verification` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(191) NOT NULL,
  `employer_profile_id` BIGINT NOT NULL,
  `kind` VARCHAR(191) NOT NULL DEFAULT 'MSME',
  `status` VARCHAR(191) NOT NULL DEFAULT 'NOT_STARTED',
  `udyam_number` VARCHAR(191) NULL,
  `rejection_reason` VARCHAR(191) NULL,
  `submitted_at` DATETIME(3) NULL,
  `decided_at` DATETIME(3) NULL,
  `decided_by_account_id` BIGINT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,

  UNIQUE INDEX `employer_verification_public_id_key`(`public_id`),
  UNIQUE INDEX `employer_verification_profile_kind_key`(`employer_profile_id`, `kind`),
  INDEX `employer_verification_status_submitted_at_idx`(`status`, `submitted_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `employer_verification`
  ADD CONSTRAINT `employer_verification_employer_profile_id_fkey`
  FOREIGN KEY (`employer_profile_id`) REFERENCES `employer_profile`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `employer_verification`
  ADD CONSTRAINT `employer_verification_decided_by_account_id_fkey`
  FOREIGN KEY (`decided_by_account_id`) REFERENCES `account`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;

-- Status vocabulary is enforced like the other state machines (String + CHECK).
ALTER TABLE `employer_verification`
  ADD CONSTRAINT `employer_verification_status_chk`
  CHECK (`status` IN ('NOT_STARTED', 'SUBMITTED', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED'));
