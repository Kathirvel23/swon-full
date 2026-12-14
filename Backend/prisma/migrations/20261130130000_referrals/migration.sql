-- Referral program v1.
-- account += referral_code (the sharable code), referred_by_account_id (who
-- invited this account). referral_reward records every reward event exactly
-- once per (referee, kind) so a shift approval can never double-pay.

ALTER TABLE `account`
  ADD COLUMN `referral_code` VARCHAR(12) NULL,
  ADD COLUMN `referred_by_account_id` BIGINT NULL;

CREATE UNIQUE INDEX `account_referral_code_key` ON `account`(`referral_code`);
CREATE INDEX `account_referred_by_account_id_idx` ON `account`(`referred_by_account_id`);

ALTER TABLE `account`
  ADD CONSTRAINT `account_referred_by_account_id_fkey`
  FOREIGN KEY (`referred_by_account_id`) REFERENCES `account`(`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE `referral_reward` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(30) NOT NULL,
  `referrer_account_id` BIGINT NOT NULL,
  `referee_account_id` BIGINT NOT NULL,
  `kind` VARCHAR(16) NOT NULL,
  `status` VARCHAR(16) NOT NULL DEFAULT 'PENDING',
  `amount_paise` INTEGER NOT NULL DEFAULT 0,
  `approved_at` DATETIME(3) NULL,
  `paid_at` DATETIME(3) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `referral_reward_public_id_key` (`public_id`),
  UNIQUE INDEX `referral_reward_referee_account_id_kind_key` (`referee_account_id`, `kind`),
  INDEX `referral_reward_referrer_account_id_status_idx` (`referrer_account_id`, `status`),
  CONSTRAINT `referral_reward_referrer_account_id_fkey`
    FOREIGN KEY (`referrer_account_id`) REFERENCES `account`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `referral_reward_referee_account_id_fkey`
    FOREIGN KEY (`referee_account_id`) REFERENCES `account`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
