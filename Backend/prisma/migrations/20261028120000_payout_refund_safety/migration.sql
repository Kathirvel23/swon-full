-- Phase 1 financial safety (P0-1..P0-4). Additive only:
-- no column is dropped, renamed or rewritten, and every historical payout /
-- refund row is preserved (idempotency keys are backfilled deterministically).

-- ---------------------------------------------------------------------------
-- P0-1 · Payout idempotency + ambiguous-outcome tracking
-- ---------------------------------------------------------------------------
ALTER TABLE `payout`
  ADD COLUMN `idempotency_key` VARCHAR(191) NULL,
  ADD COLUMN `reconcile_required` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `last_checked_at` DATETIME(3) NULL;

-- Deterministic backfill: one stable key per logical payout, derived from the
-- row that already exists. A retry after deploy reuses this exact value.
UPDATE `payout`
   SET `idempotency_key` = CONCAT('po_', `public_id`)
 WHERE `idempotency_key` IS NULL;

ALTER TABLE `payout`
  MODIFY COLUMN `idempotency_key` VARCHAR(191) NOT NULL;

CREATE UNIQUE INDEX `payout_idempotency_key_key` ON `payout`(`idempotency_key`);

-- ---------------------------------------------------------------------------
-- P0-2 · Refund idempotency, attempt tracking, ambiguity flag
-- ---------------------------------------------------------------------------
ALTER TABLE `payment_refund`
  ADD COLUMN `idempotency_key` VARCHAR(191) NULL,
  ADD COLUMN `reconcile_required` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `attempts` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `last_error` VARCHAR(255) NULL;

UPDATE `payment_refund`
   SET `idempotency_key` = CONCAT('rf_', `payment_transaction_id`)
 WHERE `idempotency_key` IS NULL;

ALTER TABLE `payment_refund`
  MODIFY COLUMN `idempotency_key` VARCHAR(191) NOT NULL;

CREATE UNIQUE INDEX `payment_refund_idempotency_key_key` ON `payment_refund`(`idempotency_key`);

CREATE TABLE `payment_refund_attempt` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `refund_id`     BIGINT       NOT NULL,
  `attempt_no`    INTEGER      NOT NULL,
  `status`        VARCHAR(191) NOT NULL,
  `provider_ref`  VARCHAR(191) NULL,
  `error_code`    VARCHAR(40)  NULL,
  `error_message` VARCHAR(255) NULL,
  `created_at`    DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  INDEX `payment_refund_attempt_refund_id_idx`(`refund_id`),
  UNIQUE INDEX `payment_refund_attempt_refund_id_attempt_no_key`(`refund_id`, `attempt_no`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `payment_refund_attempt`
  ADD CONSTRAINT `payment_refund_attempt_refund_id_fkey`
  FOREIGN KEY (`refund_id`) REFERENCES `payment_refund`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `payment_refund_attempt`
  ADD CONSTRAINT `chk_payment_refund_attempt_status`
  CHECK (`status` IN ('PROCESSING','SUCCEEDED','FAILED','AMBIGUOUS'));

-- ---------------------------------------------------------------------------
-- P0-3 · Durable payout queue (work items survive restarts and webhook returns)
-- ---------------------------------------------------------------------------
CREATE TABLE `payout_job` (
  `id`              BIGINT       NOT NULL AUTO_INCREMENT,
  `public_id`       VARCHAR(191) NOT NULL,
  `payout_id`       BIGINT       NOT NULL,
  `status`          VARCHAR(191) NOT NULL DEFAULT 'PENDING',
  `attempts`        INTEGER      NOT NULL DEFAULT 0,
  `next_attempt_at` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `last_error`      VARCHAR(255) NULL,
  `locked_at`       DATETIME(3)  NULL,
  `locked_by`       VARCHAR(64)  NULL,
  `created_at`      DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`      DATETIME(3)  NOT NULL,

  UNIQUE INDEX `payout_job_public_id_key`(`public_id`),
  UNIQUE INDEX `payout_job_payout_id_key`(`payout_id`),
  INDEX `payout_job_status_next_attempt_at_idx`(`status`, `next_attempt_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `payout_job`
  ADD CONSTRAINT `payout_job_payout_id_fkey`
  FOREIGN KEY (`payout_id`) REFERENCES `payout`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `payout_job`
  ADD CONSTRAINT `chk_payout_job_status`
  CHECK (`status` IN ('PENDING','PROCESSING','DONE','DEAD'));

-- ---------------------------------------------------------------------------
-- P0-4 · Per-day payout total (incremented under a row lock for the daily cap)
-- ---------------------------------------------------------------------------
CREATE TABLE `payout_day_total` (
  `day`         VARCHAR(10) NOT NULL,
  `total_paise` BIGINT      NOT NULL DEFAULT 0,
  `updated_at`  DATETIME(3) NOT NULL,

  PRIMARY KEY (`day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
