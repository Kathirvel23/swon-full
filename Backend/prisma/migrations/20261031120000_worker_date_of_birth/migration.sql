-- Worker sign-up is ONE screen: full name, date of birth, email, bio, skills, area.
-- This adds the two columns that screen now collects.
--
-- Additive and NULLABLE on purpose: every existing worker profile (and every
-- client that predates the change) keeps working untouched; the 18+ rule is
-- enforced in the API for any date that IS supplied.
--
-- date_of_birth is a DATE, not a DATETIME — a birth date has no time of day and
-- must not shift by a day when read back in Asia/Kolkata (UTC+05:30).

ALTER TABLE `worker_profile`
  ADD COLUMN `date_of_birth` DATE NULL AFTER `full_name`,
  ADD COLUMN `email` VARCHAR(254) NULL AFTER `date_of_birth`;
