import { useCallback, useRef, useState, type ReactElement } from 'react';

import { ApiError, api } from '../api';
import { useDebouncedEffect } from '../lib/debounce';
import { navigateTo } from '../lib/router';
import { Button, EmptyState, ErrorBanner, ErrorState, FilterBar, StatusPill, DataTable, type Column } from '../ui';

const errText = (e: unknown, fallback: string): string =>
  e instanceof ApiError ? `${e.code}: ${e.message}` : fallback;

type AuditRow = {
  id: string;
  at: string;
  action: string;
  entityType: string;
  entityPublicId: string;
  actorRole: string | null;
  actor: { publicId: string; role: string | null; phone: string } | null;
  requestId?: string | null;
  beforeJson: unknown;
  afterJson: unknown;
};

function canDeepLink(entityType: string): boolean {
  return entityType === 'ACCOUNT' || entityType === 'JOB' || entityType === 'COMPLAINT' || entityType === 'PLATFORM_CONFIG';
}

function openAuditEntity(entityType: string, publicId: string): void {
  if (entityType === 'ACCOUNT') {
    navigateTo({ page: 'users', openId: publicId, status: null, query: null });
  } else if (entityType === 'JOB') {
    navigateTo({ page: 'jobs', openId: publicId, status: null, query: publicId });
  } else if (entityType === 'COMPLAINT') {
    navigateTo({ page: 'complaints', openId: publicId, status: null, query: null });
  } else if (entityType === 'PLATFORM_CONFIG') {
    navigateTo({ page: 'config', openId: null, status: null, query: null });
  }
}

export function AuditPage(): ReactElement {
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [entityPublicId, setEntityPublicId] = useState('');
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const params = new URLSearchParams();
    if (action.trim()) params.set('action', action.trim());
    if (entityType.trim()) params.set('entityType', entityType.trim());
    if (entityPublicId.trim()) params.set('entityPublicId', entityPublicId.trim());
    params.set('limit', '100');
    try {
      setRows(await api.get<AuditRow[]>(`/admin/audit?${params.toString()}`, { signal: ctrl.signal }));
      setError(null);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setError(errText(e, 'Failed to load the audit trail'));
    }
  }, [action, entityType, entityPublicId]);

  useDebouncedEffect(() => void load(), [load]);

  const columns: Column<AuditRow>[] = [
    {
      key: 'action',
      header: 'Action',
      render: (r) => (
        <>
          <strong>{r.action}</strong>
          <div className="muted">
            {r.entityType}{' '}
            {canDeepLink(r.entityType) ? (
              <button
                type="button"
                className="link-btn"
                onClick={() => openAuditEntity(r.entityType, r.entityPublicId)}
              >
                {r.entityPublicId}
              </button>
            ) : (
              r.entityPublicId
            )}
          </div>
        </>
      ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (r) => (
        <>
          <StatusPill tone={r.actorRole === 'admin' ? 'brand' : 'neutral'}>{r.actorRole ?? 'system'}</StatusPill>
          {r.actor ? <div className="muted">{r.actor.phone}</div> : null}
        </>
      ),
    },
    {
      key: 'at',
      header: 'When',
      render: (r) => (
        <>
          <span className="muted">{new Date(r.at).toLocaleString('en-IN')}</span>
          {r.requestId ? <div className="muted cap">req {r.requestId.slice(0, 12)}…</div> : null}
        </>
      ),
    },
    {
      key: 'changes',
      header: 'Changes',
      render: (r) =>
        r.beforeJson || r.afterJson ? (
          <details>
            <summary>before / after</summary>
            <pre>
              {r.beforeJson ? `before: ${JSON.stringify(r.beforeJson, null, 2)}\n` : ''}
              {r.afterJson ? `after: ${JSON.stringify(r.afterJson, null, 2)}` : ''}
            </pre>
          </details>
        ) : (
          <span className="muted">—</span>
        ),
    },
  ];

  return (
    <section>
      <ErrorBanner error={error} />
      <FilterBar>
        <input
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder="Action e.g. JOB_HIDDEN"
          aria-label="Action filter"
        />
        <input
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          placeholder="Entity e.g. JOB"
          aria-label="Entity type filter"
        />
        <input
          value={entityPublicId}
          onChange={(e) => setEntityPublicId(e.target.value)}
          placeholder="Entity id…"
          aria-label="Entity id filter"
        />
        <Button variant="primary" size="sm" onClick={() => void load()}>
          Filter
        </Button>
      </FilterBar>
      <p className="muted">
        Append-only trail across Hire Partner, Worker, and Admin actions · showing {rows?.length ?? 0} of up to 100
      </p>
      {rows === null && error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <DataTable
          label="Audit trail"
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          empty={<EmptyState title="No audit rows match those filters" hint="Try a wider action, entity type or entity id." />}
        />
      )}
    </section>
  );
}
