import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { ApiError, api } from '../api';
import { CommissionCard } from '../CommissionCard';
import { useToast } from '../components/Toast';
import { Button, Card, ErrorBanner, ErrorState, LoadingState, Toolbar } from '../ui';

const errText = (e: unknown, fallback: string): string =>
  e instanceof ApiError ? `${e.code}: ${e.message}` : fallback;

type ConfigRow = { key: string; valueJson: unknown; scope: string; version: number; updatedAt: string };
type ConfigView = {
  flags: ConfigRow[];
  matchWeights: { version: number; weights: Record<string, number> };
};

export function ConfigPage(): ReactElement {
  const toast = useToast();
  const [data, setData] = useState<ConfigView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api.get<ConfigView>('/admin/config'));
      setError(null);
    } catch (e) {
      setError(errText(e, 'Failed to load config'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (key: string, raw: string): Promise<boolean> => {
    setBusy(true);
    try {
      const parsed = JSON.parse(raw) as unknown;
      await api.put(`/admin/config/${key}`, { value: parsed });
      await load();
      setEdits((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      toast.success('Config saved', `Flag ${key} updated (version bumped, audited)`);
      return true;
    } catch (e) {
      setError(e instanceof SyntaxError ? 'Value must be valid JSON' : errText(e, 'Save failed'));
      return false;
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
  if (!data) {
    return (
      <section>
        <LoadingState label="Loading platform config…" />
      </section>
    );
  }
  const wSum = Object.values(data.matchWeights.weights).reduce((a, b) => a + b, 0);

  return (
    <section>
      <ErrorBanner error={error} />
      <Toolbar onRefresh={() => void load()} hint="platform_config - every write bumps the version and is audited" />

      <CommissionCard flags={data.flags} onSaved={load} />

      <Card>
        <strong>Match weights (read-only — v{data.matchWeights.version}, sums to {wSum})</strong>
        <p className="muted">
          {Object.entries(data.matchWeights.weights)
            .map(([k, v]) => `${k} ${v}%`)
            .join(' · ')}
        </p>
        <p className="muted">Changing match scoring = a code change (weights are unit-tested), not a config edit.</p>
      </Card>

      {data.flags.map((f) => (
        <Card key={f.key}>
          <strong>{f.key}</strong> <span className="pill">v{f.version}</span> <span className="muted">{f.scope}</span>
          <textarea
            value={edits[f.key] ?? JSON.stringify(f.valueJson, null, 2)}
            onChange={(e) => setEdits((prev) => ({ ...prev, [f.key]: e.target.value }))}
            rows={3}
            className="full"
            style={{ marginTop: 6, fontFamily: 'monospace' }}
          />
          <div className="row-inline" style={{ marginTop: 8 }}>
            <Button
              variant="primary"
              size="sm"
              disabled={busy || (edits[f.key] ?? '').trim().length === 0}
              onClick={() => void save(f.key, edits[f.key] ?? '')}
            >
              Save {f.key}
            </Button>
          </div>
        </Card>
      ))}

      <Card>
        <strong>Add / overwrite a flag</strong>
        <div className="row-inline" style={{ marginTop: 6 }}>
          <input value={newKey} onChange={(e) => setNewKey(e.target.value.toUpperCase())} placeholder="SOME_FLAG_NAME" />
          <input
            className="grow"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder='JSON value, e.g. {"enabled": true}'
          />
          <Button
            variant="primary"
            size="sm"
            disabled={busy || !/^[A-Z][A-Z0-9_]{1,59}$/.test(newKey) || newValue.trim().length === 0}
            onClick={() => {
              void save(newKey, newValue).then((saved) => {
                if (saved) {
                  setNewKey('');
                  setNewValue('');
                }
              });
            }}
          >
            Save flag
          </Button>
        </div>
      </Card>
    </section>
  );
}
