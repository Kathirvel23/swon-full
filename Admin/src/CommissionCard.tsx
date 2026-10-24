import { useState, type ReactElement } from 'react';

import { api } from './api';
import { Dialog } from './components/Dialog';
import { useToast } from './components/Toast';
import { Button, Card } from './ui';

type ConfigRow = {
  key: string;
  valueJson: unknown;
  scope: string;
  version: number;
  updatedAt: string;
};

/**
 * Phase 1 commission control. Reuses the existing platform_config endpoint and
 * the audited `PLATFORM_CONFIG_UPDATED` path — this component adds a typed,
 * confirmed input instead of raw JSON.
 */
export function CommissionCard({
  flags,
  onSaved,
}: {
  flags: ConfigRow[];
  onSaved: () => Promise<void> | void;
}): ReactElement {
  const toast = useToast();
  const policy = flags.find((f) => f.key === 'PAYMENT_COMMISSION_POLICY');
  const value = (policy?.valueJson ?? {}) as { rateBp?: number; effectiveFrom?: string };
  const currentBp = typeof value.rateBp === 'number' ? value.rateBp : 0;

  const [rate, setRate] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rateInput = rate === '' ? (currentBp / 100).toFixed(2) : rate;
  const parsed = Number(rateInput);
  const rateBp = Math.round(parsed * 100);
  const invalid = !Number.isFinite(parsed) || rateBp < 0 || rateBp > 10_000;

  const apply = async () => {
    if (invalid) {
      setError('Enter a rate between 0 and 100%.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.put('/admin/config/PAYMENT_COMMISSION_POLICY', {
        value: { rateBp, effectiveFrom: new Date().toISOString() },
      });
      setRate('');
      setConfirming(false);
      await onSaved();
      toast.success('Commission updated', `New rate ${(rateBp / 100).toFixed(2)}% (audited)`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update the commission rate');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card>
        <strong>Commission policy (active)</strong>{' '}
        <span className="pill">v{policy?.version ?? 0}</span>
        <p className="muted">
          Deducted from the agreed worker wage. The rate is snapshotted per earning when it is
          finalized; changing it never alters amounts that are already finalized, approved or paid.
        </p>
        <div className="row-inline" style={{ alignItems: 'flex-end', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <label className="field-label" htmlFor="commission-rate">
              Rate %
            </label>
            <input
              id="commission-rate"
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={rateInput}
              onChange={(e) => setRate(e.target.value)}
              className="full"
              disabled={busy}
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            disabled={busy || invalid}
            onClick={() => setConfirming(true)}
          >
            Change rate
          </Button>
        </div>
        <p className="muted">
          Current: <strong>{(currentBp / 100).toFixed(2)}%</strong>
          {value.effectiveFrom
            ? ` · effective ${new Date(value.effectiveFrom).toLocaleString()}`
            : ' · not configured'}
        </p>
        {error ? <p className="alert-box">{error}</p> : null}
      </Card>

      <Dialog
        open={confirming}
        title="Change the commission rate?"
        onClose={() => setConfirming(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="primary" disabled={busy} onClick={() => void apply()}>
              Apply {(rateBp / 100).toFixed(2)}%
            </Button>
          </>
        }
      >
        <p>
          New rate <strong>{(rateBp / 100).toFixed(2)}%</strong> (currently{' '}
          {(currentBp / 100).toFixed(2)}%).
        </p>
        <p className="muted">
          Applies to earnings finalized from now on. Existing snapshots are unchanged. The change
          is written to the audit log with before/after values.
        </p>
      </Dialog>
    </>
  );
}
