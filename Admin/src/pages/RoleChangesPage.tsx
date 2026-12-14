import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { ApiError, api } from '../api';
import { useToast } from '../components/Toast';
import { navigateTo } from '../lib/router';
import { Button, Card, EmptyState, ErrorBanner, ErrorState, LoadingState, Toolbar } from '../ui';

const errText = (e: unknown, fallback: string): string =>
  e instanceof ApiError ? `${e.code}: ${e.message}` : fallback;

type RoleChangeRow = {
  publicId: string;
  fromRole: 'worker' | 'employer';
  toRole: 'worker' | 'employer';
  reason: string;
  workType: 'DAILY' | 'CONTRACT' | null;
  status: string;
  createdAt: string;
  account: {
    publicId: string;
    phone: string;
    role: string | null;
    status: string;
    name: string | null;
    city: string | null;
    targetProfileReady: boolean;
    blocked: boolean;
  };
};

export function RoleChangesPage(): ReactElement {
  const toast = useToast();
  const [rows, setRows] = useState<RoleChangeRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await api.get<RoleChangeRow[]>('/admin/role-changes'));
      setError(null);
    } catch (e) {
      setError(errText(e, 'Failed to load role-change requests'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (row: RoleChangeRow, decision: 'APPROVED' | 'REJECTED') => {
    setBusy(row.publicId);
    const note = (notes[row.publicId] ?? '').trim();
    try {
      await api.post(`/admin/role-changes/${row.publicId}/decide`, {
        decision,
        note: note.length > 0 ? note : undefined,
      });
      toast.success(
        decision === 'APPROVED' ? 'Role switched' : 'Request rejected',
        `${row.account.name ?? row.account.phone} · ${row.fromRole} → ${row.toRole}`,
      );
      setNotes((prev) => {
        const next = { ...prev };
        delete next[row.publicId];
        return next;
      });
      await load();
    } catch (e) {
      setError(errText(e, 'Decision failed'));
    } finally {
      setBusy(null);
    }
  };

  if (error && rows == null) return <ErrorState message={error} onRetry={() => void load()} />;
  if (rows == null) return <LoadingState label="Loading switch-role requests…" />;

  return (
    <section>
      {error ? <ErrorBanner error={error} /> : null}
      <Toolbar onRefresh={() => void load()} hint={`${rows.length} pending`} />
      {rows.length === 0 ? (
        <Card>
          <EmptyState
            title="No switch-role requests"
            hint="A request appears here the moment a worker or employer asks to switch."
          />
        </Card>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {rows.map((row) => (
            <Card key={row.publicId}>
              <div className="row-between">
                <div>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() =>
                      navigateTo({ page: 'users', openId: row.account.publicId, status: null, query: null })
                    }
                  >
                    {row.account.name ?? 'Unnamed account'}
                  </button>{' '}
                  <span className="muted">{row.account.phone}</span>
                  <div className="muted">
                    {row.fromRole} → {row.toRole}
                    {row.workType ? ` · ${row.workType === 'DAILY' ? 'temporary / weekly' : 'contract basis'}` : ''} · requested{' '}
                    {new Date(row.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                </div>
                <div className="row-inline">
                  <span className={`pill ${row.account.targetProfileReady ? 'ok' : ''}`}>
                    {row.account.targetProfileReady ? 'Target profile exists' : 'Target profile will be created'}
                  </span>
                  {row.account.blocked ? <span className="pill error">Needs the worker&apos;s area first</span> : null}
                </div>
              </div>

              <blockquote
                style={{
                  margin: '12px 0',
                  padding: '10px 14px',
                  borderLeft: '3px solid var(--border)',
                  borderRadius: 6,
                  background: 'var(--surface-alt)',
                  fontSize: 14,
                }}
              >
                &ldquo;{row.reason}&rdquo;
              </blockquote>

              <div className="row-inline">
                <input
                  className="grow"
                  value={notes[row.publicId] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [row.publicId]: e.target.value }))}
                  placeholder="Note back to the user (optional, audited)"
                />
                <Button
                  variant="primary"
                  disabled={busy === row.publicId || row.account.blocked}
                  onClick={() => void decide(row, 'APPROVED')}
                >
                  {busy === row.publicId ? 'Working…' : `Approve → ${row.toRole}`}
                </Button>
                <Button disabled={busy === row.publicId} onClick={() => void decide(row, 'REJECTED')}>
                  Reject
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
