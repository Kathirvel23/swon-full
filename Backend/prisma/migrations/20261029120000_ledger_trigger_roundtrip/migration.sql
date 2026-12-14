-- Phase 12 QA finding: the append-only trigger written as a bare `SIGNAL` statement
-- is emitted by mysqldump inside a versioned comment whose trailing semicolon ends
-- the statement early, so `mysql < dump.sql` aborts with a syntax error and a
-- partial restore. Wrapping the body in BEGIN…END makes the definition round-trip
-- through mysqldump while enforcing exactly the same rule.

DROP TRIGGER IF EXISTS `trg_ledger_entry_no_update`;

CREATE TRIGGER `trg_ledger_entry_no_update`
BEFORE UPDATE ON `ledger_entry`
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'ledger_entry is append-only: post a reversing event instead';
END;
