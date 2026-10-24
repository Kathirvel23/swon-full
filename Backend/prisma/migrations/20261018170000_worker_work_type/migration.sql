-- Worker minimal profile: engagement preference.
-- CHECK: 'DAILY' (daily wage work) | 'CONTRACT' (contract/shift work).
-- Mutually exclusive by contract; NULL for rows created before this column existed.
ALTER TABLE `worker_profile` ADD COLUMN `work_type` VARCHAR(191) NULL;
