-- Switch role: remember what kind of work the user asked for (worker targets).
-- Nullable: employer requests and older rows carry no work type.
ALTER TABLE `role_change_request`
  ADD COLUMN `work_type` VARCHAR(20) NULL AFTER `reason`;
