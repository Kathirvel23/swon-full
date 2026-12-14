-- Phase 2 — double-entry ledger + settlement reconciliation. Additive only:
-- no existing table is altered, dropped or rewritten, so Phase 1 records and
-- audit history are untouched.

-- ---------------------------------------------------------------------------
-- Ledger
-- ---------------------------------------------------------------------------
CREATE TABLE `ledger_event` (
  `id`                  BIGINT       NOT NULL AUTO_INCREMENT,
  `public_id`           VARCHAR(191) NOT NULL,
  `event_key`           VARCHAR(191) NOT NULL,
  `event_type`          VARCHAR(40)  NOT NULL,
  `reference_type`      VARCHAR(20)  NOT NULL,
  `reference_public_id` VARCHAR(30)  NOT NULL,
  `currency`            VARCHAR(3)   NOT NULL DEFAULT 'INR',
  `debit_paise`         BIGINT       NOT NULL,
  `credit_paise`        BIGINT       NOT NULL,
  `entry_count`         INTEGER      NOT NULL,
  `source`              VARCHAR(10)  NOT NULL DEFAULT 'LIVE',
  `occurred_at`         DATETIME(3)  NOT NULL,
  `posted_at`           DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `metadata`            JSON         NULL,

  UNIQUE INDEX `ledger_event_public_id_key`(`public_id`),
  UNIQUE INDEX `ledger_event_event_key_key`(`event_key`),
  INDEX `ledger_event_reference_type_reference_public_id_idx`(`reference_type`, `reference_public_id`),
  INDEX `ledger_event_event_type_occurred_at_idx`(`event_type`, `occurred_at`),
  INDEX `ledger_event_occurred_at_idx`(`occurred_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- A group is only a posted event if it balances, is non-zero and has ≥2 legs.
ALTER TABLE `ledger_event`
  ADD CONSTRAINT `chk_ledger_event_balanced`
  CHECK (`debit_paise` = `credit_paise` AND `debit_paise` > 0 AND `entry_count` >= 2);

ALTER TABLE `ledger_event`
  ADD CONSTRAINT `chk_ledger_event_source`
  CHECK (`source` IN ('LIVE','BACKFILL'));

CREATE TABLE `ledger_entry` (
  `id`           BIGINT       NOT NULL AUTO_INCREMENT,
  `public_id`    VARCHAR(191) NOT NULL,
  `event_id`     BIGINT       NOT NULL,
  `account_code` VARCHAR(30)  NOT NULL,
  `direction`    VARCHAR(6)   NOT NULL,
  `amount_paise` BIGINT       NOT NULL,
  `currency`     VARCHAR(3)   NOT NULL DEFAULT 'INR',
  `created_at`   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `ledger_entry_public_id_key`(`public_id`),
  INDEX `ledger_entry_event_id_idx`(`event_id`),
  INDEX `ledger_entry_account_code_created_at_idx`(`account_code`, `created_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ledger_entry`
  ADD CONSTRAINT `ledger_entry_event_id_fkey`
  FOREIGN KEY (`event_id`) REFERENCES `ledger_event`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `ledger_entry`
  ADD CONSTRAINT `chk_ledger_entry_direction`
  CHECK (`direction` IN ('DEBIT','CREDIT'));

ALTER TABLE `ledger_entry`
  ADD CONSTRAINT `chk_ledger_entry_amount`
  CHECK (`amount_paise` > 0);

-- Append-only at the database level: correcting an entry means posting a
-- reversing event, never editing history. DELETE stays available so test
-- fixtures and disaster recovery can still remove a whole database.
CREATE TRIGGER `trg_ledger_entry_no_update`
BEFORE UPDATE ON `ledger_entry`
FOR EACH ROW
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'ledger_entry is append-only: post a reversing event instead';

CREATE TABLE `ledger_integrity_run` (
  `id`                     BIGINT       NOT NULL AUTO_INCREMENT,
  `public_id`              VARCHAR(191) NOT NULL,
  `status`                 VARCHAR(10)  NOT NULL,
  `from_at`                DATETIME(3)  NULL,
  `to_at`                  DATETIME(3)  NULL,
  `events_checked`         INTEGER      NOT NULL,
  `issue_count`            INTEGER      NOT NULL,
  `report`                 JSON         NOT NULL,
  `triggered_by_account_id` BIGINT      NULL,
  `created_at`             DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `ledger_integrity_run_public_id_key`(`public_id`),
  INDEX `ledger_integrity_run_created_at_idx`(`created_at`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ledger_integrity_run`
  ADD CONSTRAINT `chk_ledger_integrity_run_status`
  CHECK (`status` IN ('OK','ISSUES'));

-- ---------------------------------------------------------------------------
-- Provider settlement reconciliation
-- ---------------------------------------------------------------------------
CREATE TABLE `provider_settlement` (
  `id`                     BIGINT       NOT NULL AUTO_INCREMENT,
  `public_id`              VARCHAR(191) NOT NULL,
  `provider`               VARCHAR(30)  NOT NULL,
  `provider_settlement_id` VARCHAR(64)  NOT NULL,
  `settlement_date`        DATE         NOT NULL,
  `utr`                    VARCHAR(64)  NULL,
  `currency`               VARCHAR(3)   NOT NULL DEFAULT 'INR',
  `gross_paise`            BIGINT       NOT NULL DEFAULT 0,
  `fee_paise`              BIGINT       NOT NULL DEFAULT 0,
  `tax_paise`              BIGINT       NOT NULL DEFAULT 0,
  `net_paise`              BIGINT       NOT NULL DEFAULT 0,
  `item_count`             INTEGER      NOT NULL DEFAULT 0,
  `source_file_hash`       VARCHAR(64)  NOT NULL,
  `source_file_name`       VARCHAR(160) NULL,
  `status`                 VARCHAR(12)  NOT NULL DEFAULT 'IMPORTED',
  `imported_by_account_id` BIGINT       NULL,
  `imported_at`            DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `provider_settlement_public_id_key`(`public_id`),
  UNIQUE INDEX `provider_settlement_provider_provider_settlement_id_key`(`provider`, `provider_settlement_id`),
  UNIQUE INDEX `provider_settlement_provider_source_file_hash_key`(`provider`, `source_file_hash`),
  INDEX `provider_settlement_settlement_date_idx`(`settlement_date`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `provider_settlement`
  ADD CONSTRAINT `chk_provider_settlement_status`
  CHECK (`status` IN ('IMPORTED','RECONCILED'));

CREATE TABLE `provider_settlement_item` (
  `id`                      BIGINT       NOT NULL AUTO_INCREMENT,
  `public_id`               VARCHAR(191) NOT NULL,
  `provider_settlement_id`  BIGINT       NOT NULL,
  `provider_transaction_id` VARCHAR(64)  NOT NULL,
  `gross_paise`             BIGINT       NOT NULL,
  `fee_paise`               BIGINT       NOT NULL DEFAULT 0,
  `tax_paise`               BIGINT       NOT NULL DEFAULT 0,
  `net_paise`               BIGINT       NOT NULL,
  `currency`                VARCHAR(3)   NOT NULL DEFAULT 'INR',
  `utr`                     VARCHAR(64)  NULL,
  `status`                  VARCHAR(24)  NOT NULL DEFAULT 'NEEDS_REVIEW',
  `matched_transaction_id`  BIGINT       NULL,
  `matched_public_id`       VARCHAR(30)  NULL,
  `discrepancy_note`        VARCHAR(255) NULL,
  `resolved_status`         VARCHAR(12)  NULL,
  `resolution_note`         VARCHAR(500) NULL,
  `resolved_by_account_id`  BIGINT       NULL,
  `resolved_at`             DATETIME(3)  NULL,
  `created_at`              DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `provider_settlement_item_public_id_key`(`public_id`),
  UNIQUE INDEX `provider_settlement_item_batch_ref_key`(`provider_settlement_id`, `provider_transaction_id`),
  INDEX `provider_settlement_item_status_idx`(`status`),
  INDEX `provider_settlement_item_provider_transaction_id_idx`(`provider_transaction_id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `provider_settlement_item`
  ADD CONSTRAINT `provider_settlement_item_batch_fkey`
  FOREIGN KEY (`provider_settlement_id`) REFERENCES `provider_settlement`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `provider_settlement_item`
  ADD CONSTRAINT `chk_provider_settlement_item_status`
  CHECK (`status` IN ('MATCHED','UNMATCHED_INTERNAL','AMOUNT_MISMATCH','FEE_MISMATCH','DUPLICATE_REFERENCE','NEEDS_REVIEW'));

ALTER TABLE `provider_settlement_item`
  ADD CONSTRAINT `chk_provider_settlement_item_resolution`
  CHECK (`resolved_status` IS NULL OR `resolved_status` IN ('ACCEPTED','ESCALATED'));

ALTER TABLE `provider_settlement_item`
  ADD CONSTRAINT `chk_provider_settlement_item_amounts`
  CHECK (`gross_paise` >= 0 AND `fee_paise` >= 0 AND `tax_paise` >= 0 AND `net_paise` >= 0);
