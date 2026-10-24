-- Correct a future-dated Phase 1 commission policy seed.
-- The original seed used 2026-10-20T00:00:00Z; the pricing resolver correctly
-- refuses a policy that is not yet effective. Only future-dated rows are
-- touched, so an admin-edited policy is never overwritten.

UPDATE `platform_config`
SET `value_json` = JSON_SET(`value_json`, '$.effectiveFrom', '2026-01-01T00:00:00.000Z'),
    `version` = `version` + 1,
    `updated_at` = NOW(3)
WHERE `key` = 'PAYMENT_COMMISSION_POLICY'
  AND JSON_UNQUOTE(JSON_EXTRACT(`value_json`, '$.effectiveFrom')) > DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z');
