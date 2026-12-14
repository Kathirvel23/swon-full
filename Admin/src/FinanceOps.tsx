import { useCallback, useEffect, useState, type ReactElement, type ReactNode } from 'react';

import { api } from './api';
import { useToast } from './components/Toast';
import { Button, Card, EmptyState, ErrorBanner, LoadingState, StatusPill, statusTone } from './ui';

/**
 * Phase 3 + Phase 10 admin surfaces: finance overview, adjustments, monthly close.
 *
 * Read-mostly by design. The only writes are: request an adjustment (which the
 * backend may route to a second admin), approve/reject/reverse one, and close a
 * month. None of them can move money, and none can edit a ledger entry.
 */

const rupees = (paise: string | number): string => {
  const value = typeof paise === 'number' ? paise : Number(paise);
  if (!Number.isFinite(value)) return '—';
  return `₹${(value / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

function Section({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactElement;
  children: ReactNode;
}): ReactElement {
  return (
    <Card>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2>{title}</h2>
        {actions}
      </div>
      {children}
    </Card>
  );
}

// ------------------------------------------------------------------ overview

type Overview = {
  collections: { count: number; grossPaise: string; commissionPaise: string };
  refunds: { count: number; amountPaise: string };
  payouts: { totalPaise: string; byStatus: Record<string, { count: number; paise: string }> };
  workerPayable: { count: number; paise: string };
  ledgerBalances: { clearingPaise: string; receivablesPaise: string; revenuePaise: string; payablesPaise: string };
  exceptions: {
    openAlerts: number;
    deadPayoutJobs: number;
    integrity: { status: string; issueCount: number; checkedAt: string } | null;
  };
  alerts: Array<{ code: string; severity: string; summary: string; occurrences: number; lastSeenAt: string }>;
  disclaimer: string;
};

export function OverviewPanel(): ReactElement {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<Overview>('/admin/finance/overview');
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) return <LoadingState label="Loading finance overview…" />;

  return (
    <>
      <ErrorBanner error={error} />
      {data ? (
        <>
          <Section title="Position" actions={<Button onClick={() => void load()}>Refresh</Button>}>
            <div className="grid">
              <div>
                <div className="muted">Collected (gross)</div>
                <strong>{rupees(data.collections.grossPaise)}</strong>
                <div className="muted">{data.collections.count} orders · commission {rupees(data.collections.commissionPaise)}</div>
              </div>
              <div>
                <div className="muted">Worker payable</div>
                <strong>{rupees(data.workerPayable.paise)}</strong>
                <div className="muted">{data.workerPayable.count} earnings not yet paid</div>
              </div>
              <div>
                <div className="muted">Clearing balance</div>
                <strong>{rupees(data.ledgerBalances.clearingPaise)}</strong>
                <div className="muted">cash held for unpaid work + commission</div>
              </div>
              <div>
                <div className="muted">Revenue recognised</div>
                <strong>{rupees(data.ledgerBalances.revenuePaise)}</strong>
                <div className="muted">receivables {rupees(data.ledgerBalances.receivablesPaise)}</div>
              </div>
            </div>
            <p className="muted">{data.disclaimer}</p>
          </Section>

          <Section title="Exposure">
            <div className="grid">
              <div>
                <div className="muted">Payouts paid</div>
                <strong>{rupees(data.payouts.totalPaise)}</strong>
                <div className="muted">
                  {Object.entries(data.payouts.byStatus)
                    .map(([status, v]) => `${status} ${v.count}`)
                    .join(' · ') || 'no payouts yet'}
                </div>
              </div>
              <div>
                <div className="muted">Refunds</div>
                <strong>{rupees(data.refunds.amountPaise)}</strong>
                <div className="muted">{data.refunds.count} successful</div>
              </div>
              <div>
                <div className="muted">Ledger integrity</div>
                <strong>{data.exceptions.integrity?.status ?? 'not run'}</strong>
                <div className="muted">
                  {data.exceptions.integrity
                    ? `${data.exceptions.integrity.issueCount} issues · ${new Date(data.exceptions.integrity.checkedAt).toLocaleString('en-IN')}`
                    : 'run the sweep to establish a baseline'}
                </div>
              </div>
              <div>
                <div className="muted">Open alerts</div>
                <strong>{data.exceptions.openAlerts}</strong>
                <div className="muted">{data.exceptions.deadPayoutJobs} dead payout jobs</div>
              </div>
            </div>
          </Section>

          <Section title="Alerts">
            {data.alerts.length === 0 ? (
              <EmptyState title="Nothing open" hint="Integrity and payout alerts appear here." />
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Severity</th>
                      <th>Code</th>
                      <th>Finding</th>
                      <th>Seen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.alerts.map((alert) => (
                      <tr key={alert.code}>
                        <td>
                          <StatusPill tone={alert.severity === 'CRITICAL' ? 'danger' : 'warning'}>{alert.severity}</StatusPill>
                        </td>
                        <td>{alert.code}</td>
                        <td>{alert.summary}</td>
                        <td>
                          {alert.occurrences}×
                          <div className="muted">{new Date(alert.lastSeenAt).toLocaleString('en-IN')}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </>
      ) : null}
    </>
  );
}

// --------------------------------------------------------------- adjustments

type Adjustment = {
  publicId: string;
  type: string;
  amountPaise: string;
  status: string;
  reason: string;
  referencePublicId: string;
  requiresApproval: boolean;
  ledgerEventPublicId: string | null;
};

export function AdjustmentsPanel(): ReactElement {
  const toast = useToast();
  const [rows, setRows] = useState<Adjustment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get<Adjustment[]>('/admin/adjustments');
      setRows(res);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load adjustments');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const request = async () => {
    setBusy(true);
    setError(null);
    try {
      const paise = Math.round(Number(amount) * 100);
      if (!Number.isFinite(paise) || paise <= 0) throw new Error('Enter an amount in rupees');
      const res = await api.post<{ data: { adjustment: Adjustment; duplicate: boolean } }>('/admin/adjustments', {
        type: 'EMPLOYER_RECEIVABLE_COLLECTED',
        amountPaise: String(paise),
        referencePublicId: reference,
        reason,
        idempotencyKey: `ui-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      toast.push(
        'info',
        res.data.adjustment.status === 'POSTED'
          ? 'Adjustment posted.'
          : 'Adjustment submitted — a second admin must approve it.',
      );
      setAmount('');
      setReference('');
      setReason('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the adjustment');
    } finally {
      setBusy(false);
    }
  };

  const act = async (publicId: string, action: 'approve' | 'reject' | 'reverse') => {
    const body =
      action === 'reverse'
        ? { reason: 'Reversed from the admin console after review' }
        : { note: action === 'approve' ? 'Approved after checking the bank statement' : 'Rejected after review' };
    try {
      await api.post(`/admin/adjustments/${publicId}/${action}`, body);
      toast.push('success', `Adjustment ${action}d`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : `Could not ${action}`);
    }
  };

  return (
    <>
      <Section title="Request an adjustment">
        <p className="muted">
          Permitted type: <strong>EMPLOYER_RECEIVABLE_COLLECTED</strong> — cash received for commission owed after an
          off-platform settlement. It posts DR PLATFORM_CLEARING / CR EMPLOYER_RECEIVABLE. Other treatments need an
          accountant-approved decision and are refused by the backend. Material amounts need a second admin.
        </p>
        <div className="row">
          <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (₹)" aria-label="Amount in rupees" />
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Supporting reference (UTR)"
            aria-label="Supporting reference"
          />
        </div>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          placeholder="Why this adjustment is correct (min 10 characters)"
          aria-label="Reason"
        />
        <Button disabled={busy || reason.trim().length < 10 || reference.trim().length < 3} onClick={() => void request()}>
          Submit adjustment
        </Button>
        <ErrorBanner error={error} />
      </Section>

      <Section title="Adjustments" actions={<Button onClick={() => void load()}>Refresh</Button>}>
        {rows.length === 0 ? (
          <EmptyState title="No adjustments" hint="Nothing has been requested yet." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Reference</th>
                  <th>Status</th>
                  <th>Ledger</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.publicId}>
                    <td>{row.type}</td>
                    <td>{rupees(row.amountPaise)}</td>
                    <td>{row.referencePublicId}</td>
                    <td>
                      <StatusPill tone={statusTone(row.status)}>{row.status}</StatusPill>
                    </td>
                    <td>{row.ledgerEventPublicId ?? '—'}</td>
                    <td>
                      {row.status === 'PENDING_APPROVAL' ? (
                        <>
                          <Button onClick={() => void act(row.publicId, 'approve')}>Approve</Button>
                          <Button variant="secondary" onClick={() => void act(row.publicId, 'reject')}>
                            Reject
                          </Button>
                        </>
                      ) : row.status === 'POSTED' ? (
                        <Button variant="secondary" onClick={() => void act(row.publicId, 'reverse')}>
                          Reverse
                        </Button>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}

// -------------------------------------------------------------- monthly close

type Period = { publicId: string; periodKey: string; status: string; integrityStatus: string | null; closedAt: string | null };

export function ClosePanel(): ReactElement {
  const toast = useToast();
  const [rows, setRows] = useState<Period[]>([]);
  const [periodKey, setPeriodKey] = useState(() => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 7));
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<Period[]>('/admin/periods');
      setRows(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load periods');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const show = async () => {
    try {
      const res = await api.get<Record<string, unknown>>(`/admin/periods/${periodKey}`);
      setPreview(res);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the period');
    }
  };

  const close = async () => {
    try {
      const res = await api.post<{ data: { status: string; idempotent: boolean } }>(`/admin/periods/${periodKey}/close`);
      toast.push('success', res.data.idempotent ? 'Already closed with these totals.' : 'Period closed.');
      await load();
      await show();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Close refused');
    }
  };

  const download = async () => {
    try {
      const blob = await api.blob(`/admin/periods/${periodKey}/export.csv`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `swon-${periodKey}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    }
  };

  const trial = preview?.trialBalance as { balanced?: boolean; debitPaise?: string; creditPaise?: string } | undefined;

  return (
    <>
      <Section title="Monthly close">
        <div className="row">
          <input value={periodKey} onChange={(e) => setPeriodKey(e.target.value)} aria-label="Period (YYYY-MM)" />
          <Button onClick={() => void show()}>Preview</Button>
          <Button onClick={() => void download()}>Export CSV</Button>
          <Button onClick={() => void close()}>Close period</Button>
        </div>
        <p className="muted">
          Closing snapshots the month. A closed period returns its stored figures, and a later posting makes a re-close
          fail rather than silently changing a reported month. Periods are IST calendar months.
        </p>
        <ErrorBanner error={error} />
        {trial ? (
          <div className="grid">
            <div>
              <div className="muted">Trial balance</div>
              <strong>{trial.balanced ? 'Balanced' : 'NOT BALANCED'}</strong>
              <div className="muted">
                D {rupees(trial.debitPaise ?? '0')} · C {rupees(trial.creditPaise ?? '0')}
              </div>
            </div>
            <div>
              <div className="muted">Integrity</div>
              <strong>{String((preview?.integrity as { status?: string })?.status ?? '—')}</strong>
            </div>
            <div>
              <div className="muted">Status</div>
              <strong>{String(preview?.status ?? '—')}</strong>
            </div>
            <div>
              <div className="muted">Source</div>
              <strong>{String(preview?.source ?? '—')}</strong>
            </div>
          </div>
        ) : null}
      </Section>

      <Section title="Periods" actions={<Button onClick={() => void load()}>Refresh</Button>}>
        {rows.length === 0 ? (
          <EmptyState title="No periods" hint="Preview a month to create the draft." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Status</th>
                  <th>Integrity</th>
                  <th>Closed</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.publicId}>
                    <td>{row.periodKey}</td>
                    <td>
                      <StatusPill tone={statusTone(row.status)}>{row.status}</StatusPill>
                    </td>
                    <td>{row.integrityStatus ?? '—'}</td>
                    <td>{row.closedAt ? new Date(row.closedAt).toLocaleString('en-IN') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
