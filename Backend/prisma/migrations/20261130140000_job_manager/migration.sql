-- Venue managers: a per-job supervisor who can approve attendance (and so
-- release pay) for the jobs they were invited to, and nothing else.

CREATE TABLE `job_manager` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(30) NOT NULL,
  `job_id` BIGINT NOT NULL,
  `account_id` BIGINT NULL,
  `phone` VARCHAR(16) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `invited_by_account_id` BIGINT NOT NULL,
  `revoked_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `job_manager_public_id_key`(`public_id`),
  UNIQUE INDEX `job_manager_job_id_phone_key`(`job_id`, `phone`),
  INDEX `job_manager_account_id_idx`(`account_id`),
  INDEX `job_manager_phone_idx`(`phone`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `job_manager`
  ADD CONSTRAINT `job_manager_job_id_fkey` FOREIGN KEY (`job_id`) REFERENCES `job`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `job_manager_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `account`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
