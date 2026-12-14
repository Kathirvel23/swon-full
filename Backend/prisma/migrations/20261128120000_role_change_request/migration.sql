-- Switch role (conversion): one row per user request; support decides.
-- Approving flips `account.role`; the previous profile row is kept so earnings,
-- ratings and history survive the switch.

CREATE TABLE `role_change_request` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `public_id` VARCHAR(191) NOT NULL,
    `account_id` BIGINT NOT NULL,
    `from_role` VARCHAR(191) NOT NULL,
    `to_role` VARCHAR(191) NOT NULL,
    `reason` VARCHAR(500) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
    `decision_note` VARCHAR(300) NULL,
    `decided_by_id` BIGINT NULL,
    `decided_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `role_change_request_public_id_key`(`public_id`),
    INDEX `role_change_request_status_created_at_idx`(`status`, `created_at`),
    INDEX `role_change_request_account_id_status_idx`(`account_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `role_change_request` ADD CONSTRAINT `role_change_request_account_id_fkey` FOREIGN KEY (`account_id`) REFERENCES `account`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `role_change_request` ADD CONSTRAINT `role_change_request_decided_by_id_fkey` FOREIGN KEY (`decided_by_id`) REFERENCES `account`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
