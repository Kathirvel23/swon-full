import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { ApiError, api } from './api';
import { BarChart } from './components/Charts';
import { Dialog } from './components/Dialog';
import { useToast } from './components/Toast';
import { useDebouncedEffect } from './lib/debounce';
import { Colors } from './theme';
import { Button, Card, EmptyState, ErrorBanner, LoadingState, StatusPill } from './ui';

/**
 * New ops surfaces (growth / trust desk / announcements) plus the command
 * palette. Display layer only: every number comes from an /admin endpoint that
 * aggregates rows other modules already wrote — nothing is computed here.
 */

const errText = (e: unknown, fallback: string): string =>
  e instanceof ApiError ? `${e.code}: ${e.message}` : fallback;

const rupees = (paise: number): string =>
  `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

// ----------------------------------------------------------------- growth ---

type Overview = {
  rangeDays: number;
  collectedPaise: number;
  commissionPaise: number;
  collectedCount: number;
  refundedPaise: number;
  refundedCount: number;
  payoutsPaidPaise: number;
  payoutsPaidCount: number;
  wagesApprovedPaise: number;
  wagesApprovedCount: number;
  wagesHeldPaise: number;
  wagesHeldCount: number;
  signupsByDay: { date: string; workers: number; employers: number; other: number }[];
  jobsPosted: number;
  jobsPublished: number;
  jobsOpen: number;
  byCity: { city: string; jobs: number }[];
  byCategory: { name: string; code: string; jobs: number }[];
};

function Metric({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'money' | 'warn' }): ReactElement {
  return (
    <div className={`metric ${tone ?? ''}`}>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      {sub ? <div className="metric-sub">{sub}</div> : null}
    </div>
  );
}

export function GrowthPage(): ReactElement {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api.get<Overview>(`/admin/analytics/overview?days=${days}`));
      setError(null);
    } catch (e) {
      setError(errText(e, 'Could not load the growth figures'));
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!data) {
    return error ? <ErrorBanner error={error} /> : <LoadingState label="Crunching the numbers…" />;
  }

  const signupBars = data.signupsByDay.map((d) => ({
    label: d.date.slice(8, 10) + '/' + d.date.slice(5, 7),
    value: d.workers + d.employers + d.other,
    color: Colors.primary,
  }));

  return (
    <section>
      <ErrorBanner error={error} />
      <div className="toolbar" style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
        <span className="muted">Range</span>
        {[7, 30, 90].map((d) => (
          <Button key={d} variant={days === d ? 'primary' : 'secondary'} size="sm" onClick={() => setDays(d)}>
            {d} days
          </Button>
        ))}
        <span className="muted" style={{ marginLeft: 8 }}>
          read-only · straight from payments, payouts, earnings and jobs
        </span>
      </div>

      <div className="metric-grid">
        <Metric label="Collected" value={rupees(data.collectedPaise)} sub={`${data.collectedCount} paid orders`} tone="money" />
        <Metric label="Platform commission" value={rupees(data.commissionPaise)} sub="snapshot at collection" />
        <Metric label="Payouts paid" value={rupees(data.payoutsPaidPaise)} sub={`${data.payoutsPaidCount} transfers`} tone="money" />
        <Metric label="Wages approved, unpaid" value={rupees(data.wagesApprovedPaise)} sub={`${data.wagesApprovedCount} earnings`} tone="warn" />
        <Metric label="On hold" value={rupees(data.wagesHeldPaise)} sub={`${data.wagesHeldCount} earnings`} tone="warn" />
        <Metric label="Refunded" value={rupees(data.refundedPaise)} sub={`${data.refundedCount} refunds`} />
      </div>

      <Card className="chart-card" style={{ marginTop: 14 }}>
        <h2>Signups per day</h2>
        {signupBars.length === 0 ? (
          <p className="muted">No signups in this range.</p>
        ) : (
          <BarChart data={signupBars} height={150} />
        )}
        <p className="muted" style={{ marginTop: 6 }}>
          {data.rangeDays}-day window · totals: {data.signupsByDay.reduce((n, d) => n + d.workers, 0)} workers,{' '}
          {data.signupsByDay.reduce((n, d) => n + d.employers, 0)} employers
        </p>
      </Card>

      <div className="chart-grid" style={{ marginTop: 14 }}>
        <Card>
          <h2>Job supply</h2>
          <div className="metric-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <Metric label="Posted" value={String(data.jobsPosted)} />
            <Metric label="Published" value={String(data.jobsPublished)} />
            <Metric label="Live now" value={String(data.jobsOpen)} />
          </div>
        </Card>
        <Card>
          <h2>Jobs by city</h2>
          {data.byCity.length === 0 ? (
            <p className="muted">No jobs in this range.</p>
          ) : (
            data.byCity.map((c) => (
              <div className="signal-row" key={c.city}>
                <div className="signal-main">
                  <div className="signal-label">{c.city}</div>
                </div>
                <strong>{c.jobs}</strong>
              </div>
            ))
          )}
        </Card>
        <Card>
          <h2>Jobs by category</h2>
          {data.byCategory.length === 0 ? (
            <p className="muted">No jobs in this range.</p>
          ) : (
            data.byCategory.map((c) => (
              <div className="signal-row" key={c.code + c.name}>
                <div className="signal-main">
                  <div className="signal-label">{c.name}</div>
                  <div className="signal-detail">{c.code}</div>
                </div>
                <strong>{c.jobs}</strong>
              </div>
            ))
          )}
        </Card>
      </div>
    </section>
  );
}

// ------------------------------------------------------------- trust desk ---

type Signal = {
  kind: 'LOW_RATING' | 'NO_SHOW' | 'DEAD_REFERRAL';
  id: string;
  label: string;
  detail: string;
  phone: string;
  role: string | null;
  at: string;
};

type Signals = { lowRatings: Signal[]; noShows: Signal[]; referrals: Signal[] };

export function TrustPage(): ReactElement {
  const toast = useToast();
  const [data, setData] = useState<Signals | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, setPending] = useState<{ signal: Signal; type: 'SUSPEND' | 'BAN' } | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api.get<Signals>('/admin/trust/signals'));
      setError(null);
    } catch (e) {
      setError(errText(e, 'Could not load the trust signals'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (signal: Signal, type: 'WARN' | 'SUSPEND' | 'BAN') => {
    setBusy(signal.kind + signal.id);
    try {
      await api.post(`/admin/accounts/${signal.id}/sanctions`, {
        type,
        reason: `Trust desk: ${signal.label} (${signal.kind})`,
      });
      toast.success(`${type} applied`, `${signal.phone} · ${signal.label}`);
      await load();
    } catch (e) {
      setError(errText(e, `${type} failed`));
    } finally {
      setBusy(null);
      setPending(null);
    }
  };

  const dismiss = async (signal: Signal) => {
    setBusy(signal.kind + signal.id);
    try {
      await api.post('/admin/trust/dismiss', { kind: signal.kind, publicId: signal.id, note: 'reviewed in console' });
      toast.success('Signal dismissed', 'Hidden for 30 days — the dismissal is audited');
      await load();
    } catch (e) {
      setError(errText(e, 'Dismiss failed'));
    } finally {
      setBusy(null);
    }
  };

  const renderRows = (list: Signal[]) =>
    list.length === 0 ? (
      <p className="muted">Nothing here — clean.</p>
    ) : (
      list.map((s) => (
        <div className="signal-row" key={`${s.kind}-${s.id}-${s.at}`}>
          <div className="signal-main">
            <div className="signal-label">{s.label}</div>
            <div className="signal-detail">
              {s.phone} · {s.role ?? 'no role'} · {new Date(s.at).toLocaleDateString('en-IN')}
              {s.detail ? ` · ${s.detail}` : ''}
            </div>
          </div>
          <div className="signal-actions">
            <Button size="sm" variant="ghost" disabled={busy !== null} onClick={() => void dismiss(s)}>
              Dismiss
            </Button>
            <Button size="sm" disabled={busy !== null} onClick={() => void act(s, 'WARN')}>
              Warn
            </Button>
            <Button size="sm" variant="danger" disabled={busy !== null} onClick={() => setPending({ signal: s, type: 'SUSPEND' })}>
              Suspend
            </Button>
          </div>
        </div>
      ))
    );

  return (
    <section>
      <ErrorBanner error={error} />
      <p className="muted">
        Behaviour-based only — no device or IP fingerprint is stored, so these are patterns to review, not verdicts. Every
        action here is audited against the account.
      </p>
      {!data ? (
        <LoadingState label="Looking for risk patterns…" />
      ) : (
        <div className="chart-grid" style={{ marginTop: 12 }}>
          <Card>
            <h2>Low ratings ({data.lowRatings.length})</h2>
            {renderRows(data.lowRatings)}
          </Card>
          <Card>
            <h2>Repeat no-shows ({data.noShows.length})</h2>
            {renderRows(data.noShows)}
          </Card>
          <Card>
            <h2>Dead referrals ({data.referrals.length})</h2>
            {renderRows(data.referrals)}
          </Card>
        </div>
      )}

      <Dialog
        open={pending !== null}
        title={`${pending?.type ?? 'Suspend'} this account?`}
        onClose={() => setPending(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={busy !== null} onClick={() => pending && void act(pending.signal, pending.type)}>
              {pending?.type === 'BAN' ? 'Ban account' : 'Suspend account'}
            </Button>
          </>
        }
      >
        <p>
          <strong>{pending?.signal.phone}</strong> — {pending?.signal.label}
        </p>
        <p className="muted">Suspending revokes every live session immediately. The sanction and its reason are audited.</p>
      </Dialog>
    </section>
  );
}

// ---------------------------------------------------------- announcements ---

type Preview = {
  audience: string;
  city: string | null;
  role: string | null;
  recipients: number;
  workers: number;
  employers: number;
  sample: string[];
  cap: number;
};

export function AnnouncementsPage(): ReactElement {
  const toast = useToast();
  const [audience, setAudience] = useState<'ALL' | 'CITY' | 'ROLE'>('ALL');
  const [city, setCity] = useState('Coimbatore');
  const [role, setRole] = useState<'worker' | 'employer'>('worker');
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    setPreview(null);
  }, [audience, city, role, message]);

  const runPreview = async () => {
    setBusy(true);
    try {
      setPreview(
        await api.post<Preview>('/admin/notifications/broadcast/preview', {
          audience,
          ...(audience === 'CITY' ? { city } : {}),
          ...(audience === 'ROLE' ? { role } : {}),
        }),
      );
      setError(null);
    } catch (e) {
      setError(errText(e, 'Preview failed'));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!preview) return;
    setBusy(true);
    try {
      const res = await api.post<{ sent: number }>('/admin/notifications/broadcast', {
        audience,
        ...(audience === 'CITY' ? { city } : {}),
        ...(audience === 'ROLE' ? { role } : {}),
        message,
        expectedRecipients: preview.recipients,
      });
      toast.success('Announcement sent', `${res.sent} in-app inbox messages`);
      setLog((l) => [`${new Date().toLocaleString('en-IN')} · ${res.sent} recipients · ${message.slice(0, 60)}`, ...l].slice(0, 8));
      setMessage('');
      setPreview(null);
      setConfirm(false);
    } catch (e) {
      setError(errText(e, 'Send failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <ErrorBanner error={error} />
      <Card>
        <h2>Compose</h2>
        <div className="row-inline" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select value={audience} onChange={(e) => setAudience(e.target.value as 'ALL' | 'CITY' | 'ROLE')}>
            <option value="ALL">Everyone active</option>
            <option value="CITY">One city</option>
            <option value="ROLE">One role</option>
          </select>
          {audience === 'CITY' ? (
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (e.g. Coimbatore)" />
          ) : null}
          {audience === 'ROLE' ? (
            <select value={role} onChange={(e) => setRole(e.target.value as 'worker' | 'employer')}>
              <option value="worker">Workers</option>
              <option value="employer">Employers</option>
            </select>
          ) : null}
          <Button variant="secondary" disabled={busy} onClick={() => void runPreview()}>
            Preview audience
          </Button>
        </div>

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, 180))}
          placeholder="Short message — e.g. “New warehouse shifts posted in Tiruppur today. Open the app to apply.”"
          rows={4}
          style={{ width: '100%', marginTop: 10 }}
        />
        <p className="muted">{message.length}/180 · delivered to the in-app inbox (push needs a device build, SMS needs DLT approval)</p>

        {preview ? (
          <div className="metric-grid" style={{ marginTop: 8 }}>
            <Metric label="Recipients" value={String(preview.recipients)} sub={`cap ${preview.cap} per send`} tone={preview.recipients > preview.cap ? 'warn' : undefined} />
            <Metric label="Workers" value={String(preview.workers)} />
            <Metric label="Employers" value={String(preview.employers)} />
            <Metric label="Sample" value={preview.sample.join(', ') || '—'} sub="masked numbers" />
          </div>
        ) : null}

        <div style={{ marginTop: 10 }}>
          <Button
            variant="primary"
            disabled={busy || !preview || preview.recipients === 0 || message.trim().length < 5 || preview.recipients > preview.cap}
            onClick={() => setConfirm(true)}
          >
            Send announcement
          </Button>
        </div>
      </Card>

      {log.length > 0 ? (
        <Card style={{ marginTop: 12 }}>
          <h2>Sent this session</h2>
          {log.map((l) => (
            <p className="muted" key={l}>
              {l}
            </p>
          ))}
        </Card>
      ) : null}

      <Dialog
        open={confirm}
        title="Send this announcement?"
        onClose={() => setConfirm(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button variant="primary" disabled={busy} onClick={() => void send()}>
              Send to {preview?.recipients ?? 0}
            </Button>
          </>
        }
      >
        <p>{message}</p>
        <p className="muted">
          {preview?.recipients} people will see this in their in-app inbox. The send is audited with the exact recipient count.
        </p>
      </Dialog>
    </section>
  );
}

// -------------------------------------------------------- command palette ---

export type PageId = string;

export function CommandPalette({
  open,
  onClose,
  pages,
  onNavigate,
  onOpenAccount,
}: {
  open: boolean;
  onClose: () => void;
  pages: { id: string; label: string }[];
  onNavigate: (id: string, prefill?: string) => void;
  onOpenAccount: (publicId: string, query: string) => void;
}): ReactElement | null {
  const [q, setQ] = useState('');
  const [accounts, setAccounts] = useState<{ publicId: string; phone: string; name: string | null; status: string }[]>([]);
  const [jobs, setJobs] = useState<{ publicId: string; title: string; city: string; status: string }[]>([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setActive(0);
    setAccounts([]);
    setJobs([]);
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(t);
  }, [open]);

  const search = useCallback(async (text: string) => {
    const term = text.trim();
    if (term.length < 2) {
      setAccounts([]);
      setJobs([]);
      return;
    }
    try {
      const [a, j] = await Promise.all([
        api.get<typeof accounts>(`/admin/accounts?query=${encodeURIComponent(term)}`),
        api.get<typeof jobs>(`/admin/jobs?query=${encodeURIComponent(term)}`),
      ]);
      setAccounts(a.slice(0, 6));
      setJobs(j.slice(0, 4));
    } catch {
      setAccounts([]);
      setJobs([]);
    }
  }, []);

  useDebouncedEffect(() => void search(q), [q, search]);

  const pageHits = useMemo(
    () => (q.trim() ? pages.filter((p) => p.label.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 4) : []),
    [pages, q],
  );

  const rows = useMemo(
    () => [
      ...accounts.map((a) => ({ kind: 'account', key: `a-${a.publicId}`, label: `${a.name ?? a.phone} · ${a.phone}`, meta: a.status, run: () => onOpenAccount(a.publicId, q.trim()) })),
      ...jobs.map((j) => ({ kind: 'job', key: `j-${j.publicId}`, label: `${j.title} · ${j.city}`, meta: j.status, run: () => onNavigate('jobs', q.trim()) })),
      ...pageHits.map((p) => ({ kind: 'page', key: `p-${p.id}`, label: p.label, meta: 'open', run: () => onNavigate(p.id) })),
    ],
    [accounts, jobs, pageHits, onNavigate, onOpenAccount, q],
  );

  useEffect(() => {
    if (active >= rows.length) setActive(0);
  }, [rows.length, active]);

  if (!open) return null;

  return (
    <div className="palette-backdrop" role="presentation" onClick={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search the console" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a phone, account id, job title or page…"
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((i) => Math.min(i + 1, Math.max(rows.length - 1, 0)));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            }
            if (e.key === 'Enter' && rows[active]) {
              e.preventDefault();
              rows[active].run();
              onClose();
            }
          }}
        />
        <div className="palette-list">
          {rows.length === 0 ? (
            <p className="palette-hint">{q.trim().length < 2 ? 'Type at least 2 characters.' : 'No matches — try a phone number or job title.'}</p>
          ) : (
            rows.map((r, i) => (
              <button
                key={r.key}
                type="button"
                className={i === active ? 'palette-item active' : 'palette-item'}
                onMouseEnter={() => setActive(i)}
                onClick={() => {
                  r.run();
                  onClose();
                }}
              >
                <span className="palette-kind">{r.kind}</span>
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.label}</span>
                <StatusPill tone={r.meta === 'ACTIVE' || r.meta === 'OPEN' ? 'success' : 'neutral'}>{r.meta}</StatusPill>
              </button>
            ))
          )}
        </div>
        <p className="palette-hint">
          ↑↓ move · Enter open · Esc close
        </p>
      </div>
    </div>
  );
}

export function AnnouncementEmpty(): ReactElement {
  return <EmptyState title="Nothing sent yet" hint="Compose a message and preview the audience first." />;
}
