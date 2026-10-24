-- Phase 1 payment foundation (additive only).
-- Scope: commission snapshot, collection/settlement discriminator, provider refs,
-- allocations split, payouts, payout attempts, webhook dedupe, refunds.
-- No existing column is dropped or renamed; existing rows keep working.

-- ---------------------------------------------------------------------------
-- Earning: immutable commission snapshot (set at finalization)
-- ---------------------------------------------------------------------------
ALTER TABLE `earning`
    ADD COLUMN `gross_paise` BIGINT NULL,
    ADD COLUMN `commission_rate_bp` INTEGER NULL,
    ADD COLUMN `commission_paise` BIGINT NULL,
    ADD COLUMN `net_payable_paise` BIGINT NULL,
    ADD COLUMN `commission_policy_version` INTEGER NULL,
    ADD COLUMN `priced_at` DATETIME(3) NULL;

-- ---------------------------------------------------------------------------
-- PaymentTransaction: collection vs manual settlement + provider references
-- ---------------------------------------------------------------------------
ALTER TABLE `payment_transaction`
    ADD COLUMN `kind` VARCHAR(191) NOT NULL DEFAULT 'MANUAL_SETTLEMENT',
    ADD COLUMN `job_id` BIGINT NULL,
    ADD COLUMN `gross_paise` BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN `commission_paise` BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN `gateway_fee_paise` BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN `tax_paise` BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN `provider` VARCHAR(191) NULL,
    ADD COLUMN `provider_order_id` VARCHAR(191) NULL,
    ADD COLUMN `provider_payment_id` VARCHAR(191) NULL,
    ADD COLUMN `failure_reason` VARCHAR(255) NULL,
    ADD COLUMN `metadata` JSON NULL;

-- @updatedAt must be backfilled before it can be NOT NULL on a populated table.
ALTER TABLE `payment_transaction` ADD COLUMN `updated_at` DATETIME(3) NULL;
UPDATE `payment_transaction` SET `updated_at` = `created_at` WHERE `updated_at` IS NULL;
ALTER TABLE `payment_transaction` MODIFY `updated_at` DATETIME(3) NOT NULL;

-- ---------------------------------------------------------------------------
-- PaymentEarning: per-worker allocation snapshot
-- ---------------------------------------------------------------------------
ALTER TABLE `payment_earning`
    ADD COLUMN `gross_paise` BIGINT NULL,
    ADD COLUMN `commission_paise` BIGINT NULL,
    ADD COLUMN `net_paise` BIGINT NULL;

-- ---------------------------------------------------------------------------
-- WorkerProfile: opaque mock payout recipient reference (Phase 2: provider token)
-- ---------------------------------------------------------------------------
ALTER TABLE `worker_profile` ADD COLUMN `recipient_ref` VARCHAR(191) NULL;

-- ---------------------------------------------------------------------------
-- Payout (one per worker allocation)
-- ---------------------------------------------------------------------------
CREATE TABLE `payout` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `public_id` VARCHAR(191) NOT NULL,
    `payment_transaction_id` BIGINT NOT NULL,
    `earning_id` BIGINT NOT NULL,
    `worker_profile_id` BIGINT NOT NULL,
    `amount_paise` BIGINT NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `provider` VARCHAR(191) NULL,
    `provider_transfer_id` VARCHAR(191) NULL,
    `recipient_ref` VARCHAR(191) NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `failure_reason` VARCHAR(255) NULL,
    `initiated_at` DATETIME(3) NULL,
    `paid_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payout_public_id_key`(`public_id`),
    UNIQUE INDEX `payout_provider_transfer_id_key`(`provider_transfer_id`),
    INDEX `payout_status_created_at_idx`(`status`, `created_at`),
    INDEX `payout_worker_profile_id_status_idx`(`worker_profile_id`, `status`),
    UNIQUE INDEX `payout_payment_transaction_id_earning_id_key`(`payment_transaction_id`, `earning_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `payout_attempt` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `payout_id` BIGINT NOT NULL,
    `attempt_no` INTEGER NOT NULL,
    `status` VARCHAR(191) NOT NULL,
    `provider_ref` VARCHAR(191) NULL,
    `error_code` VARCHAR(40) NULL,
    `error_message` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `payout_attempt_payout_id_attempt_no_key`(`payout_id`, `attempt_no`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Webhook dedupe / replay guard
-- ---------------------------------------------------------------------------
CREATE TABLE `payment_webhook_event` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `provider` VARCHAR(191) NOT NULL,
    `event_id` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `payload` JSON NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'RECEIVED',
    `error_message` VARCHAR(255) NULL,
    `received_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processed_at` DATETIME(3) NULL,

    INDEX `payment_webhook_event_status_received_at_idx`(`status`, `received_at`),
    UNIQUE INDEX `payment_webhook_event_provider_event_id_key`(`provider`, `event_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Refunds (Phase 1: full refund only, one per transaction)
-- ---------------------------------------------------------------------------
CREATE TABLE `payment_refund` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `public_id` VARCHAR(191) NOT NULL,
    `payment_transaction_id` BIGINT NOT NULL,
    `amount_paise` BIGINT NOT NULL,
    `reason` VARCHAR(255) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'SUCCEEDED',
    `provider_refund_id` VARCHAR(191) NULL,
    `requested_by_account_id` BIGINT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processed_at` DATETIME(3) NULL,

    UNIQUE INDEX `payment_refund_public_id_key`(`public_id`),
    UNIQUE INDEX `payment_refund_payment_transaction_id_key`(`payment_transaction_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Indexes & foreign keys
-- ---------------------------------------------------------------------------
CREATE UNIQUE INDEX `payment_transaction_provider_order_id_key` ON `payment_transaction`(`provider_order_id`);
CREATE INDEX `payment_transaction_job_id_kind_status_idx` ON `payment_transaction`(`job_id`, `kind`, `status`);

ALTER TABLE `payment_transaction` ADD CONSTRAINT `payment_transaction_job_id_fkey` FOREIGN KEY (`job_id`) REFERENCES `job`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `payout` ADD CONSTRAINT `payout_payment_transaction_id_fkey` FOREIGN KEY (`payment_transaction_id`) REFERENCES `payment_transaction`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `payout` ADD CONSTRAINT `payout_earning_id_fkey` FOREIGN KEY (`earning_id`) REFERENCES `earning`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `payout` ADD CONSTRAINT `payout_worker_profile_id_fkey` FOREIGN KEY (`worker_profile_id`) REFERENCES `worker_profile`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `payout_attempt` ADD CONSTRAINT `payout_attempt_payout_id_fkey` FOREIGN KEY (`payout_id`) REFERENCES `payout`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `payment_refund` ADD CONSTRAINT `payment_refund_payment_transaction_id_fkey` FOREIGN KEY (`payment_transaction_id`) REFERENCES `payment_transaction`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Initial Phase 1 test policy: 5.00% deducted from the worker wage.
-- This is a TEST configuration, not a commercial decision. Admins may change
-- it at runtime; existing snapshots are never recomputed.
-- ---------------------------------------------------------------------------
INSERT INTO `platform_config` (`key`, `value_json`, `scope`, `version`, `updated_at`)
VALUES ('PAYMENT_COMMISSION_POLICY', '{"rateBp":500,"effectiveFrom":"2026-10-20T00:00:00.000Z"}', 'GLOBAL', 1, NOW(3))
ON DUPLICATE KEY UPDATE `key` = `key`;
