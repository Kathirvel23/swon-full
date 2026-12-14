-- Phase 3–10 financial operations. Additive only: no existing column is dropped
-- or rewritten, and the Phase 2 ledger history is untouched.

-- ---------------------------------------------------------------------------
-- Integrity-run provenance (Phase 3.1)
-- ---------------------------------------------------------------------------
ALTER TABLE `ledger_integrity_run`
  ADD COLUMN `source` VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
  ADD COLUMN `duration_ms` INTEGER NULL;

-- ---------------------------------------------------------------------------
-- Single-flight lock for scheduled jobs (Phase 3.1)
-- ---------------------------------------------------------------------------
CREATE TABLE `ops_run_lock` (
  `name`      VARCHAR(40) NOT NULL,
  `locked_at` DATETIME(3) NOT NULL,
  `holder`    VARCHAR(80) NULL,

  PRIMARY KEY (`name`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Operator alerts with dedupe + recovery (Phase 3.2)
-- ---------------------------------------------------------------------------
CREATE TABLE `ops_alert` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT,
  `public_id`     VARCHAR(191) NOT NULL,
  `dedupe_key`    VARCHAR(120) NOT NULL,
  `code`          VARCHAR(40)  NOT NULL,
  `severity`      VARCHAR(10)  NOT NULL DEFAULT 'HIGH',
  `status`        VARCHAR(10)  NOT NULL DEFAULT 'OPEN',
  `summary`       VARCHAR(255) NOT NULL,
  `payload`       JSON         NULL,
  `occurrences`   INTEGER      NOT NULL DEFAULT 1,
  `first_seen_at` DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `last_seen_at`  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `notified_at`   DATETIME(3)  NULL,
  `resolved_at`   DATETIME(3)  NULL,

  UNIQUE INDEX `ops_alert_public_id_key`(`public_id`),
  UNIQUE INDEX `ops_alert_dedupe_key_key`(`dedupe_key`),
  INDEX `ops_alert_status_last_seen_at_idx`(`status`, `last_seen_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ops_alert`
  ADD CONSTRAINT `chk_ops_alert_status` CHECK (`status` IN ('OPEN','RESOLVED'));

ALTER TABLE `ops_alert`
  ADD CONSTRAINT `chk_ops_alert_severity` CHECK (`severity` IN ('CRITICAL','HIGH','MEDIUM'));

-- ---------------------------------------------------------------------------
-- Adjustment workflow (Phase 3.3)
-- ---------------------------------------------------------------------------
CREATE TABLE `financial_adjustment` (
  `id`                     BIGINT       NOT NULL AUTO_INCREMENT,
  `public_id`              VARCHAR(191) NOT NULL,
  `type`                   VARCHAR(40)  NOT NULL,
  `idempotency_key`        VARCHAR(80)  NOT NULL,
  `amount_paise`           BIGINT       NOT NULL,
  `currency`               VARCHAR(3)   NOT NULL DEFAULT 'INR',
  `debit_account`          VARCHAR(30)  NOT NULL,
  `credit_account`         VARCHAR(30)  NOT NULL,
  `reference_type`         VARCHAR(20)  NOT NULL,
  `reference_public_id`    VARCHAR(64)  NOT NULL,
  `reason`                 VARCHAR(500) NOT NULL,
  `status`                 VARCHAR(20)  NOT NULL DEFAULT 'PENDING_APPROVAL',
  `requires_approval`      BOOLEAN      NOT NULL DEFAULT true,
  `requested_by_account_id` BIGINT      NOT NULL,
  `approved_by_account_id` BIGINT       NULL,
  `approved_at`            DATETIME(3)  NULL,
  `ledger_event_id`        BIGINT       NULL,
  `ledger_event_public_id` VARCHAR(30)  NULL,
  `reversal_event_public_id` VARCHAR(30) NULL,
  `note`                   VARCHAR(500) NULL,
  `created_at`             DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `posted_at`              DATETIME(3)  NULL,

  UNIQUE INDEX `financial_adjustment_public_id_key`(`public_id`),
  UNIQUE INDEX `financial_adjustment_idempotency_key_key`(`idempotency_key`),
  INDEX `financial_adjustment_status_created_at_idx`(`status`, `created_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `financial_adjustment`
  ADD CONSTRAINT `chk_financial_adjustment_amount` CHECK (`amount_paise` > 0);

ALTER TABLE `financial_adjustment`
  ADD CONSTRAINT `chk_financial_adjustment_status`
  CHECK (`status` IN ('PENDING_APPROVAL','APPROVED','POSTED','REJECTED','REVERSED'));

-- ---------------------------------------------------------------------------
-- Monthly close (Phase 3.4)
-- ---------------------------------------------------------------------------
CREATE TABLE `financial_period` (
  `id`                   BIGINT       NOT NULL AUTO_INCREMENT,
  `public_id`            VARCHAR(191) NOT NULL,
  `period_key`           VARCHAR(10)  NOT NULL,
  `start_at`             DATETIME(3)  NOT NULL,
  `end_at`               DATETIME(3)  NOT NULL,
  `status`               VARCHAR(10)  NOT NULL DEFAULT 'DRAFT',
  `totals`               JSON         NULL,
  `exceptions`           JSON         NULL,
  `integrity_status`     VARCHAR(10)  NULL,
  `reviewed_by_account_id` BIGINT     NULL,
  `reviewed_at`          DATETIME(3)  NULL,
  `closed_by_account_id` BIGINT       NULL,
  `closed_at`            DATETIME(3)  NULL,
  `created_at`           DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`           DATETIME(3)  NOT NULL,

  UNIQUE INDEX `financial_period_public_id_key`(`public_id`),
  UNIQUE INDEX `financial_period_period_key_key`(`period_key`),
  INDEX `financial_period_status_idx`(`status`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `financial_period`
  ADD CONSTRAINT `chk_financial_period_status` CHECK (`status` IN ('DRAFT','REVIEWED','CLOSED'));
