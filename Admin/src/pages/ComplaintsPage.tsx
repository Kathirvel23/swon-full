import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { ApiError, api } from '../api';
import { useToast } from '../components/Toast';
import { navigateTo } from '../lib/router';
import { Button, Card, EmptyState, ErrorBanner, ErrorState, FilterBar, LoadingState, Toolbar } from '../ui';

const errText = (e: unknown, fallback: string): string =>
  e instanceof ApiError ? `${e.code}: ${e.message}` : fallback;

type ComplaintEvent = {
  publicId: string;
  kind: string;
  body?: string | null;
  createdAt: string;
  actor: { displayName: string; role: string };
};

type Complaint = {
  publicId: string;
  type: string;
  severity: string;
  status: string;
  narrative: string;
  resolutionNote?: string | null;
  link?: { type: string; publicId: string } | null;
  events: ComplaintEvent[];
  createdAt: string;
};

const COMPLAINT_STATUSES = ['OPEN', 'UNDER_REVIEW', 'WAITING_ON_PARTY', 'RESOLVED', 'DISMISSED', 'CLOSED_TIMEOUT'];

const ADMIN_NEXT_STATUSES: Record<string, string[]> = {
  OPEN: ['UNDER_REVIEW'],
  UNDER_REVIEW: ['WAITING_ON_PARTY', 'RESOLVED', 'DISMISSED'],
  WAITING_ON_PARTY: ['UNDER_REVIEW', 'RESOLVED', 'DISMISSED'],
  RESOLVED: ['OPEN'],
  DISMISSED: ['OPEN'],
};

export function ComplaintsPage({ openId }: { openId?: string | null }): ReactElement {
  const toast = useToast();
  const [status, setStatus] = useState<string>('OPEN');
  const [rows, setRows] = useState<Complaint[] | null>(null);
  const [selected, setSelected] = useState<string | null>(openId ?? null);
  const [note, setNote] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await api.get<Complaint[]>(`/admin/complaints?status=${status}`);
      if (openId && !list.some((c) => c.publicId === openId)) {
        try {
          const single = await api.get<Complaint>(`/admin/complaints/${encodeURIComponent(openId)}`);
          if (single && single.status !== status) {
            setStatus(single.status);
            return;
          }
        } catch {
          // ignore if not found
        }
      }
      setRows(list);
      setError(null);
    } catch (e) {
      setError(errText(e, 'Failed to load the queue'));
    }
  }, [status, openId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (openId) setSelected(openId);
  }, [openId]);

  useEffect(() => {
    setNextStatus('');
  }, [selected]);

  const decide = async (publicId: string) => {
    if (!nextStatus) return;
    setBusy(true);
    try {
      await api.post(`/admin/complaints/${publicId}/decision`, { status: nextStatus, note: note.trim() });
      setNote('');
      setSelected(null);
      await load();
      toast.success(`Case moved to ${nextStatus}`, `Complaint ${publicId}`);
    } catch (e) {
      setError(errText(e, 'Decision failed'));
    } finally {
      setBusy(false);
    }
  };

  const detail = rows?.find((r) => r.publicId === selected) ?? null;
  const targets = detail ? ADMIN_NEXT_STATUSES[detail.status] ?? [] : [];

  const openLinkedEntity = (link: { type: string; publicId: string }) => {
    if (link.type === 'ACCOUNT') {
      navigateTo({ page: 'users', openId: link.publicId, status: null, query: null });
    } else if (link.type === 'JOB') {
      navigateTo({ page: 'jobs', openId: link.publicId, status: null, query: link.publicId });
    }
  };

  return (
    <section>
      <ErrorBanner error={error} />
      <FilterBar>
        {COMPLAINT_STATUSES.map((s) => (
          <Button
            key={s}
            size="sm"
            variant={s === status ? 'primary' : 'secondary'}
            aria-pressed={s === status}
            onClick={() => {
              setSelected(null);
              setStatus(s);
            }}
          >
            {s.replace(/_/g, ' ')}
          </Button>
        ))}
      </FilterBar>
      <Toolbar onRefresh={() => void load()} hint={`${rows?.length ?? 0} cases · ${status.toLowerCase()}`} />

      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 280 }}>
          {rows === null && error ? (
            <ErrorState message={error} onRetry={() => void load()} />
          ) : rows === null ? (
            <LoadingState label="Loading the queue…" />
          ) : null}
          {rows?.length === 0 ? <EmptyState title={`No cases with status ${status.toLowerCase()}.`} /> : null}
          {rows?.map((c) => (
            <Button
              key={c.publicId}
              variant={c.publicId === selected ? 'primary' : 'secondary'}
              className="full"
              style={{ display: 'block', textAlign: 'left', marginBottom: 6 }}
              onClick={() => setSelected(c.publicId)}
            >
              <strong>{c.type}</strong> · {c.severity}
              <br />
              <span className="muted" style={{ color: c.publicId === selected ? 'rgba(255,255,255,0.85)' : undefined }}>
                {c.narrative.slice(0, 80)}…
              </span>
            </Button>
          ))}
        </div>

        <div style={{ flex: 2, minWidth: 300 }}>
          {!detail ? (
            <p className="muted">Pick a case to read its timeline and act on it (every move is audited).</p>
          ) : (
            <Card>
              <h2>
                {detail.type} — {detail.status}
              </h2>
              <p>{detail.narrative}</p>
              {detail.link ? (
                <p className="muted">
                  Linked {detail.link.type}:{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => openLinkedEntity(detail.link!)}
                  >
                    {detail.link.publicId} →
                  </button>
                </p>
              ) : null}
              <h3>Timeline</h3>
              {detail.events.map((e) => (
                <p key={e.publicId} className="muted" style={{ margin: '4px 0' }}>
                  {new Date(e.createdAt).toLocaleString('en-IN')} · {e.actor.displayName} ({e.actor.role}) ·{' '}
                  {e.body ?? e.kind}
                </p>
              ))}

              <h3>Next status</h3>
              {targets.length === 0 ? (
                <p className="muted">No further admin moves from {detail.status}.</p>
              ) : (
                <>
                  <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} aria-label="Next status">
                    <option value="">Choose the next status…</option>
                    {targets.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Decision note (min 5 chars) — shown in the timeline"
                    rows={3}
                    className="full"
                    style={{ marginTop: 8 }}
                  />
                  <div className="row-inline" style={{ marginTop: 8 }}>
                    <Button
                      variant="primary"
                      disabled={busy || !nextStatus || note.trim().length < 5}
                      onClick={() => void decide(detail.publicId)}
                    >
                      Apply decision
                    </Button>
                  </div>
                </>
              )}
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
