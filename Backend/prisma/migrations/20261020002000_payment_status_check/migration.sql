-- Phase 1 collection lifecycle needs additional statuses. Relax the original
-- check (PROCESSING|PAID|FAILED) instead of rewriting existing rows.
ALTER TABLE `payment_transaction` DROP CHECK `chk_payment_transaction_status`;

ALTER TABLE `payment_transaction`
  ADD CONSTRAINT `chk_payment_transaction_status`
  CHECK (`status` IN ('CREATED','PENDING','PROCESSING','PAID','FAILED','CANCELLED','EXPIRED','REFUNDED'));
