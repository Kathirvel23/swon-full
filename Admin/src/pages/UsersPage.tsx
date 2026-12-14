import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';

import { ApiError, api } from '../api';
import { Dialog } from '../components/Dialog';
import { useToast } from '../components/Toast';
import { useDebouncedEffect } from '../lib/debounce';
import { navigateTo } from '../lib/router';
import { Button, Card, EmptyState, ErrorBanner, ErrorState, FilterBar, LoadingState, StatusPill, statusTone } from '../ui';

const errText = (e: unknown, fallback: string): string =>
  e instanceof ApiError ? `${e.code}: ${e.message}` : fallback;

type AccountRow = {
  publicId: string;
  phone: string;
  role: string | null;
  status: string;
  createdAt: string;
  lastLoginAt?: string | null;
  name?: string | null;
  activeSanctions: { type: string; reason: string; createdAt: string }[];
};
type AccountDetail = AccountRow & {
  activeSessions: number;
  phoneVerifiedAt?: string | null;
  sanctions: { type: string; reason: string; createdAt: string; liftedAt?: string | null }[];
  recentAudit: { at: string; action: string; entityType: string }[];
};

export function UsersPage({ openId, initialQuery }: { openId?: string | null; initialQuery?: string | null }): ReactElement {
  const toast = useToast();
  const [query, setQuery] = useState(() => {
    if (initialQuery) return initialQuery;
    const pre = sessionStorage.getItem('swon.prefill.users');
    if (pre) sessionStorage.removeItem('swon.prefill.users');
    return pre ?? localStorage.getItem('swon.users.query') ?? '';
  });
  const [statusFilter, setStatusFilter] = useState(() => localStorage.getItem('swon.users.status') ?? '');
  const [rows, setRows] = useState<AccountRow[] | null>(null);
  const [detail, setDetail] = useState<AccountDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sanctionType, setSanctionType] = useState('WARN');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkConfirm, setBulkConfirm] = useState('');
  const [exporting, setExporting] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('query', query.trim());
      if (statusFilter) params.set('status', statusFilter);
      setRows(await api.get<AccountRow[]>(`/admin/accounts?${params.toString()}`, { signal: ctrl.signal }));
      localStorage.setItem('swon.users.query', query.trim());
      localStorage.setItem('swon.users.status', statusFilter);
      setError(null);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setError(errText(e, 'Search failed'));
    }
  }, [query, statusFilter]);

  useDebouncedEffect(() => void load(), [load]);

  const open = useCallback(async (publicId: string, syncUrl = true) => {
    try {
      setDetail(await api.get<AccountDetail>(`/admin/accounts/${publicId}`));
      setError(null);
      if (syncUrl) {
        navigateTo({ page: 'users', openId: publicId, status: null, query: query.trim() || null });
      }
    } catch (e) {
      setError(errText(e, 'Failed to open the account'));
    }
  }, [query]);

  useEffect(() => {
    if (openId) void open(openId, false);
  }, [openId, open]);

  const closeDrawer = useCallback(() => {
    setDetail(null);
    navigateTo({ page: 'users', openId: null, status: null, query: query.trim() || null });
  }, [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeDrawer]);

  const sanction = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      await api.post(`/admin/accounts/${detail.publicId}/sanctions`, { type: sanctionType, reason: reason.trim() });
      setReason('');
      await open(detail.publicId, false);
      await load();
      toast.success(`${sanctionType} applied`, `Account ${detail.publicId}`);
    } catch (e) {
      setError(errText(e, 'Sanction failed'));
    } finally {
      setBusy(false);
    }
  };

  const reinstate = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      await api.post(`/admin/accounts/${detail.publicId}/reinstate`, { note: note.trim() });
      setNote('');
      await open(detail.publicId, false);
      await load();
      toast.success('Account reinstated', `Sanctions lifted for ${detail.publicId}`);
    } catch (e) {
      setError(errText(e, 'Reinstate failed'));
    } finally {
      setBusy(false);
    }
  };

  const removeAccount = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      await api.delete(`/admin/accounts/${detail.publicId}`);
      toast.success('User deleted — phone released', `${detail.phone} can sign up again`);
      setDeleteOpen(false);
      setDeleteConfirm('');
      closeDrawer();
      await load();
    } catch (e) {
      setError(errText(e, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (publicId: string): void => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(publicId)) next.delete(publicId);
      else next.add(publicId);
      return next;
    });
  };

  const toggleAll = (): void => {
    setSelected((prev) => (prev.size === (rows?.length ?? 0) ? new Set() : new Set((rows ?? []).map((r) => r.publicId))));
  };

  const exportCsv = async (): Promise<void> => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('query', query.trim());
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get<{ filename: string; csv: string }>(`/admin/accounts/export?${params.toString()}`);
      const url = URL.createObjectURL(new Blob([res.csv], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = res.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV downloaded', res.filename);
    } catch (e) {
      setError(errText(e, 'Export failed'));
    } finally {
      setExporting(false);
    }
  };

  const bulkDelete = async (): Promise<void> => {
    setBusy(true);
    try {
      const res = await api.post<{ requested: number; deleted: number; refused: { publicId: string; reason?: string }[] }>(
        '/admin/accounts/bulk-delete',
        { publicIds: [...selected] },
      );
      toast.success('Bulk delete done', `${res.deleted} of ${res.requested} accounts reset`);
      if (res.refused.length > 0) {
        setError(`${res.refused.length} account(s) were refused — admins and your own account cannot be deleted.`);
      }
      setBulkOpen(false);
      setBulkConfirm('');
      setSelected(new Set());
      if (detail && selected.has(detail.publicId)) closeDrawer();
      await load();
    } catch (e) {
      setError(errText(e, 'Bulk delete failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <ErrorBanner error={error} />
      <FilterBar>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Phone, name or account id…"
          onKeyDown={(e) => e.key === 'Enter' && void load()}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Any status</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="PENDING_VERIFICATION">Pending</option>
          <option value="CLOSED">Closed</option>
        </select>
        <Button variant="primary" size="sm" onClick={() => void load()}>
          Search
        </Button>
        <Button variant="secondary" size="sm" disabled={exporting} onClick={() => void exportCsv()}>
          {exporting ? 'Exporting…' : 'Export CSV'}
        </Button>
        <Button variant="ghost" size="sm" onClick={toggleAll}>
          {selected.size > 0 && selected.size === (rows?.length ?? 0) ? 'Clear selection' : 'Select all'}
        </Button>
      </FilterBar>

      <div>
        <div style={{ flex: 1, minWidth: 280 }}>
          <p className="muted">{rows?.length ?? 0} matches (latest first, max 25)</p>
          {rows === null && error ? (
            <ErrorState message={error} onRetry={() => void load()} />
          ) : rows === null ? (
            <LoadingState label="Searching accounts…" />
          ) : rows.length === 0 ? (
            <EmptyState title="No accounts match" hint="Try a different phone, account id or status filter." />
          ) : null}
          {rows?.map((a) => (
            <div key={a.publicId} className="row-sel" style={{ marginBottom: 6 }}>
              <input
                type="checkbox"
                checked={selected.has(a.publicId)}
                onChange={() => toggle(a.publicId)}
                aria-label={`Select ${a.phone}`}
              />
              <Button
                variant={detail?.publicId === a.publicId ? 'primary' : 'secondary'}
                className="full"
                style={{ display: 'block', textAlign: 'left', flex: 1, minWidth: 0 }}
                onClick={() => void open(a.publicId)}
              >
                <strong>{a.name ?? a.phone}</strong> · {a.role ?? 'no role'} ·{' '}
                <StatusPill tone={statusTone(a.status)}>{a.status}</StatusPill>
                {a.activeSanctions.length > 0 ? (
                  <StatusPill tone="warning"> {a.activeSanctions.length} active</StatusPill>
                ) : null}
                <br />
                <span className="muted" style={{ color: detail?.publicId === a.publicId ? 'rgba(255,255,255,0.85)' : undefined }}>
                  {a.phone} · {a.publicId}
                </span>
              </Button>
            </div>
          ))}

          {selected.size > 0 ? (
            <div className="bulk-bar">
              <strong>{selected.size} selected</strong>
              <span className="muted">delete frees the phone and keeps history</span>
              <span className="spacer" />
              <Button variant="ghost" size="sm" style={{ color: '#fff' }} onClick={() => setSelected(new Set())}>
                Clear
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  setBulkConfirm('');
                  setBulkOpen(true);
                }}
              >
                Delete selected
              </Button>
            </div>
          ) : null}
        </div>

        {detail ? (
          <>
            <div className="drawer-backdrop" role="presentation" onClick={closeDrawer} />
            <aside className="drawer" aria-label="Account detail">
              <div className="drawer-head">
                <h2 style={{ margin: 0 }}>{detail.name ?? detail.phone}</h2>
                <button type="button" className="drawer-close" onClick={closeDrawer} aria-label="Close detail">
                  ×
                </button>
              </div>
              <p className="muted" style={{ marginTop: 0 }}>
                {detail.status} · {detail.publicId}
              </p>
              <Card>
                <p className="muted">
                  {detail.phone} · {detail.role ?? 'no role'} · joined {new Date(detail.createdAt).toLocaleDateString('en-IN')} ·{' '}
                  {detail.activeSessions} live session(s)
                </p>

                <h3>Sanctions</h3>
                {detail.sanctions.length === 0 ? <p className="muted">None.</p> : null}
                {detail.sanctions.map((s, i) => (
                  <p key={`${s.type}-${i}`} className="muted" style={{ margin: '4px 0' }}>
                    {s.type} · {new Date(s.createdAt).toLocaleDateString('en-IN')} · {s.reason}
                    {s.liftedAt ? ' (lifted)' : ''}
                  </p>
                ))}

                <h3>Apply sanction</h3>
                <div className="row-inline">
                  <select value={sanctionType} onChange={(e) => setSanctionType(e.target.value)}>
                    <option value="WARN">WARN</option>
                    <option value="SUSPEND">SUSPEND (blocks login, revokes sessions)</option>
                    <option value="BAN">BAN (blocks login, revokes sessions)</option>
                  </select>
                  <input
                    className="grow"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason (min 10 chars) — audited"
                  />
                  <Button
                    variant="primary"
                    disabled={busy || reason.trim().length < 10}
                    onClick={() => (sanctionType === 'WARN' ? void sanction() : setConfirming(true))}
                  >
                    Apply
                  </Button>
                </div>

                <h3>Reinstate</h3>
                <div className="row-inline">
                  <input
                    className="grow"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Reinstate note (min 5 chars) — audited"
                  />
                  <Button variant="primary" disabled={busy || note.trim().length < 5} onClick={() => void reinstate()}>
                    Lift sanctions &amp; restore
                  </Button>
                </div>

                <h3>Recent audit</h3>
                {detail.recentAudit.length === 0 ? (
                  <p className="muted">No account-level audit entries yet.</p>
                ) : (
                  detail.recentAudit.map((a, i) => (
                    <p key={`${a.at}-${i}`} className="muted" style={{ margin: '4px 0' }}>
                      {new Date(a.at).toLocaleString('en-IN')} · {a.action} · {a.entityType}
                    </p>
                  ))
                )}

                <h3 style={{ color: 'var(--danger)', marginTop: 24 }}>Danger zone</h3>
                <p className="muted">
                  Logs this user out everywhere and frees their phone number. History stays for audit.
                </p>
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() => {
                    setDeleteConfirm('');
                    setDeleteOpen(true);
                  }}
                >
                  Delete user (reset)
                </Button>
              </Card>
            </aside>
          </>
        ) : (
          <p className="muted">Search and pick an account to see sessions, sanctions and its audit trail.</p>
        )}
      </div>

      <Dialog
        open={confirming}
        title={`Apply ${sanctionType}?`}
        onClose={() => setConfirming(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
                void sanction();
              }}
            >
              Confirm {sanctionType}
            </Button>
          </>
        }
      >
        <p>
          <strong>{sanctionType}</strong> blocks this account{detail ? ` ${detail.publicId}` : ''}. Reason: &ldquo;{reason.trim()}&rdquo;.
        </p>
      </Dialog>

      <Dialog
        open={deleteOpen}
        title="Delete user?"
        onClose={() => setDeleteOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={busy || deleteConfirm.trim() !== (detail?.phone ?? '')}
              onClick={() => void removeAccount()}
            >
              Delete user
            </Button>
          </>
        }
      >
        <p>
          This logs the user out everywhere and frees <strong>{detail?.phone}</strong>. Type the phone number to confirm:
        </p>
        <input
          className="grow full"
          value={deleteConfirm}
          onChange={(e) => setDeleteConfirm(e.target.value)}
          placeholder={detail?.phone}
        />
      </Dialog>

      <Dialog
        open={bulkOpen}
        title={`Delete ${selected.size} user${selected.size === 1 ? '' : 's'}?`}
        onClose={() => setBulkOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setBulkOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={busy || bulkConfirm.trim() !== 'DELETE'} onClick={() => void bulkDelete()}>
              Delete {selected.size}
            </Button>
          </>
        }
      >
        <p>Type DELETE to confirm bulk account reset:</p>
        <input className="full" value={bulkConfirm} onChange={(e) => setBulkConfirm(e.target.value)} placeholder="DELETE" />
      </Dialog>
    </section>
  );
}
