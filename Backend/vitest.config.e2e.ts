import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // All suites share one MySQL — file-level parallelism races the shared
    // job/notification tables (journey + jobs both write jobs). Serialize.
    fileParallelism: false,
    // The suites boot the real Nest app and seed fixtures inside beforeAll
    // (several OTP logins + onboarding + jobs). vitest's 5 s defaults are too
    // tight once the shared test database has accumulated rows — the hook times
    // out, the fixtures are missing and a dozen unrelated assertions fail with
    // misleading 404/409s (2026-10-23: exactly that happened after ~10 runs).
    hookTimeout: 30_000,
    testTimeout: 30_000,
    // Integration runs against the REAL MySQL test database — these values
    // exist only for vitest (process.env wins over .env in @nestjs/config).
    // test/e2e never touches workbridge_dev; OTP cooldown is disabled so
    // suites can request codes back-to-back.
    env: {
      NODE_ENV: 'test',
      // Override with E2E_DATABASE_URL to run against a throwaway schema.
      DATABASE_URL:
        process.env.E2E_DATABASE_URL ?? 'mysql://root:@127.0.0.1:3307/workbridge_test',
      JWT_ACCESS_SECRET: 'e2e-only-secret-0123456789abcdefghijklmnop',
      OTP_COOLDOWN_SEC: '0',
      OTP_TTL_SEC: '120',
      OTP_MAX_ATTEMPTS: '5',
      KYC_ID_SECRET: 'e2e-kyc-secret-0123456789abcdef0123456789abcdef',
      // Phase 1: payouts execute through the queue. The interval processor is
      // off so a suite drives `tick()` deterministically instead of racing it.
      PAYMENT_PROVIDER: 'mock',
      PAYOUTS_ENABLED: 'true',
      PAYOUT_WORKER_ENABLED: 'false',
      // Per-process rate limiter off in e2e — enforcement is covered by dedicated
      // unit tests; the suite otherwise shares one IP and would trip windows.
      KYC_RATE_LIMIT_ENABLED: 'false',
      ATTENDANCE_TOKEN_SECRET: 'e2e-attendance-secret-0123456789abcdef0123456',
      ADMIN_PHONES: '+919000000112,+919000000009',
    },
  },
});
