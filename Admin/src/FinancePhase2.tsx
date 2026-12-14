import { useCallback, useEffect, useState, type ReactElement, type ReactNode } from 'react';

import { api } from './api';
import { useToast } from './components/Toast';
import { AdjustmentsPanel, ClosePanel, OverviewPanel } from './FinanceOps';
import { Button, Card, EmptyState, ErrorBanner, LoadingState, StatusPill, statusTone } from './ui';

/**
 * Phase 2 — financial audit surface.
 *
 * Three read-mostly views over the new APIs:
 *   Ledger        — every posting, balanced or not, with its entries.
 *   Reconciliation— import a provider statement, see matched/unmatched/mismatched.
 *   Exceptions    — payout work that is queued, retrying or abandoned.
 *
 * Nothing here can move money: the ledger is append-only, reconciliation records
 * findings, and an ambiguous payout never offers a blind retry.
 */

type Tab = 'overview' | 'ledger' | 'reconciliation' | 'close' | 'adjustments' | 'exceptions';

type LedgerEntry = {
  publicId: string;
  accountCode: string;
  direction: string;
  amountPaise: string;
  currency: string;
};

type LedgerEvent = {
  publicId: string;
  eventType: string;
  referenceType: string;
  referencePublicId: string;
  debitPaise: string;
  creditPaise: string;
  balanced: boolean;
  source: string;
  occurredAt: string;
  entries: LedgerEntry[];
};

type Summary = {
  internal: { collections: number; grossPaise: string; commissionPaise: string; payouts: number; refunds: number };
  provider: { batches: number; grossPaise: string; feePaise: string; taxPaise: string; netPaise: string };
  items: { total: number; matched: number; exceptions: number; unmatchedProvider: number; unresolved: number };
  unmatchedInternal: number;
  lastImport: { publicId: string; provider: string; settlementDate: string; importedAt: string } | null;
};

type SettlementItem = {
  publicId: string;
  status: string;
  providerTransactionId: string;
  grossPaise: string;
  netPaise: string;
  matchedPublicId: string | null;
  discrepancyNote: string | null;
  resolvedStatus: string | null;
  batch: { provider: string; settlementDate: string };
};

type PayoutJob = {
  publicId: string;
  status: string;
  attempts: number;
  nextAttemptAt: string;
  lastError: string | null;
  payoutPublicId: string;
  payoutStatus: string;
  amountPaise: number;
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

const rupees = (paise: string | number): string => {
  const value = typeof paise === 'number' ? paise : Number(paise);
  if (!Number.isFinite(value)) return '—';
  return `₹${(value / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const when = (iso: string | null): string => (iso ? new Date(iso).toLocaleString('en-IN') : '—');

export function FinancePhase2Page(): ReactElement {
  const [tab, setTab] = useState<Tab>('overview');
  return (
    <>
      <div className="tabs" role="tablist">
        {(
          [
            ['overview', 'Overview'],
            ['ledger', 'Ledger'],
            ['reconciliation', 'Settlement reconciliation'],
            ['close', 'Monthly close'],
            ['adjustments', 'Adjustments'],
            ['exceptions', 'Payout exceptions'],
          ] as Array<[Tab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'nav active' : 'nav'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'overview' ? (
        <OverviewPanel />
      ) : tab === 'ledger' ? (
        <LedgerPanel />
      ) : tab === 'reconciliation' ? (
        <ReconciliationPanel />
      ) : tab === 'close' ? (
        <ClosePanel />
      ) : tab === 'adjustments' ? (
        <AdjustmentsPanel />
      ) : (
        <ExceptionsPanel />
      )}
    </>
  );
}

// ------------------------------------------------------------------- ledger

function LedgerPanel(): ReactElement {
  const [reference, setReference] = useState('');
  const [rows, setRows] = useState<LedgerEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = reference.trim() ? `?reference=${encodeURIComponent(reference.trim())}&limit=50` : '?limit=50';
      const res = await api.get<LedgerEvent[]>(`/admin/ledger${query}`);
      setRows(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the ledger');
    } finally {
      setLoading(false);
    }
  }, [reference]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Section
      title="Ledger explorer"
      actions={
        <div className="row">
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Payment, payout or refund id"
            aria-label="Reference"
          />
          <Button onClick={() => void load()}>Search</Button>
        </div>
      }
    >
      <p className="muted">
        Append-only double-entry record. A group is only a posted event when its debits equal its credits —
        corrections are made with reversing events, never by editing a row.
      </p>
      <ErrorBanner error={error} />
      {loading ? (
        <LoadingState label="Loading ledger…" />
      ) : rows.length === 0 ? (
        <EmptyState title="No postings" hint="Nothing matches this reference yet." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Event</th>
                <th>Reference</th>
                <th>Debits</th>
                <th>Credits</th>
                <th>State</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((event) => (
                <tr key={event.publicId}>
                  <td>{when(event.occurredAt)}</td>
                  <td>
                    <strong>{event.eventType}</strong>
                    <div className="muted">{event.source}</div>
                  </td>
                  <td>
                    {event.referenceType}
                    <div className="muted">{event.referencePublicId}</div>
                  </td>
                  <td>{rupees(event.debitPaise)}</td>
                  <td>{rupees(event.creditPaise)}</td>
                  <td>
                    <StatusPill tone={event.balanced ? 'success' : 'danger'}>
                      {event.balanced ? 'Balanced' : 'Unbalanced'}
                    </StatusPill>
                    <details>
                      <summary>{event.entries.length} entries</summary>
                      <ul>
                        {event.entries.map((entry) => (
                          <li key={entry.publicId}>
                            {entry.direction} {entry.accountCode} {rupees(entry.amountPaise)}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}

// ----------------------------------------------------------- reconciliation

function ReconciliationPanel(): ReactElement {
  const toast = useToast();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [items, setItems] = useState<SettlementItem[]>([]);
  const [status, setStatus] = useState('');
  const [provider, setProvider] = useState('mock');
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolveFor, setResolveFor] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setError(null);
    try {
      const [s, i] = await Promise.all([
        api.get<Summary>('/admin/reconciliation/summary'),
        api.get<SettlementItem[]>(
          `/admin/reconciliation/items?limit=50${status ? `&status=${encodeURIComponent(status)}` : ''}`,
        ),
      ]);
      setSummary(s);
      setItems(i);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load reconciliation');
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const importFile = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.post<{ data: { duplicate: boolean; batch: { publicId: string; itemCount: number } } }>(
        '/admin/reconciliation/imports',
        { provider, csv, fileName: 'paste.csv' },
      );
      toast.push(
        'info',
        res.data.duplicate
          ? 'That statement was already imported — nothing changed.'
          : `Imported ${res.data.batch.itemCount} rows.`,
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  const resolve = async (itemPublicId: string, resolution: 'ACCEPTED' | 'ESCALATED') => {
    try {
      await api.post(`/admin/reconciliation/items/${itemPublicId}/resolve`, { resolution, note });
      toast.push('success', 'Resolution recorded');
      setResolveFor(null);
      setNote('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resolve');
    }
  };

  return (
    <>
      <Section title="Import a provider statement">
        <p className="muted">
          CSV columns: settlement_id, settlement_date, utr, provider_transaction_id, gross_paise, fee_paise,
          tax_paise, net_paise, currency. Amounts are integer paise. Importing never changes SWON's amounts —
          mismatches become findings.
        </p>
        <div className="row">
          <input value={provider} onChange={(e) => setProvider(e.target.value)} aria-label="Provider" />
          <Button disabled={busy || csv.trim().length < 20} onClick={() => void importFile()}>
            Import
          </Button>
        </div>
        <textarea
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          rows={6}
          placeholder="settlement_id,settlement_date,utr,provider_transaction_id,gross_paise,fee_paise,tax_paise,net_paise,currency"
          aria-label="Statement CSV"
        />
        <ErrorBanner error={error} />
      </Section>

      {summary ? (
        <Section title="Period summary">
          <div className="grid">
            <div>
              <div className="muted">Internal collections</div>
              <strong>{rupees(summary.internal.grossPaise)}</strong>
              <div className="muted">{summary.internal.collections} orders</div>
            </div>
            <div>
              <div className="muted">Provider settlements</div>
              <strong>{rupees(summary.provider.netPaise)}</strong>
              <div className="muted">
                gross {rupees(summary.provider.grossPaise)} · fees {rupees(summary.provider.feePaise)} · tax{' '}
                {rupees(summary.provider.taxPaise)}
              </div>
            </div>
            <div>
              <div className="muted">Matched</div>
              <strong>{summary.items.matched}</strong>
              <div className="muted">{summary.items.total} imported rows</div>
            </div>
            <div>
              <div className="muted">Needs attention</div>
              <strong>{summary.items.exceptions + summary.items.unmatchedProvider}</strong>
              <div className="muted">
                {summary.items.unresolved} unresolved · {summary.unmatchedInternal} internal not in a statement
              </div>
            </div>
          </div>
        </Section>
      ) : null}

      <Section
        title="Imported rows"
        actions={
          <div className="row">
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
              <option value="">All statuses</option>
              {['MATCHED', 'UNMATCHED_INTERNAL', 'AMOUNT_MISMATCH', 'FEE_MISMATCH', 'DUPLICATE_REFERENCE', 'NEEDS_REVIEW'].map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ),
              )}
            </select>
            <Button onClick={() => void load()}>Refresh</Button>
          </div>
        }
      >
        {items.length === 0 ? (
          <EmptyState title="Nothing imported" hint="Paste a statement above to reconcile." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Gross</th>
                  <th>Net</th>
                  <th>Status</th>
                  <th>Finding</th>
                  <th>Resolution</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.publicId}>
                    <td>
                      {item.providerTransactionId}
                      <div className="muted">{item.matchedPublicId ?? 'no SWON record'}</div>
                    </td>
                    <td>{rupees(item.grossPaise)}</td>
                    <td>{rupees(item.netPaise)}</td>
                    <td>
                      <StatusPill tone={statusTone(item.status)}>{item.status}</StatusPill>
                    </td>
                    <td>{item.discrepancyNote ?? '—'}</td>
                    <td>
                      {item.resolvedStatus ? (
                        <StatusPill tone="neutral">{item.resolvedStatus}</StatusPill>
                      ) : item.status === 'MATCHED' ? (
                        <span className="muted">—</span>
                      ) : resolveFor === item.publicId ? (
                        <div>
                          <input
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Why is this acceptable?"
                            aria-label="Resolution note"
                          />
                          <Button onClick={() => void resolve(item.publicId, 'ACCEPTED')}>Accept</Button>
                          <Button onClick={() => void resolve(item.publicId, 'ESCALATED')}>Escalate</Button>
                        </div>
                      ) : (
                        <Button onClick={() => setResolveFor(item.publicId)}>Record decision</Button>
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

// -------------------------------------------------------------- exceptions

function ExceptionsPanel(): ReactElement {
  const [jobs, setJobs] = useState<PayoutJob[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<PayoutJob[]>('/admin/payments/payout-jobs?limit=50');
      setJobs(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load payout jobs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Section
      title="Payout work that needs a human"
      actions={<Button onClick={() => void load()}>Refresh</Button>}
    >
      <p className="muted">
        Queued, retrying and abandoned payout work. A job that ended ambiguous is left for reconciliation — there is
        no blind retry button, because the provider may already have moved the money.
      </p>
      <ErrorBanner error={error} />
      {loading ? (
        <LoadingState label="Loading payout jobs…" />
      ) : jobs.length === 0 ? (
        <EmptyState title="Nothing outstanding" hint="No queued, retrying or abandoned payouts." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Payout</th>
                <th>Amount</th>
                <th>Queue state</th>
                <th>Payout state</th>
                <th>Attempts</th>
                <th>Last error</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.publicId}>
                  <td>{job.payoutPublicId}</td>
                  <td>{rupees(job.amountPaise)}</td>
                  <td>
                    <StatusPill tone={statusTone(job.status)}>{job.status}</StatusPill>
                  </td>
                  <td>{job.payoutStatus}</td>
                  <td>{job.attempts}</td>
                  <td>{job.lastError ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
