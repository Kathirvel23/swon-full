# SWON — Provider Integration Status

## What exists (verified in code)

`Backend/src/payments/payment-gateway.port.ts` defines the only boundary that can move money:

| Capability | Contract |
|---|---|
| Collection | `createCollection({orderPublicId, amountPaise, idempotencyKey, …})` |
| Payout | `createPayout({payoutPublicId, amountPaise, idempotencyKey, recipientRef, …})` |
| Refund | `refund({orderPublicId, providerPaymentId, amountPaise, idempotencyKey, …})` |
| Webhook | `verifyWebhook(headers, body)` — must throw on a bad signature |
| Lookup | optional `lookupPayout` / `lookupRefund` — the only way to resolve an ambiguous outcome |
| Capability | `available: boolean` — false parks the payout queue before any call |

Implementations today:

- **`mock`** — deterministic, simulates provider-side idempotency (a key that already produced a
  definitive result replays it; a timeout is deliberately *not* cached), references are opaque
  `mock:*` strings. Used by unit/e2e tests only.
- **`disabled`** — production default. `available = false`; every money method throws
  `SERVICE_UNAVAILABLE`. Configuration forces `PAYOUTS_ENABLED` off while this adapter is active.

### Update 2026-11-05 — Razorpay adapter exists

`Backend/src/payments/adapters/razorpay.adapter.ts` now implements the whole port against
Razorpay, selected only by `PAYMENT_PROVIDER=razorpay`:

| Capability | Implementation |
|---|---|
| Collection | `POST /v1/payment_links` (hosted `short_url`), `reference_id` = our order public id |
| Webhook | HMAC-SHA256 over the **raw** body, `x-razorpay-signature`, timing-safe compare, `x-razorpay-event-id` as the dedupe id |
| Payout | `POST /v1/payouts` to `fund_account_id`, `X-Payout-Idempotency` = persisted key, `queued/pending` → `PROCESSING` (never `FAILED`) |
| Payout lookup | `GET /v1/payouts?reference_id=…` for ambiguous outcomes |
| Refund | `POST /v1/payments/:id/refund`; payout/refund lookup by payment id is not implemented — an ambiguous refund goes to an admin instead of a guess |
| Errors | provider 5xx → retryable `SERVICE_UNAVAILABLE`; provider 4xx → `VALIDATION_FAILED` |

`NestFactory.create(AppModule, { rawBody: true })` was added so the signature is verified over the
bytes on the wire. Tests (`src/payments/__tests__/razorpay-adapter.spec.ts`) cover the signature
rejection, event mapping, idempotency header and status normalisation against a fake `fetch` — no
credentials, no network.

Still missing before live money: credentials in the server environment, a **beneficiary**
(`fund_account_id` per worker — `worker_profile.recipient_ref` is still empty), the settlement CSV
mapping, and the go-live gates in `FINANCIAL-PRODUCTION-READINESS.md`.

## What a real adapter must implement

1. Server-side order creation returning a provider order id; the internal transaction row is the
   single source of truth for status (no second status store).
2. Payment id capture on the verified webhook; ignore unverified bodies entirely.
3. Webhook signature verification over the **raw** body, constant-time comparison, replay
   protection by `(provider, eventId)` — the Phase 1 table already enforces uniqueness.
4. Payout creation with the idempotency key we persist, plus a status lookup for ambiguous
   outcomes. Payouts require a verified beneficiary (bank/UPI or a Route linked account), which
   does not exist yet.
5. Status normalisation into `PAID | PROCESSING | FAILED` only — never inventing intermediate
   states the ledger cannot post.
6. Timeout semantics: a timeout is `PROCESSING` (ambiguous), never `FAILED`.
7. Rate-limit and outage handling: bounded retries with backoff for idempotent reads; none for
   money-moving writes.

## Blocked inputs

- A Razorpay account, API keys and (for worker payouts) **Route** or RazorpayX approval.
- The official settlement/statement schema for reconciliation mapping.
- The regulatory answer on whether SWON may hold employer funds between collection and payout.

Until those exist, the adapter boundary, the disabled default and the reconciliation models are
complete and tested; live integration is **not** claimed.
