import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';

import { ApiError, api } from '../api';
import { Dialog } from '../components/Dialog';
import { useToast } from '../components/Toast';
import { useDebouncedEffect } from '../lib/debounce';
import { navigateTo } from '../lib/router';
import { Button, Card, EmptyState, ErrorBanner, ErrorState, FilterBar, LoadingState, StatusPill, statusTone } from '../ui';

const errText = (e: unknown, fallback: string): string =>
  e instanceof ApiError ? `${e.code}: ${e.message}` : fallback;

type JobRow = {
  publicId: string;
  title: string;
  city: string;
  status: string;
  headcountRequired: number;
  hiredCount: number;
  applicationCount: number;
  payAmountPaise: string;
  payType: string;
  employerName: string;
  hiddenAt: string | null;
  hiddenReason?: string | null;
  startsOn: string;
};

export function JobsPage({ openId, initialQuery }: { openId?: string | null; initialQuery?: string | null }): ReactElement {
  const toast = useToast();
  const [hiddenFilter, setHiddenFilter] = useState('');
  const [text, setText] = useState(() => initialQuery ?? openId ?? '');
  const [rows, setRows] = useState<JobRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [hideTarget, setHideTarget] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (openId) setText(openId);
  }, [openId]);

  const load = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const params = new URLSearchParams();
      if (hiddenFilter) params.set('hidden', hiddenFilter);
      if (text.trim()) params.set('query', text.trim());
      setRows(await api.get<JobRow[]>(`/admin/jobs?${params.toString()}`, { signal: ctrl.signal }));
      setError(null);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setError(errText(e, 'Failed to load jobs'));
    }
  }, [hiddenFilter, text]);

  useDebouncedEffect(() => void load(), [load]);

  const hide = async (publicId: string) => {
    setBusy(true);
    try {
      await api.post(`/admin/jobs/${publicId}/hide`, { reason: (reasons[publicId] ?? '').trim() });
      await load();
      toast.success('Job hidden', `Disabled from discovery (${publicId})`);
    } catch (e) {
      setError(errText(e, 'Hide failed'));
    } finally {
      setBusy(false);
    }
  };

  const restore = async (publicId: string) => {
    setBusy(true);
    try {
      await api.post(`/admin/jobs/${publicId}/restore`);
      await load();
      toast.success('Job restored', `Back in discovery (${publicId})`);
    } catch (e) {
      setError(errText(e, 'Restore failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <ErrorBanner error={error} />
      <FilterBar>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Title, city, employer or job id…"
          onKeyDown={(e) => e.key === 'Enter' && void load()}
        />
        <select value={hiddenFilter} onChange={(e) => setHiddenFilter(e.target.value)}>
          <option value="">All jobs</option>
          <option value="false">Visible only</option>
          <option value="true">Hidden only</option>
        </select>
        <Button variant="primary" size="sm" onClick={() => void load()}>
          Search
        </Button>
      </FilterBar>

      <p className="muted">Hide removes the job from discovery and worker views; the employer keeps access. Fully audited.</p>
      {rows === null && error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : rows === null ? (
        <LoadingState label="Loading jobs…" />
      ) : null}
      {rows?.length === 0 ? <EmptyState title="No jobs match." /> : null}
      {rows?.map((j) => (
        <Card key={j.publicId} style={{ marginBottom: 10, borderColor: openId === j.publicId ? 'var(--primary)' : undefined }}>
          <div className="row-between">
            <div>
              <strong>{j.title}</strong>{' '}
              {j.hiddenAt ? <StatusPill tone={statusTone('HIDDEN')}>HIDDEN</StatusPill> : null}
            </div>
            <span className="mono muted">{j.publicId}</span>
          </div>
          <span className="muted">
            {j.city} · <StatusPill tone={statusTone(j.status)}>{j.status}</StatusPill> · {j.employerName} · ₹
            {Math.round(Number(j.payAmountPaise) / 100).toLocaleString('en-IN')} /{' '}
            {j.payType.toLowerCase()} · hired {j.hiredCount}/{j.headcountRequired} · applied {j.applicationCount} · starts{' '}
            {j.startsOn}
          </span>
          {j.hiddenAt && j.hiddenReason ? <p className="muted">Hidden reason: {j.hiddenReason}</p> : null}
          <div className="row-inline" style={{ marginTop: 8 }}>
            {!j.hiddenAt ? (
              <>
                <input
                  className="grow"
                  value={reasons[j.publicId] ?? ''}
                  onChange={(e) => setReasons((prev) => ({ ...prev, [j.publicId]: e.target.value }))}
                  placeholder="Hide reason (min 5 chars)"
                />
                <Button
                  variant="danger"
                  disabled={busy || (reasons[j.publicId] ?? '').trim().length < 5}
                  onClick={() => setHideTarget(j.publicId)}
                >
                  Hide
                </Button>
              </>
            ) : (
              <Button variant="primary" disabled={busy} onClick={() => void restore(j.publicId)}>
                Restore
              </Button>
            )}
          </div>
        </Card>
      ))}

      <Dialog
        open={hideTarget !== null}
        title="Hide this job?"
        onClose={() => setHideTarget(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setHideTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                const id = hideTarget;
                setHideTarget(null);
                if (id) void hide(id);
              }}
            >
              Confirm hide
            </Button>
          </>
        }
      >
        <p>
          <strong>{rows?.find((j) => j.publicId === hideTarget)?.title ?? 'This job'}</strong> will be removed from
          discovery and worker views.
        </p>
        <p className="muted">Reason: &ldquo;{(hideTarget ? (reasons[hideTarget] ?? '') : '').trim()}&rdquo; — you can restore it any time.</p>
      </Dialog>
    </section>
  );
}
