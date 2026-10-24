import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  PaymentAllocation,
  PaymentOrderCreate,
  PaymentOrderDto,
  PaymentOrderPreview,
  PaymentSimulation,
  WorkerPayout,
} from '@workbridge/contracts';

import { ApiError } from '../common/api-error.js';
import { withIdempotency, type IdempotencyDelegate } from '../common/idempotency.js';
import { DispatcherService } from '../notifications/dispatcher.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  assertAllocationInvariant,
  COMMISSION_POLICY_KEY,
  resolveCommissionPolicy,
  type ResolvedCommissionPolicy,
} from './commission.js';
import {
  assertCollectionTransition,
  assertCollectable,
  assertPayoutTransition,
  assertRefundEligible,
  assertRefundReversal,
} from './payments.domain.js';
import {
  PAYMENT_GATEWAY,
  type PaymentGatewayPort,
  type PayoutSimulation,
  type SimulationHint,
} from './payment-gateway.port.js';

interface EarningLite {
  id: bigint;
  publicId: string;
  status: string;
  amountPaise: bigint;
  grossPaise: bigint | null;
  commissionPaise: bigint | null;
  netPayablePaise: bigint | null;
  commissionRateBp: number | null;
  commissionPolicyVersion: number | null;
  worker: { publicId: string; fullName: string };
}

/**
 * Phase 1 payment orchestration: employer collection, allocations, mock
 * payouts and refunds. Legacy record-only settlement stays in PaymentsService.
 *
 * Invariants:
 *  - One SUCCESSFUL collection per job; retries create NEW failed/cancelled
 *    orders, never a second success.
 *  - Commission is read from the Earning snapshot, never recomputed here.
 *  - Σnet + Σcommission = Σgross, and Σgross = the amount charged.
 *  - Payouts can never exceed an allocation; PAID payouts are terminal.
 */
@Injectable()
export class Phase1PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dispatcher: DispatcherService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGatewayPort,
    private readonly config: ConfigService,
  ) {}

  private idem(): IdempotencyDelegate {
    return this.prisma.idempotencyKey as unknown as IdempotencyDelegate;
  }

  private get nodeEnv(): string {
    return this.config.get<string>('nodeEnv') ?? 'development';
  }

  private get mockEnabled(): boolean {
    return this.config.get<boolean>('payments.mockEnabled') === true;
  }

  private async currentPolicy(): Promise<ResolvedCommissionPolicy> {
    const row = await this.prisma.platformConfig.findUnique({ where: { key: COMMISSION_POLICY_KEY } });
    return resolveCommissionPolicy(row?.valueJson ?? null, row?.version ?? 0);
  }

  private simulationFrom(metadata: unknown): SimulationHint | undefined {
    if (this.nodeEnv === 'production') return undefined;
    if (!metadata || typeof metadata !== 'object') return undefined;
    const sim = (metadata as { simulation?: SimulationHint }).simulation;
    return sim && typeof sim === 'object' ? sim : undefined;
  }

  private defaultSimulation(): PaymentSimulation | undefined {
    if (this.nodeEnv === 'production') return undefined;
    return { collection: 'SUCCESS', payout: 'SUCCESS' };
  }

  /** Deterministic per-worker split from the Earning snapshot. */
  private breakdown(earnings: EarningLite[]): {
    allocations: PaymentAllocation[];
    grossPaise: bigint;
    commissionPaise: bigint;
    netPaise: bigint;
  } {
    const raw = earnings.map((e) => {
      const gross = e.grossPaise ?? e.amountPaise;
      const commission = e.commissionPaise ?? 0n;
      const net = e.netPayablePaise ?? gross - commission;
      return {
        earningPublicId: e.publicId,
        workerPublicId: e.worker.publicId,
        workerName: e.worker.fullName,
        grossPaise: gross,
        commissionPaise: commission,
        netPaise: net,
      };
    });
    const totals = assertAllocationInvariant(raw);
    return {
      allocations: raw.map((a) => ({
        earningPublicId: a.earningPublicId,
        workerPublicId: a.workerPublicId,
        workerName: a.workerName,
        grossPaise: Number(a.grossPaise),
        commissionPaise: Number(a.commissionPaise),
        netPaise: Number(a.netPaise),
      })),
      ...totals,
    };
  }

  private async employerProfileId(accountId: bigint): Promise<bigint> {
    const profile = await this.prisma.employerProfile.findUnique({ where: { accountId } });
    if (!profile) throw new ApiError('PROFILE_INCOMPLETE', 'Complete your organisation profile first');
    return profile.id;
  }

  // ------------------------------------------------------------------ preview
  async previewCollection(accountId: bigint, jobPublicId: string): Promise<PaymentOrderPreview> {
    const employerProfileId = await this.employerProfileId(accountId);
    const job = await this.prisma.job.findUnique({ where: { publicId: jobPublicId } });
    if (!job || job.employerProfileId !== employerProfileId) throw new ApiError('NOT_FOUND', 'Job not found');

    const earnings = (await this.prisma.earning.findMany({
      where: { jobId: job.id },
      include: { worker: { select: { publicId: true, fullName: true } } },
      orderBy: { id: 'asc' },
    })) as unknown as EarningLite[];

    const active = await this.prisma.paymentTransaction.findFirst({
      where: { jobId: job.id, kind: 'COLLECTION', status: { in: ['CREATED', 'PENDING', 'PROCESSING'] } },
      orderBy: { id: 'desc' },
    });
    const paid = await this.prisma.paymentTransaction.findFirst({
      where: { jobId: job.id, kind: 'COLLECTION', status: 'PAID' },
    });

    const collectableEarnings = earnings.filter((e) => e.status === 'APPROVED');
    let blockedReason: string | null = null;
    if (job.status !== 'COMPLETED') blockedReason = 'Complete the job before collecting payment';
    else if (paid) blockedReason = 'This job has already been paid';
    else if (active) blockedReason = 'A payment for this job is already in progress';
    else if (collectableEarnings.length === 0) blockedReason = 'No approved earnings are ready to collect';
    else if (earnings.some((e) => e.status === 'ON_HOLD')) blockedReason = 'An earning is on hold';

    const priced = collectableEarnings.length > 0 ? collectableEarnings : earnings;
    const totals = this.breakdown(priced);

    return {
      jobPublicId: job.publicId,
      jobTitle: job.title,
      currency: 'INR',
      grossPaise: Number(totals.grossPaise),
      commissionPaise: Number(totals.commissionPaise),
      netPaise: Number(totals.netPaise),
      gatewayFeePaise: 0,
      taxPaise: 0,
      totalPaise: Number(totals.grossPaise),
      commissionRateBp: priced[0]?.commissionRateBp ?? 0,
      commissionPolicyVersion: priced[0]?.commissionPolicyVersion ?? 0,
      allocations: totals.allocations,
      collectable: blockedReason === null,
      blockedReason,
      existingOrder: active ? { publicId: active.publicId, status: active.status } : null,
    };
  }

  // ----------------------------------------------------------- create order
  async createCollection(accountId: bigint, input: PaymentOrderCreate, idempotencyKey?: string) {
    if (idempotencyKey === undefined || idempotencyKey.length < 8) {
      throw new ApiError('VALIDATION_FAILED', 'An Idempotency-Key (8+ chars) is required to start a payment');
    }
    return withIdempotency(this.idem(), {
      key: idempotencyKey,
      route: 'POST /payments/orders',
      accountId,
      request: { ...input },
      run: async () => {
        const employerProfileId = await this.employerProfileId(accountId);

        const created = await this.prisma.$transaction(async (tx) => {
          const job = await tx.job.findUnique({ where: { publicId: input.jobPublicId } });
          if (!job || job.employerProfileId !== employerProfileId) throw new ApiError('NOT_FOUND', 'Job not found');
          if (job.status !== 'COMPLETED') {
            throw new ApiError('STATE_INVALID', 'Complete the job before collecting payment');
          }
          // Serialise concurrent order creation for the same job.
          await tx.$queryRaw`SELECT id FROM job WHERE id = ${job.id} FOR UPDATE`;

          const paid = await tx.paymentTransaction.findFirst({
            where: { jobId: job.id, kind: 'COLLECTION', status: 'PAID' },
          });
          if (paid) throw new ApiError('STATE_INVALID', 'This job has already been paid');

          const active = await tx.paymentTransaction.findFirst({
            where: { jobId: job.id, kind: 'COLLECTION', status: { in: ['CREATED', 'PENDING', 'PROCESSING'] } },
          });
          if (active) {
            throw new ApiError('STATE_INVALID', `A payment order is already in progress (${active.publicId})`);
          }

          const earnings = (await tx.earning.findMany({
            where: { jobId: job.id },
            include: { worker: { select: { publicId: true, fullName: true } } },
            orderBy: { id: 'asc' },
          })) as unknown as EarningLite[];
          if (earnings.length === 0) throw new ApiError('NOT_FOUND', 'No earnings exist for this job');
          for (const e of earnings) assertCollectable(e.status);

          const totals = this.breakdown(earnings);
          const order = await tx.paymentTransaction.create({
            data: {
              kind: 'COLLECTION',
              status: 'CREATED',
              jobId: job.id,
              amountPaise: totals.grossPaise,
              grossPaise: totals.grossPaise,
              commissionPaise: totals.commissionPaise,
              gatewayFeePaise: 0n,
              taxPaise: 0n,
              currency: job.currency,
              reference: `order:${job.publicId}`,
              provider: this.gateway.name,
              recordedByAccountId: accountId,
              metadata: { simulation: input.simulation ?? this.defaultSimulation() } as never,
            },
          });

          await tx.paymentEarning.createMany({
            data: earnings.map((e, i) => {
              const a = totals.allocations[i];
              return {
                paymentTransactionId: order.id,
                earningId: e.id,
                amountPaise: BigInt(a.netPaise),
                grossPaise: BigInt(a.grossPaise),
                commissionPaise: BigInt(a.commissionPaise),
                netPaise: BigInt(a.netPaise),
              };
            }),
          });

          return { order, job, totals };
        });

        const provider = await this.gateway.createCollection({
          orderPublicId: created.order.publicId,
          amountPaise: created.order.amountPaise,
          currency: 'INR',
          description: `SWON job ${created.job.publicId} — ${created.job.title}`,
          simulation: (created.order.metadata as { simulation?: SimulationHint } | null)?.simulation,
        });

        const updated = await this.prisma.paymentTransaction.update({
          where: { id: created.order.id },
          data: {
            status: 'PENDING',
            providerOrderId: provider.providerOrderId,
            reference: provider.providerOrderId,
            metadata: {
              ...(created.order.metadata as object),
              checkoutUrl: provider.checkoutUrl,
            } as never,
          },
        });

        await this.prisma.auditLog.create({
          data: {
            actorAccountId: accountId,
            actorRole: 'EMPLOYER',
            action: 'PAYMENT_ORDER_CREATED',
            entityType: 'PAYMENT',
            entityPublicId: updated.publicId,
            afterJson: {
              jobPublicId: created.job.publicId,
              grossPaise: created.totals.grossPaise.toString(),
              commissionPaise: created.totals.commissionPaise.toString(),
              netPaise: created.totals.netPaise.toString(),
            } as never,
          },
        });

        return this.toOrderDto(updated, created.job, created.totals.allocations, provider.checkoutUrl);
      },
    });
  }

  // ---------------------------------------------------------------- read one
  async employerOrder(accountId: bigint, orderPublicId: string): Promise<PaymentOrderDto> {
    const employerProfileId = await this.employerProfileId(accountId);
    const order = await this.prisma.paymentTransaction.findUnique({
      where: { publicId: orderPublicId },
      include: {
        job: { select: { publicId: true, title: true, employerProfileId: true } },
        earnings: {
          include: { earning: { include: { worker: { select: { publicId: true, fullName: true } } } } },
        },
        payouts: true,
      },
    });
    if (!order || order.kind !== 'COLLECTION' || order.job?.employerProfileId !== employerProfileId) {
      throw new ApiError('NOT_FOUND', 'Payment order not found');
    }
    const allocations = order.earnings.map((pe) => ({
      earningPublicId: pe.earning.publicId,
      workerPublicId: pe.earning.worker.publicId,
      workerName: pe.earning.worker.fullName,
      grossPaise: Number(pe.grossPaise ?? pe.amountPaise),
      commissionPaise: Number(pe.commissionPaise ?? 0n),
      netPaise: Number(pe.netPaise ?? pe.amountPaise),
    }));
    return this.toOrderDto(order, order.job, allocations, (order.metadata as { checkoutUrl?: string } | null)?.checkoutUrl ?? null, order.payouts);
  }

  // ------------------------------------------------------- mock confirmation
  /**
   * Phase 1 simulated checkout. The client TRIGGERS the provider simulation;
   * it never supplies success. The event is signed by the adapter and applied
   * through the same verified webhook path a real provider will use.
   */
  async mockConfirm(accountId: bigint, orderPublicId: string): Promise<PaymentOrderDto> {
    if (!this.mockEnabled) throw new ApiError('NOT_FOUND', 'Mock payments are disabled');
    const employerProfileId = await this.employerProfileId(accountId);
    const order = await this.prisma.paymentTransaction.findUnique({
      where: { publicId: orderPublicId },
      include: { job: { select: { employerProfileId: true } } },
    });
    if (!order || order.kind !== 'COLLECTION' || order.job?.employerProfileId !== employerProfileId) {
      throw new ApiError('NOT_FOUND', 'Payment order not found');
    }
    if (!order.providerOrderId) throw new ApiError('STATE_INVALID', 'Order has no provider reference');
    if (order.status === 'PAID' || order.status === 'REFUNDED') {
      throw new ApiError('STATE_INVALID', 'This payment is already final');
    }
    const sim = this.simulationFrom(order.metadata)?.collection ?? 'SUCCESS';
    const built = this.gateway.buildSimulatedEvent(
      { providerOrderId: order.providerOrderId, currency: 'INR' },
      sim,
    );
    const event = { ...built.event, amountPaise: order.amountPaise.toString() };
    const { createHmac } = await import('node:crypto');
    const secret = this.config.get<string>('payments.webhookSecret') ?? '';
    const signature = createHmac('sha256', secret).update(JSON.stringify(event)).digest('hex');
    await this.applyWebhookEvent(this.gateway.name, { 'x-payment-signature': signature }, event);
    return this.employerOrder(accountId, orderPublicId);
  }

  // --------------------------------------------------------------- webhooks
  async applyWebhookEvent(
    provider: string,
    headers: Record<string, string | string[] | undefined>,
    body: unknown,
  ): Promise<{ ok: true; duplicate?: boolean; ignored?: boolean }> {
    if (provider !== this.gateway.name) throw new ApiError('NOT_FOUND', 'Unknown provider');
    const event = this.gateway.verifyWebhook(headers, body);

    let eventRow: { id: bigint };
    try {
      eventRow = await this.prisma.paymentWebhookEvent.create({
        data: { provider, eventId: event.eventId, type: event.type, payload: event as never },
        select: { id: true },
      });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') {
        return { ok: true, duplicate: true }; // replay: safe no-op
      }
      throw e;
    }

    try {
      if (event.type === 'REFUND_SUCCEEDED' || event.type === 'REFUND_FAILED') {
        // Phase 1 refunds are applied synchronously by the admin action.
        await this.prisma.paymentWebhookEvent.update({
          where: { id: eventRow.id },
          data: { status: 'IGNORED', processedAt: new Date() },
        });
        return { ok: true, ignored: true };
      }

      const order = await this.prisma.paymentTransaction.findUnique({
        where: { providerOrderId: event.providerOrderId },
      });
      if (!order || order.kind !== 'COLLECTION') {
        await this.prisma.paymentWebhookEvent.update({
          where: { id: eventRow.id },
          data: { status: 'IGNORED', processedAt: new Date() },
        });
        return { ok: true, ignored: true };
      }
      if (event.amountPaise !== order.amountPaise.toString()) {
        throw new ApiError('AMOUNT_MISMATCH', 'Webhook amount does not match the order');
      }

      const targetByType = {
        PAYMENT_PAID: 'PAID',
        PAYMENT_FAILED: 'FAILED',
        PAYMENT_PENDING: 'PENDING',
        PAYMENT_CANCELLED: 'CANCELLED',
        PAYMENT_EXPIRED: 'EXPIRED',
      } as const;
      const target = targetByType[event.type];

      await this.prisma.$transaction(async (tx) => {        const fresh = await tx.paymentTransaction.findUniqueOrThrow({ where: { id: order.id } });
        assertCollectionTransition(fresh.status, target);
        if (fresh.status === target) return;

        await tx.paymentTransaction.update({
          where: { id: order.id },
          data: {
            status: target,
            ...(target === 'PAID'
              ? {
                  providerPaymentId: event.providerPaymentId ?? null,
                  paidAt: new Date(event.occurredAt),
                  reference: event.providerOrderId,
                }
              : {}),
            ...(target === 'FAILED'
              ? { failureReason: (event.reason ?? 'Provider declined').slice(0, 255) }
              : {}),
          },
        });

        if (target === 'PAID') {
          const allocations = await tx.paymentEarning.findMany({
            where: { paymentTransactionId: order.id },
            include: {
              earning: {
                select: {
                  workerProfileId: true,
                  worker: { select: { publicId: true, recipientRef: true } },
                },
              },
            },
          });
          for (const pe of allocations) {
            await tx.earning.updateMany({
              where: { id: pe.earningId, status: 'APPROVED' },
              data: { status: 'PROCESSING' },
            });
            await tx.payout.upsert({
              where: {
                transactionId_earningId: { transactionId: order.id, earningId: pe.earningId },
              },
              create: {
                transactionId: order.id,
                earningId: pe.earningId,
                workerProfileId: pe.earning.workerProfileId,
                amountPaise: pe.netPaise ?? pe.amountPaise,
                status: 'PENDING',
                provider: this.gateway.name,
                recipientRef:
                  pe.earning.worker.recipientRef ?? `mock:${pe.earning.worker.publicId}`,
              },
              update: {},
            });
          }
        }
      });

      if (target === 'PAID') {
        const sim = this.simulationFrom(order.metadata)?.payout ?? 'SUCCESS';
        if (sim !== 'PENDING') {
          const payouts = await this.prisma.payout.findMany({
            where: { transactionId: order.id, status: 'PENDING' },
            select: { id: true },
          });
          for (const p of payouts) await this.processPayout(p.id, sim);
        }
      }

      await this.prisma.paymentWebhookEvent.update({
        where: { id: eventRow.id },
        data: { status: 'APPLIED', processedAt: new Date() },
      });
      return { ok: true };
    } catch (e) {
      await this.prisma.paymentWebhookEvent
        .update({
          where: { id: eventRow.id },
          data: {
            status: 'FAILED',
            errorMessage: (e as Error).message.slice(0, 255),
            processedAt: new Date(),
          },
        })
        .catch(() => undefined);
      throw e;
    }
  }

  // ---------------------------------------------------------------- payouts
  async processPayout(payoutId: bigint, simulation: PayoutSimulation = 'SUCCESS'): Promise<void> {
    const payout = await this.prisma.payout.findUnique({
      where: { id: payoutId },
      include: { earning: { select: { publicId: true } } },
    });
    if (!payout) return;
    if (payout.status === 'PAID' || payout.status === 'REVERSED') return;
    assertPayoutTransition(payout.status, 'PROCESSING');

    const attemptNo = payout.attempts + 1;
    await this.prisma.payout.update({
      where: { id: payout.id },
      data: { status: 'PROCESSING', attempts: attemptNo, initiatedAt: new Date(), provider: this.gateway.name },
    });
    await this.prisma.payoutAttempt.create({
      data: { payoutId: payout.id, attemptNo, status: 'PROCESSING' },
    });

    const result = await this.gateway.createPayout({
      payoutPublicId: payout.publicId,
      amountPaise: payout.amountPaise,
      currency: 'INR',
      recipientRef: payout.recipientRef ?? `mock:${payout.workerProfileId}`,
      description: `SWON payout ${payout.publicId}`,
      simulation,
    });

    if (result.status === 'PAID') {
      const paidAt = new Date();
      await this.prisma.$transaction([
        this.prisma.payout.update({
          where: { id: payout.id },
          data: {
            status: 'PAID',
            providerTransferId: result.providerTransferId ?? null,
            paidAt,
            failureReason: null,
          },
        }),
        this.prisma.payoutAttempt.update({
          where: { payoutId_attemptNo: { payoutId: payout.id, attemptNo } },
          data: { status: 'PAID', providerRef: result.providerTransferId ?? null },
        }),
        this.prisma.earning.updateMany({
          where: { id: payout.earningId, status: { in: ['PROCESSING', 'APPROVED'] } },
          data: { status: 'PAID', paidAt },
        }),
      ]);
      await this.audit('PAYOUT_PAID', payout.publicId, {
        amountPaise: payout.amountPaise.toString(),
        providerTransferId: result.providerTransferId ?? null,
      });
      await this.notifyWorkerPayout(payout.workerProfileId, payout.publicId, 'PAID');
      return;
    }

    if (result.status === 'FAILED') {
      await this.prisma.$transaction([
        this.prisma.payout.update({
          where: { id: payout.id },
          data: { status: 'FAILED', failureReason: (result.reason ?? 'Provider declined').slice(0, 255) },
        }),
        this.prisma.payoutAttempt.update({
          where: { payoutId_attemptNo: { payoutId: payout.id, attemptNo } },
          data: {
            status: 'FAILED',
            errorCode: result.errorCode ?? null,
            errorMessage: (result.reason ?? null)?.slice(0, 255) ?? null,
          },
        }),
      ]);
      await this.audit('PAYOUT_FAILED', payout.publicId, { reason: result.reason ?? null });
      await this.notifyWorkerPayout(payout.workerProfileId, payout.publicId, 'FAILED');
      return;
    }

    // PROCESSING (timeout / pending): stays retryable, never claims success.
    await this.prisma.payout.update({
      where: { id: payout.id },
      data: {
        status: 'PROCESSING',
        failureReason: (result.reason ?? 'Awaiting provider confirmation').slice(0, 255),
      },
    });
    await this.prisma.payoutAttempt.update({
      where: { payoutId_attemptNo: { payoutId: payout.id, attemptNo } },
      data: {
        status: 'PROCESSING',
        errorCode: result.errorCode ?? null,
        errorMessage: (result.reason ?? null)?.slice(0, 255) ?? null,
      },
    });
    await this.audit('PAYOUT_PROCESSING', payout.publicId, { reason: result.reason ?? null });
  }

  private async notifyWorkerPayout(workerProfileId: bigint, payoutPublicId: string, state: 'PAID' | 'FAILED') {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { id: workerProfileId },
      select: { accountId: true },
    });
    if (!worker) return;
    await this.dispatcher.enqueue({
      eventKey: 'PAYMENT_RECORDED',
      recipientAccountIds: [worker.accountId],
      contextType: 'EARNING',
      contextPublicId: payoutPublicId,
      args: { state },
    });
  }

  private async audit(action: string, entityPublicId: string, after: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: {
        actorRole: 'SYSTEM',
        action,
        entityType: 'PAYOUT',
        entityPublicId,
        afterJson: after as never,
      },
    });
  }

  // ------------------------------------------------------------ worker view
  async myPayouts(accountId: bigint, status?: string): Promise<WorkerPayout[]> {
    const wp = await this.prisma.workerProfile.findUnique({ where: { accountId } });
    if (!wp) throw new ApiError('PROFILE_INCOMPLETE', 'Complete your work profile first');
    const rows = await this.prisma.payout.findMany({
      where: { workerProfileId: wp.id, ...(status ? { status: { in: status.split(',') } } : {}) },
      orderBy: { id: 'desc' },
      take: 100,
      include: {
        earning: { select: { publicId: true } },
        transaction: { select: { job: { select: { publicId: true, title: true } } } },
      },
    });
    return rows.map((p) => ({
      publicId: p.publicId,
      status: p.status as WorkerPayout['status'],
      amountPaise: Number(p.amountPaise),
      currency: 'INR',
      providerTransferId: p.providerTransferId,
      failureReason: p.failureReason,
      jobPublicId: p.transaction.job?.publicId ?? '',
      jobTitle: p.transaction.job?.title ?? '',
      earningPublicId: p.earning.publicId,
      createdAt: p.createdAt.toISOString(),
      paidAt: p.paidAt?.toISOString() ?? null,
    }));
  }

  // ----------------------------------------------------------------- refund
  /** Admin-only full refund. Q3=A: REFUSED if any payout is already PAID. */
  async refundCollection(adminId: bigint, orderPublicId: string, reason: string): Promise<PaymentOrderDto> {
    const order = await this.prisma.paymentTransaction.findUnique({
      where: { publicId: orderPublicId },
      include: {
        job: { select: { publicId: true, title: true } },
        earnings: { include: { earning: { select: { id: true, publicId: true, status: true } } } },
        payouts: { select: { id: true, status: true } },
        refund: true,
      },
    });
    if (!order || order.kind !== 'COLLECTION') throw new ApiError('NOT_FOUND', 'Payment order not found');
    if (order.refund) throw new ApiError('STATE_INVALID', 'This payment has already been refunded');
    assertRefundEligible(order.status, order.payouts.map((p) => p.status));

    const providerRefund = await this.gateway.refund({
      orderPublicId: order.publicId,
      providerPaymentId: order.providerPaymentId ?? '',
      amountPaise: order.amountPaise,
      currency: 'INR',
      reason,
    });
    if (providerRefund.status !== 'SUCCEEDED') {
      throw new ApiError('SERVICE_UNAVAILABLE', 'Refund was not accepted by the provider');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.update({ where: { id: order.id }, data: { status: 'REFUNDED' } });
      await tx.paymentRefund.create({
        data: {
          transactionId: order.id,
          amountPaise: order.amountPaise,
          reason,
          status: 'SUCCEEDED',
          providerRefundId: providerRefund.providerRefundId ?? null,
          requestedByAccountId: adminId,
          processedAt: new Date(),
        },
      });
      for (const p of order.payouts) {
        if (p.status !== 'PAID') {
          await tx.payout.update({ where: { id: p.id }, data: { status: 'REVERSED' } });
        }
      }
      for (const pe of order.earnings) {
        if (pe.earning.status === 'PROCESSING' || pe.earning.status === 'APPROVED') {
          assertRefundReversal(pe.earning.status);
          await tx.earning.update({
            where: { id: pe.earning.id },
            data: { status: 'APPROVED', paidAt: null },
          });
        }
      }
      await tx.auditLog.create({
        data: {
          actorAccountId: adminId,
          actorRole: 'ADMIN',
          action: 'PAYMENT_REFUNDED',
          entityType: 'PAYMENT',
          entityPublicId: order.publicId,
          afterJson: { reason, amountPaise: order.amountPaise.toString() } as never,
        },
      });
    });

    const refreshed = await this.prisma.paymentTransaction.findUniqueOrThrow({ where: { id: order.id } });
    const allocations = order.earnings.map((pe) => ({
      earningPublicId: pe.earning.publicId,
      workerPublicId: '',
      workerName: '',
      grossPaise: 0,
      commissionPaise: 0,
      netPaise: 0,
    }));
    return this.toOrderDto(refreshed, order.job, allocations, null);
  }

  // ---------------------------------------------------------- admin actions
  async retryPayout(adminId: bigint, payoutPublicId: string): Promise<void> {
    const payout = await this.prisma.payout.findUnique({ where: { publicId: payoutPublicId } });
    if (!payout) throw new ApiError('NOT_FOUND', 'Payout not found');
    if (payout.status === 'PAID' || payout.status === 'REVERSED') {
      throw new ApiError('STATE_INVALID', `A ${payout.status} payout cannot be retried`);
    }
    await this.processPayout(payout.id, 'SUCCESS');
    await this.prisma.auditLog.create({
      data: {
        actorAccountId: adminId,
        actorRole: 'ADMIN',
        action: 'PAYOUT_RETRIED',
        entityType: 'PAYOUT',
        entityPublicId: payoutPublicId,
      },
    });
  }

  /** Q5=A: an admin may mark a stuck payout FAILED (never PAID). */
  async failPayout(adminId: bigint, payoutPublicId: string, reason: string): Promise<void> {
    const payout = await this.prisma.payout.findUnique({ where: { publicId: payoutPublicId } });
    if (!payout) throw new ApiError('NOT_FOUND', 'Payout not found');
    if (payout.status === 'PAID' || payout.status === 'REVERSED') {
      throw new ApiError('STATE_INVALID', `A ${payout.status} payout cannot be failed`);
    }
    assertPayoutTransition(payout.status, 'FAILED');
    await this.prisma.payout.update({
      where: { id: payout.id },
      data: { status: 'FAILED', failureReason: reason.slice(0, 255) },
    });
    await this.prisma.auditLog.create({
      data: {
        actorAccountId: adminId,
        actorRole: 'ADMIN',
        action: 'PAYOUT_FORCED_FAILED',
        entityType: 'PAYOUT',
        entityPublicId: payoutPublicId,
        beforeJson: { status: payout.status } as never,
        afterJson: { status: 'FAILED', reason } as never,
      },
    });
  }

  // ------------------------------------------------------------------ dto
  private toOrderDto(
    order: {
      publicId: string;
      status: string;
      grossPaise: bigint;
      commissionPaise: bigint;
      gatewayFeePaise: bigint;
      taxPaise: bigint;
      amountPaise: bigint;
      provider: string | null;
      providerOrderId: string | null;
      failureReason: string | null;
      createdAt: Date;
      paidAt: Date | null;
    },
    job: { publicId: string; title: string } | null,
    allocations: PaymentAllocation[],
    checkoutUrl: string | null,
    payouts?: Array<{ publicId: string; status: string; amountPaise: bigint; failureReason: string | null; providerTransferId: string | null }>,
  ): PaymentOrderDto {
    return {
      publicId: order.publicId,
      kind: 'COLLECTION',
      status: order.status as PaymentOrderDto['status'],
      jobPublicId: job?.publicId ?? '',
      jobTitle: job?.title ?? '',
      grossPaise: Number(order.grossPaise),
      commissionPaise: Number(order.commissionPaise),
      netPaise: Number(order.amountPaise - order.commissionPaise),
      gatewayFeePaise: Number(order.gatewayFeePaise),
      taxPaise: Number(order.taxPaise),
      amountPaise: Number(order.amountPaise),
      currency: 'INR',
      provider: order.provider,
      providerOrderId: order.providerOrderId,
      checkoutUrl,
      failureReason: order.failureReason,
      allocations,
      ...(payouts
        ? {
            payouts: payouts.map((p) => ({
              publicId: p.publicId,
              status: p.status as 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'REVERSED',
              amountPaise: Number(p.amountPaise),
              failureReason: p.failureReason,
              providerTransferId: p.providerTransferId,
            })),
          }
        : {}),
      createdAt: order.createdAt.toISOString(),
      paidAt: order.paidAt?.toISOString() ?? null,
    };
  }
}
