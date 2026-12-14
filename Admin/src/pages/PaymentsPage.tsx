import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { ApiError, api } from '../api';
import { Dialog } from '../components/Dialog';
import { useToast } from '../components/Toast';
import { navigateTo } from '../lib/router';
import { PaymentsPhase1 } from '../PaymentsPhase1';
import { Button, Card, DataTable, EmptyState, ErrorBanner, ErrorState, LoadingState, StatusPill, Toolbar, statusTone, type Column } from '../ui';

const errText = (e: unknown, fallback: string): string =>
  e instanceof ApiError ? `${e.code}: ${e.message}` : fallback;

type EarningRow = {
  publicId: string;
  amountPaise: string;
  status: string;
  job: { publicId: string; title: string };
  workerFullName: string;
  holdComplaint?: { publicId: string; type: string; status: string } | null;
  approvedAt?: string | null;
  updatedAt: string;
};
type TxRow = {
  publicId: string;
  status: string;
  amountPaise: string;
  reference: string;
  paidAt?: string | null;
  createdAt: string;
  earnings: { earningPublicId: string; status: string }[];
};
type Overview = { awaitingPayment: EarningRow[]; onHold: EarningRow[]; recentTransactions: TxRow[] };

const rupees = (paise: string): string =>
  `₹${Math.round(Number(paise) / 100).toLocaleString('en-IN')}`;

export function PaymentsPage(): ReactElement {
  const toast = useToast();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [releaseTarget, setReleaseTarget] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api.get<Overview>('/admin/payments/overview'));
      setError(null);
    } catch (e) {
      setError(errText(e, 'Failed to load payments'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const release = async (publicId: string) => {
    setBusy(true);
    try {
      await api.post(`/admin/payments/earnings/${publicId}/release-hold`, { reason: (reasons[publicId] ?? '').trim() });
      await load();
      toast.success('Hold released', `Earning ${publicId} moves to the payment queue`);
    } catch (e) {
      setError(errText(e, 'Release failed'));
    } finally {
      setBusy(false);
    }
  };

  if (error && !data) {
    return (
      <section>
        <ErrorState message={error} onRetry={() => void load()} />
      </section>
    );
  }
  if (!data) return <LoadingState label="Loading payments overview…" />;

  const awaitingColumns: Column<EarningRow>[] = [
    {
      key: 'amount',
      header: 'Amount',
      num: true,
      render: (e) => <strong className="money">{rupees(e.amountPaise)}</strong>,
    },
    { key: 'worker', header: 'Worker', render: (e) => e.workerFullName },
    {
      key: 'job',
      header: 'Job',
      render: (e) => (
        <button
          type="button"
          className="link-btn"
          onClick={() => navigateTo({ page: 'jobs', openId: e.job.publicId, status: null, query: e.job.publicId })}
        >
          {e.job.title}
        </button>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) => <StatusPill tone={statusTone(e.status)}>{e.status}</StatusPill>,
    },
    {
      key: 'approved',
      header: 'Approved',
      render: (e) => (e.approvedAt ? new Date(e.approvedAt).toLocaleDateString('en-IN') : '—'),
    },
  ];

  const txColumns: Column<TxRow>[] = [
    {
      key: 'amount',
      header: 'Amount',
      num: true,
      render: (t) => <strong className="money">{rupees(t.amountPaise)}</strong>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <StatusPill tone={statusTone(t.status)}>{t.status}</StatusPill>,
    },
    { key: 'ref', header: 'Reference', render: (t) => <code>{t.reference}</code> },
    { key: 'date', header: 'Recorded', render: (t) => new Date(t.createdAt).toLocaleDateString('en-IN') },
    { key: 'earnings', header: 'Earnings', num: true, render: (t) => t.earnings.length },
  ];

  return (
    <section>
      <ErrorBanner error={error} />
      <Toolbar onRefresh={() => void load()} hint="Live earnings holds, approved payout queue, and collections" />

      <h2>On hold ({data.onHold.length})</h2>
      {data.onHold.length === 0 ? (
        <EmptyState
          title="No held earnings"
          hint="Nothing is on hold right now — released earnings move to the awaiting-payment queue."
        />
      ) : (
        data.onHold.map((e) => (
          <Card key={e.publicId}>
            <div className="row-between">
              <strong className="money md">{rupees(e.amountPaise)}</strong>
              {e.holdComplaint ? (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() =>
                    navigateTo({
                      page: 'complaints',
                      openId: e.holdComplaint!.publicId,
                      status: null,
                      query: null,
                    })
                  }
                >
                  Open Case {e.holdComplaint.publicId} →
                </button>
              ) : null}
            </div>
            <p className="muted">
              {e.workerFullName} ·{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => navigateTo({ page: 'jobs', openId: e.job.publicId, status: null, query: e.job.publicId })}
              >
                {e.job.title}
              </button>
            </p>
            <div className="row-inline">
              <input
                className="grow"
                value={reasons[e.publicId] ?? ''}
                onChange={(ev) => setReasons((prev) => ({ ...prev, [e.publicId]: ev.target.value }))}
                placeholder="Release reason (min 5 chars) — audited"
                aria-label={`Release reason for ${e.publicId}`}
              />
              <Button
                variant="primary"
                size="sm"
                disabled={busy || (reasons[e.publicId] ?? '').trim().length < 5}
                onClick={() => setReleaseTarget(e.publicId)}
              >
                Release hold
              </Button>
            </div>
          </Card>
        ))
      )}

      <h2>Approved, awaiting payment ({data.awaitingPayment.length})</h2>
      <DataTable
        label="Approved earnings awaiting payment"
        columns={awaitingColumns}
        rows={data.awaitingPayment}
        rowKey={(e) => e.publicId}
        empty={<EmptyState title="Nothing waiting" hint="No approved earnings are waiting for payment." />}
      />

      <h2>Recent recorded payments ({data.recentTransactions.length})</h2>
      <DataTable
        label="Recent recorded payments"
        columns={txColumns}
        rows={data.recentTransactions}
        rowKey={(t) => t.publicId}
        empty={<EmptyState title="No payments recorded yet" hint="Recorded payouts will show up here." />}
      />

      <Dialog
        open={releaseTarget !== null}
        title="Release this hold?"
        onClose={() => setReleaseTarget(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setReleaseTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => {
                const id = releaseTarget;
                setReleaseTarget(null);
                if (id) void release(id);
              }}
            >
              Confirm release
            </Button>
          </>
        }
      >
        <p>This releases a held earning into the awaiting-payment queue so it can be paid out. Audited.</p>
        <p className="muted">Reason: &ldquo;{(releaseTarget ? (reasons[releaseTarget] ?? '') : '').trim()}&rdquo;.</p>
      </Dialog>

      <PaymentsPhase1 />
    </section>
  );
}
