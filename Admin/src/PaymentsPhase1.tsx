import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { api } from './api';
import { Dialog } from './components/Dialog';
import { useToast } from './components/Toast';
import { navigateTo } from './lib/router';
import { Button, Card, ErrorBanner, StatusPill, statusTone } from './ui';

type OrderRow = {
  publicId: string;
  status: string;
  jobPublicId: string | null;
  jobTitle: string | null;
  grossPaise: string;
  commissionPaise: string;
  netPaise: string;
  amountPaise: string;
  reference: string;
  providerOrderId: string | null;
  failureReason: string | null;
  payouts: number;
  refund: { publicId: string; status: string } | null;
  createdAt: string;
  paidAt: string | null;
};

type PayoutRow = {
  publicId: string;
  status: string;
  amountPaise: string;
  workerName: string;
  orderPublicId: string;
  jobPublicId: string | null;
  jobTitle: string | null;
  providerTransferId: string | null;
  attempts: number;
  failureReason: string | null;
  createdAt: string;
  paidAt: string | null;
};

const inr = (paise: string | number) => `₹${(Number(paise) / 100).toLocaleString('en-IN')}`;

/**
 * Phase 1 collections + payouts. Read-only monitoring plus tightly-scoped
 * actions: refund (unpaid allocations only), retry, and force-fail.
 * No action in this screen can mark a payment or payout PAID.
 */
export function PaymentsPhase1(): ReactElement {
  const toast = useToast();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refundTarget, setRefundTarget] = useState<OrderRow | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [failTarget, setFailTarget] = useState<PayoutRow | null>(null);
  const [failReason, setFailReason] = useState('');

  const load = useCallback(async () => {
    try {
      const [o, p] = await Promise.all([
        api.get<OrderRow[]>('/admin/payments/orders?limit=20'),
        api.get<PayoutRow[]>('/admin/payments/payouts?limit=20'),
      ]);
      setOrders(o);
      setPayouts(p);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load Phase 1 payments');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refund = async () => {
    if (!refundTarget) return;
    setBusy(true);
    try {
      await api.post(`/admin/payments/orders/${refundTarget.publicId}/refund`, {
        reason: refundReason.trim(),
      });
      toast.success('Refund recorded', refundTarget.publicId);
      setRefundTarget(null);
      setRefundReason('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Refund failed');
    } finally {
      setBusy(false);
    }
  };

  const retry = async (p: PayoutRow) => {
    setBusy(true);
    try {
      await api.post(`/admin/payments/payouts/${p.publicId}/retry`, {});
      toast.success('Payout retried', p.publicId);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Retry failed');
    } finally {
      setBusy(false);
    }
  };

  const forceFail = async () => {
    if (!failTarget) return;
    setBusy(true);
    try {
      await api.post(`/admin/payments/payouts/${failTarget.publicId}/fail`, {
        reason: failReason.trim(),
      });
      toast.success('Payout marked failed', failTarget.publicId);
      setFailTarget(null);
      setFailReason('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h2>Collections (Phase 1)</h2>
      <ErrorBanner error={error} />
      <Card>
        {orders.length === 0 ? (
          <p className="muted">No collection orders yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Job</th>
                <th>Gross</th>
                <th>Commission</th>
                <th>Worker net</th>
                <th>Status</th>
                <th>Reference</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.publicId}>
                  <td className="mono">{o.publicId}</td>
                  <td>
                    {o.jobPublicId && o.jobTitle ? (
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() =>
                          navigateTo({
                            page: 'jobs',
                            openId: o.jobPublicId,
                            status: null,
                            query: o.jobPublicId,
                          })
                        }
                      >
                        {o.jobTitle}
                      </button>
                    ) : (
                      o.jobTitle ?? '—'
                    )}
                  </td>
                  <td>{inr(o.grossPaise)}</td>
                  <td>{inr(o.commissionPaise)}</td>
                  <td>{inr(o.netPaise)}</td>
                  <td>
                    <StatusPill tone={statusTone(o.status)}>{o.status}</StatusPill>
                    {o.refund ? <span className="muted"> · refunded</span> : null}
                  </td>
                  <td className="mono">{o.providerOrderId ?? o.reference}</td>
                  <td>
                    {o.status === 'PAID' && !o.refund ? (
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={busy}
                        onClick={() => {
                          setRefundReason('');
                          setRefundTarget(o);
                        }}
                      >
                        Refund
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <h2>Payouts (Phase 1)</h2>
      <Card>
        {payouts.length === 0 ? (
          <p className="muted">No payouts yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Payout</th>
                <th>Worker</th>
                <th>Job</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Transfer</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.publicId}>
                  <td className="mono">{p.publicId}</td>
                  <td>{p.workerName}</td>
                  <td>
                    {p.jobPublicId && p.jobTitle ? (
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() =>
                          navigateTo({
                            page: 'jobs',
                            openId: p.jobPublicId,
                            status: null,
                            query: p.jobPublicId,
                          })
                        }
                      >
                        {p.jobTitle}
                      </button>
                    ) : (
                      p.jobTitle ?? '—'
                    )}
                  </td>
                  <td>{inr(p.amountPaise)}</td>
                  <td>
                    <StatusPill tone={statusTone(p.status)}>{p.status}</StatusPill>
                    {p.failureReason ? <div className="muted">{p.failureReason}</div> : null}
                  </td>
                  <td>{p.attempts}</td>
                  <td className="mono">{p.providerTransferId ?? '—'}</td>
                  <td>
                    {p.status !== 'PAID' && p.status !== 'REVERSED' ? (
                      <div className="row-inline">
                        <Button size="sm" disabled={busy} onClick={() => void retry(p)}>
                          Retry
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busy}
                          onClick={() => {
                            setFailReason('');
                            setFailTarget(p);
                          }}
                        >
                          Mark failed
                        </Button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Dialog
        open={refundTarget !== null}
        title="Refund this collection?"
        onClose={() => setRefundTarget(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRefundTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={busy || refundReason.trim().length < 5}
              onClick={() => void refund()}
            >
              Confirm refund
            </Button>
          </>
        }
      >
        <p>
          Full refund of {refundTarget ? inr(refundTarget.amountPaise) : ''}. Allowed only while no
          worker payout is PAID. Earnings return to APPROVED so they can be collected again.
        </p>
        <label className="field-label" htmlFor="refund-reason">
          Reason
        </label>
        <input
          id="refund-reason"
          className="full"
          value={refundReason}
          onChange={(e) => setRefundReason(e.target.value)}
          placeholder="At least 5 characters"
        />
      </Dialog>

      <Dialog
        open={failTarget !== null}
        title="Mark this payout as failed?"
        onClose={() => setFailTarget(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setFailTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={busy || failReason.trim().length < 5}
              onClick={() => void forceFail()}
            >
              Mark failed
            </Button>
          </>
        }
      >
        <p className="muted">
          This records a FAILED state so the payout can be retried. It never marks a payout as paid
          — only the provider adapter can do that. The action is audited.
        </p>
        <label className="field-label" htmlFor="fail-reason">
          Reason
        </label>
        <input
          id="fail-reason"
          className="full"
          value={failReason}
          onChange={(e) => setFailReason(e.target.value)}
          placeholder="At least 5 characters"
        />
      </Dialog>
    </>
  );
}


