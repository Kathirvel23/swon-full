-- Hard delete two accounts by name: worker "Kumar", employer "Kathirvel Hire".
-- Zero dependent business rows were confirmed beforehand (no jobs, applications,
-- attendance or earnings), so this is a true erase, not the console's tombstone.
-- Guarded: if the names match nothing, every statement touches zero rows.

SET @k    = (SELECT id FROM worker_profile   WHERE full_name = 'Kumar'         ORDER BY id LIMIT 1);
SET @e    = (SELECT id FROM employer_profile WHERE org_name  = 'Kathirvel Hire' ORDER BY id LIMIT 1);
SET @kacc = (SELECT account_id FROM worker_profile   WHERE id = @k);
SET @eacc = (SELECT account_id FROM employer_profile WHERE id = @e);

SELECT @k AS kumar_profile, @e AS kathirvel_profile, @kacc AS kumar_account, @eacc AS kathirvel_account;

START TRANSACTION;

-- worker-profile children
DELETE FROM worker_skill         WHERE worker_profile_id = @k;
DELETE FROM availability_slot    WHERE worker_profile_id = @k;
DELETE FROM crew_member          WHERE worker_profile_id = @k;
DELETE FROM quick_match_offer    WHERE worker_profile_id = @k;
DELETE FROM job_staff_assignment WHERE worker_profile_id = @k;
DELETE FROM attendance_record    WHERE worker_profile_id = @k;
DELETE FROM earning              WHERE worker_profile_id = @k;
DELETE FROM payout               WHERE worker_profile_id = @k;
DELETE FROM application          WHERE worker_profile_id = @k;
DELETE FROM worker_profile       WHERE id = @k;

-- employer-profile children (job first needs its own children cleared)
DELETE FROM employer_verification WHERE employer_profile_id = @e;
DELETE FROM job_staff_assignment WHERE job_id IN (SELECT id FROM job WHERE employer_profile_id = @e);
DELETE FROM job_welfare          WHERE job_id IN (SELECT id FROM job WHERE employer_profile_id = @e);
DELETE FROM job_work_day         WHERE job_id IN (SELECT id FROM job WHERE employer_profile_id = @e);
DELETE FROM match_log            WHERE job_id IN (SELECT id FROM job WHERE employer_profile_id = @e);
DELETE FROM quick_match_offer    WHERE job_id IN (SELECT id FROM job WHERE employer_profile_id = @e);
DELETE FROM rating               WHERE job_id IN (SELECT id FROM job WHERE employer_profile_id = @e);
DELETE FROM payment_transaction  WHERE job_id IN (SELECT id FROM job WHERE employer_profile_id = @e);
DELETE FROM job_manager          WHERE job_id IN (SELECT id FROM job WHERE employer_profile_id = @e);
DELETE FROM job                  WHERE employer_profile_id = @e;
DELETE FROM job_manager           WHERE account_id IN (@kacc, @eacc) OR invited_by_account_id IN (@kacc, @eacc);
DELETE FROM employer_profile      WHERE id = @e;

-- account-level rows
DELETE FROM session            WHERE account_id IN (@kacc, @eacc);
DELETE FROM push_token         WHERE account_id IN (@kacc, @eacc);
DELETE FROM notification       WHERE recipient_account_id IN (@kacc, @eacc);
DELETE FROM notification_pref  WHERE account_id IN (@kacc, @eacc);
DELETE FROM sanction           WHERE account_id IN (@kacc, @eacc) OR issued_by_account_id IN (@kacc, @eacc);
DELETE FROM document_access_log WHERE document_id IN (SELECT id FROM kyc_document WHERE submission_id IN (SELECT id FROM kyc_submission WHERE account_id IN (@kacc, @eacc) OR decided_by_account_id IN (@kacc, @eacc)));
DELETE FROM kyc_consent      WHERE submission_id IN (SELECT id FROM kyc_submission WHERE account_id IN (@kacc, @eacc) OR decided_by_account_id IN (@kacc, @eacc));
DELETE FROM kyc_document     WHERE submission_id IN (SELECT id FROM kyc_submission WHERE account_id IN (@kacc, @eacc) OR decided_by_account_id IN (@kacc, @eacc));
DELETE FROM kyc_submission     WHERE account_id IN (@kacc, @eacc) OR decided_by_account_id IN (@kacc, @eacc);
DELETE FROM rating             WHERE rater_account_id IN (@kacc, @eacc) OR ratee_account_id IN (@kacc, @eacc);
DELETE FROM referral_reward    WHERE referrer_account_id IN (@kacc, @eacc) OR referee_account_id IN (@kacc, @eacc);
DELETE FROM role_change_request WHERE account_id IN (@kacc, @eacc) OR decided_by_id IN (@kacc, @eacc);
DELETE FROM idempotency_key    WHERE account_id IN (@kacc, @eacc);
DELETE FROM complaint_event    WHERE actor_account_id IN (@kacc, @eacc);
DELETE FROM complaint          WHERE submitter_account_id IN (@kacc, @eacc) OR resolved_by_account_id IN (@kacc, @eacc);
DELETE FROM match_log          WHERE requested_by_account_id IN (@kacc, @eacc);
DELETE FROM payment_transaction WHERE recorded_by_account_id IN (@kacc, @eacc);
DELETE FROM audit_log          WHERE actor_account_id IN (@kacc, @eacc);
UPDATE account SET referred_by_account_id = NULL WHERE referred_by_account_id IN (@kacc, @eacc);

DELETE FROM account WHERE id IN (@kacc, @eacc);

COMMIT;

SELECT COUNT(*) AS accounts_left FROM account;
SELECT COUNT(*) AS kumar_left FROM worker_profile WHERE full_name = 'Kumar';
SELECT COUNT(*) AS kathirvel_left FROM employer_profile WHERE org_name = 'Kathirvel Hire';
