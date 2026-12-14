import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { ApiError, api } from '../api';
import { BarChart, DonutChart } from '../components/Charts';
import { Colors } from '../theme';
import { Card, EmptyState, ErrorBanner, ErrorState, LoadingState, StatTile, Toolbar } from '../ui';

const errText = (e: unknown, fallback: string): string =>
  e instanceof ApiError ? `${e.code}: ${e.message}` : fallback;

type Stats = Record<string, number>;

export function DashboardPage(): ReactElement {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setStats(await api.get<Stats>('/admin/stats'));
      setError(null);
    } catch (e) {
      setError(errText(e, 'Failed to load stats'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const tiles: { key: string; label: string; tone?: 'money' | 'warm' }[] = [
    { key: 'accounts', label: 'Accounts' },
    { key: 'workers', label: 'Workers' },
    { key: 'employers', label: 'Employers' },
    { key: 'suspended', label: 'Suspended', tone: 'warm' },
    { key: 'openJobs', label: 'Live jobs' },
    { key: 'hiddenJobs', label: 'Hidden jobs' },
    { key: 'openComplaints', label: 'Open cases' },
    { key: 'pendingKyc', label: 'KYC waiting', tone: 'warm' },
    { key: 'unpaidEarnings', label: 'Approved, unpaid', tone: 'money' },
    { key: 'heldEarnings', label: 'On hold', tone: 'money' },
  ];

  if (error && !stats) {
    return (
      <section>
        <ErrorState message={error} onRetry={() => void load()} />
      </section>
    );
  }
  if (!stats) return <LoadingState label="Loading live counters…" />;

  const roleSlices = [
    { label: 'Workers', value: typeof stats['workers'] === 'number' ? stats['workers'] : 0, color: Colors.primaryDark },
    { label: 'Employers', value: typeof stats['employers'] === 'number' ? stats['employers'] : 0, color: Colors.orange },
    { label: 'Admins / Staff', value: typeof stats['admin'] === 'number' ? stats['admin'] : 0, color: Colors.lavender },
  ].filter((s) => s.value > 0);

  const opsBars = [
    { label: 'Live jobs', value: stats['openJobs'] ?? 0, color: Colors.green },
    { label: 'Hidden', value: stats['hiddenJobs'] ?? 0, color: Colors.coral },
    { label: 'Open cases', value: stats['openComplaints'] ?? 0, color: Colors.blue },
    { label: 'KYC waiting', value: stats['pendingKyc'] ?? 0, color: Colors.amber },
    { label: 'Unpaid', value: stats['unpaidEarnings'] ?? 0, color: Colors.green },
    { label: 'On hold', value: stats['heldEarnings'] ?? 0, color: Colors.orange },
  ];
  const accountsTotal = typeof stats['accounts'] === 'number' ? stats['accounts'] : null;
  const roleSum = roleSlices.reduce((sum, slice) => sum + slice.value, 0);
  const unprofiled = accountsTotal !== null ? Math.max(0, accountsTotal - roleSum) : 0;
  const donutSlices =
    unprofiled > 0 ? [...roleSlices, { label: 'No profile yet', value: unprofiled, color: Colors.blue }] : roleSlices;

  return (
    <section>
      <ErrorBanner error={error} />
      <Toolbar onRefresh={() => void load()} hint="Live counters from the API" />
      <div className="stat-tiles">
        {tiles.map((tile) => (
          <StatTile key={tile.key} label={tile.label} value={stats[tile.key] ?? 0} tone={tile.tone} />
        ))}
      </div>

      <div className="chart-grid">
        {roleSlices.length > 0 ? (
          <Card className="chart-card">
            <div className="row-between">
              <strong>Accounts by role</strong>
              <span className="muted">
                {accountsTotal !== null ? `of ${accountsTotal} total · /admin/stats` : 'from live counters · /admin/stats'}
              </span>
            </div>
            <DonutChart data={donutSlices} centerLabel="accounts" />
            <p className="muted">
              Every number is a live counter from /admin/stats across Hire Partners, Workers, and Operations.
            </p>
          </Card>
        ) : null}

        <Card className="chart-card">
          <div className="row-between">
            <strong>Live operations</strong>
            <span className="muted">open queues today</span>
          </div>
          {opsBars.some((b) => b.value > 0) ? (
            <BarChart data={opsBars} height={190} />
          ) : (
            <EmptyState title="No live activity" hint="All queues are empty right now." />
          )}
          <p className="muted">Counters from /admin/stats — live job/queue/earnings balances at a glance.</p>
        </Card>
      </div>
    </section>
  );
}
