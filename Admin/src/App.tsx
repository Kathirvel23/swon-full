import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';

import { ApiError, api, getTokens, setTokens, type Tokens } from './api';
import { useToast } from './components/Toast';
import { Button, Card, EmptyState, ErrorBanner, ErrorState, LoadingState, StatusPill, statusTone } from './ui';
import {
  AuditPage,
  ConfigPage,
  ComplaintsPage,
  DashboardPage,
  JobsPage,
  PaymentsPage,
  UsersPage,
} from './pages';

/**
 * Admin shell + Wave 2 pages:
 * - Login: phone → OTP → tokens (role must be 'admin', #4 CONFIRMED), silent refresh.
 * - KYC queue: real /admin/kyc data — pick (K2), logged document views (bytes
 *   via authed blob), decide (K3/K4) with the view attestation + reject reason.
 * Every other page stays an explicit placeholder (never fabricate data).
 */

type PageId =
  | 'dashboard' | 'kyc' | 'users' | 'jobs' | 'complaints' | 'payments' | 'config' | 'audit';

const NAV: { id: PageId; label: string; hint: string }[] = [
  { id: 'dashboard', label: 'Dashboard', hint: 'Live queues & day counters' },
  { id: 'kyc', label: 'KYC queue', hint: 'Review → verify/reject, document access audited' },
  { id: 'users', label: 'Users', hint: 'Search, sanctions (warn/suspend/ban), sessions' },
  { id: 'jobs', label: 'Jobs moderation', hint: 'Hide/restore any job, with reason' },
  { id: 'complaints', label: 'Complaints', hint: 'Case work: status moves + outcomes (M7)' },
  { id: 'payments', label: 'Payments oversight', hint: 'Payout queue, holds/releases, corrections' },
  { id: 'config', label: 'Config & flags', hint: 'platform_config + match weights (sum = 1)' },
  { id: 'audit', label: 'Audit view', hint: 'append-only trail, before/after JSON' },
];

// ---------------------------------------------------------------------- auth

type Account = { publicId: string; role: string | null };

/**
 * Console sign-in — the real phone-OTP flow on a fixed console number.
 *
 * POST /auth/otp/request either returns a devCode (OTP_SIM dev builds; the
 * code is auto-submitted so devs never see an OTP screen) or, in
 * production, only a challengeId: the 6-digit code is texted to the phone
 * and the operator types it here to verify. VITE_ADMIN_PHONE must be a
 * number listed in ADMIN_PHONES on the backend.
 */
const ADMIN_PHONE =
  (typeof window !== 'undefined'
    ? (window as unknown as { __ADMIN_PHONE__?: string }).__ADMIN_PHONE__
    : undefined) ??
  (import.meta.env.VITE_ADMIN_PHONE as string | undefined) ??
  '';

type OtpChallenge = { challengeId: string; cooldownSec: number; expiresSec: number; devCode?: string };

/** Console number masked for display (never echo the full phone). */
const maskPhone = (phone: string): string => `••••••${phone.slice(-4)}`;

const signInError = (e: unknown): string =>
  e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Sign-in failed';

function ConsoleSignIn({ onLogin }: { onLogin: (tokens: Tokens) => void }): ReactElement {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(0);

  /** Verify the 6-digit code (or the devCode in OTP_SIM) and open the session. */
  const completeSignIn = useCallback(
    async (challenge: string, otp: string) => {
      const res = await api.post<{ accessToken: string; refreshToken: string; account: Account }>(
        '/auth/otp/verify',
        { challengeId: challenge, code: otp },
      );
      if (res.account.role !== 'admin') {
        throw new Error(
          'This console account is not an admin on the server. Ask ops to add its number to ADMIN_PHONES.',
        );
      }
      const tokens = { accessToken: res.accessToken, refreshToken: res.refreshToken };
      setTokens(tokens);
      onLogin(tokens);
    },
    [onLogin],
  );

  /** Start a challenge: dev builds auto-verify via devCode; production waits for the SMS code. */
  const requestOtp = useCallback(async () => {
    setBusy(true);
    setError(null);
    setCode('');
    setChallengeId(null);
    try {
      if (!ADMIN_PHONE) throw new Error('Console is not configured (missing VITE_ADMIN_PHONE).');
      const sent = await api.post<OtpChallenge>('/auth/otp/request', { phone: ADMIN_PHONE });
      if (sent.devCode) {
        await completeSignIn(sent.challengeId, sent.devCode);
        return;
      }
      setChallengeId(sent.challengeId);
      setCooldown(sent.cooldownSec);
    } catch (e) {
      setError(signInError(e));
    } finally {
      setBusy(false);
    }
  }, [completeSignIn]);

  const verify = useCallback(async () => {
    if (!challengeId || code.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      await completeSignIn(challengeId, code);
    } catch (e) {
      setError(signInError(e)); // wrong/expired code → visible message, form stays open
    } finally {
      setBusy(false);
    }
  }, [challengeId, code, completeSignIn]);

  useEffect(() => {
    void requestOtp();
  }, [requestOtp]);

  // Resend cooldown countdown (the server enforces the same OTP_COOLDOWN window).
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => Math.max(c - 1, 0)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const awaitingCode = challengeId !== null && !busy;

  return (
    <div className="shell">
      <main className="content" style={{ maxWidth: 440, margin: '0 auto' }}>
        <header>
          <h1>SWON Admin</h1>
          <p className="muted">
            {awaitingCode
              ? `We texted a 6-digit code to ${maskPhone(ADMIN_PHONE)} — enter it below.`
              : busy
                ? 'Opening your console…'
                : 'Sign in with the console phone number.'}
          </p>
        </header>
        <Card>
          {awaitingCode ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void verify();
              }}
            >
              <label className="field-label" htmlFor="otp-code">
                Verification code
              </label>
              <input
                id="otp-code"
                className="full"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
              />
              <div className="row-end" style={{ marginTop: 12 }}>
                <Button variant="secondary" disabled={busy || cooldown > 0} onClick={() => void requestOtp()}>
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                </Button>
                <Button variant="primary" type="submit" disabled={busy || code.length !== 6}>
                  {busy ? 'Verifying…' : 'Verify'}
                </Button>
              </div>
            </form>
          ) : busy ? (
            <p className="muted">Sending your code…</p>
          ) : null}
          <ErrorBanner error={error} />
          {error && !busy && !awaitingCode ? (
            <div className="row-end">
              <Button variant="primary" className="btn-block" onClick={() => void requestOtp()}>
                Try again
              </Button>
            </div>
          ) : null}
        </Card>
      </main>
    </div>
  );
}

// ----------------------------------------------------------------------- kyc

type QueueItem = {
  submission: {
    publicId: string;
    status: string;
    idType: string;
    idNumberMasked: string;
    attempts: number;
    maxAttempts: number;
    rejectionReason?: string | null;
    documents: { publicId: string; docType: string; sizeBytes: number; mime: string }[];
    submittedAt?: string | null;
  };
  account: { publicId: string; phoneMasked: string; role: string; createdAt: string };
  applicantName: string;
  waitingHours: number;
};

type Detail = {
  submission: QueueItem['submission'];
  account: QueueItem['account'];
  applicantName: string;
};

type DocState = { status: 'loading' } | { status: 'loaded'; url: string } | { status: 'error'; message: string };

type Doc = QueueItem['submission']['documents'][number];

function KycQueuePage(): ReactElement {
  const toast = useToast();
  const [queue, setQueue] = useState<QueueItem[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [docStates, setDocStates] = useState<Record<string, DocState>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attested, setAttested] = useState(false);
  const [reason, setReason] = useState('');
  const docUrlsRef = useRef<string[]>([]); // created blob URLs, revoked on replace/unmount
  const openIdRef = useRef<string | null>(null); // latest-opened submission (race guard)

  const loadQueue = useCallback(async () => {
    try {
      const items = await api.get<QueueItem[]>('/admin/kyc?limit=20');
      setQueue(items);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load the queue');
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  // Blob URLs are only valid until revoked — track and revoke them so each
  // review doesn't leak the previous submission's document bytes.
  const revokeDocUrls = useCallback(() => {
    for (const url of docUrlsRef.current) URL.revokeObjectURL(url);
    docUrlsRef.current = [];
  }, []);

  useEffect(() => () => revokeDocUrls(), [revokeDocUrls]);

  const loadDoc = async (publicId: string, doc: Doc) => {
    setDocStates((prev) => ({ ...prev, [doc.publicId]: { status: 'loading' } }));
    try {
      const blob = await api.blob(`/admin/kyc/${publicId}/documents/${doc.docType}`);
      if (openIdRef.current !== publicId) return; // a newer submission was opened meanwhile
      const url = URL.createObjectURL(blob);
      docUrlsRef.current.push(url);
      setDocStates((prev) => ({ ...prev, [doc.publicId]: { status: 'loaded', url } }));
    } catch (e) {
      if (openIdRef.current !== publicId) return;
      setDocStates((prev) => ({
        ...prev,
        [doc.publicId]: { status: 'error', message: e instanceof ApiError ? e.message : 'Document fetch failed' },
      }));
    }
  };

  // Opening a submission = K2 pick server-side; each document GET = logged VIEW.
  const open = async (publicId: string) => {
    setSelected(publicId);
    setAttested(false);
    setReason('');
    // Clear the previous submission up front: no stale name/docs while this
    // one loads, and the old blob URLs are revoked instead of leaked.
    openIdRef.current = publicId;
    revokeDocUrls();
    setDocStates({});
    setDetail(null);
    try {
      const d = await api.get<Detail>(`/admin/kyc/${publicId}`);
      if (openIdRef.current !== publicId) return;
      setDetail(d);
      setDocStates(
        Object.fromEntries(
          d.submission.documents.map((doc): [string, DocState] => [doc.publicId, { status: 'loading' }]),
        ),
      );
      for (const doc of d.submission.documents) {
        await loadDoc(publicId, doc);
      }
      setError(null);
    } catch (e) {
      if (openIdRef.current !== publicId) return;
      setDetail(null);
      setError(e instanceof ApiError ? e.message : 'Failed to open the submission');
    }
  };

  const decide = async (decision: 'VERIFIED' | 'REJECTED') => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await api.post(`/admin/kyc/${selected}/decision`, {
        decision,
        idNumberMatched: attested,
        ...(decision === 'REJECTED' ? { reason: reason.trim() } : {}),
      });
      setSelected(null);
      setDetail(null);
      await loadQueue();
      toast.success(decision === 'VERIFIED' ? 'Submission verified' : 'Submission rejected', `Account ${selected}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Decision failed');
    } finally {
      setBusy(false);
    }
  };

  if (error && !queue) {
    return (
      <section>
        <ErrorState message={error} onRetry={() => void loadQueue()} />
      </section>
    );
  }
  if (!queue) return <LoadingState label="Loading the KYC queue…" />;

  return (
    <section>
      <ErrorBanner error={error} />
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 260 }}>
          <p className="muted">{queue.length} waiting (oldest first)</p>
          {queue.length === 0 ? (
            <EmptyState title="Queue is empty" hint="Nothing to review right now — new submissions land here." />
          ) : null}
          {queue.map((item) => (
            <button
              key={item.submission.publicId}
              type="button"
              className={item.submission.publicId === selected ? 'nav active' : 'nav'}
              style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 6 }}
              onClick={() => void open(item.submission.publicId)}
            >
              <strong>{item.applicantName}</strong> · {item.account.role} · {item.submission.idType}{' '}
              {item.submission.idNumberMasked}
              <br />
              <span className="muted">
                {item.submission.status} · waiting {item.waitingHours}h · attempt {item.submission.attempts}/
                {item.submission.maxAttempts}
              </span>
            </button>
          ))}
        </div>

        <div style={{ flex: 2, minWidth: 300 }}>
          {!detail ? (
            <p className="muted">Pick a submission on the left to start review (opens it and logs the pick).</p>
          ) : (
            <Card>
              <div className="row-between">
                <h2 style={{ margin: 0 }}>{detail.applicantName}</h2>
                <StatusPill tone={statusTone(detail.submission.status)}>
                  {detail.submission.status}
                </StatusPill>
              </div>
              <p className="muted">
                {detail.account.phoneMasked} · {detail.account.role} · ID {detail.submission.idType}{' '}
                {detail.submission.idNumberMasked} (masked; number was verified against the documents at upload)
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {detail.submission.documents.map((doc) => {
                  const docState = docStates[doc.publicId];
                  return (
                    <figure key={doc.publicId} style={{ margin: 0 }}>
                      {docState?.status === 'loaded' ? (
                        <img
                          src={docState.url}
                          alt={doc.docType}
                          style={{ maxWidth: 220, maxHeight: 160, border: '1px solid var(--border)', borderRadius: 8 }}
                        />
                      ) : docState?.status === 'error' ? (
                        <div style={{ maxWidth: 220 }}>
                          <p className="alert-box" role="alert">
                            {doc.docType}: {docState.message}
                          </p>
                          <Button size="sm" onClick={() => void loadDoc(detail.submission.publicId, doc)}>
                            Retry
                          </Button>
                        </div>
                      ) : (
                        <span className="pill">loading {doc.docType}…</span>
                      )}
                      <figcaption className="muted">{doc.docType}</figcaption>
                    </figure>
                  );
                })}
                {detail.submission.documents.length === 0 ? <p>No documents.</p> : null}
              </div>

              <label style={{ display: 'block', margin: '12px 0' }}>
                <input type="checkbox" checked={attested} onChange={(e) => setAttested(e.target.checked)} /> I
                viewed the documents above and the ID number matches
              </label>
              <Button
                variant="primary"
                disabled={!attested || busy || detail.submission.status === 'VERIFIED'}
                onClick={() => void decide('VERIFIED')}
              >
                {busy ? 'Saving…' : 'Approve (VERIFIED)'}
              </Button>

              <label className="field-label" htmlFor="kyc-reject-reason">
                Rejection reason (required, min 5 chars)
              </label>
              <input
                id="kyc-reject-reason"
                className="full"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Photo does not match the ID document"
              />
              <Button
                variant="danger"
                disabled={reason.trim().length < 5 || busy || detail.submission.status === 'REJECTED'}
                onClick={() => void decide('REJECTED')}
              >
                Reject (REJECTED)
              </Button>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------- shell

function HealthTile(): ReactElement {
  const [state, setState] = useState<{ kind: 'loading' } | { kind: 'ok'; status: string } | { kind: 'error'; message: string }>({ kind: 'loading' });
  useEffect(() => {
    let cancelled = false;
    const check = () => {
      api
        .get<{ status: string }>('/health')
        .then((data) => !cancelled && setState({ kind: 'ok', status: data.status }))
        .catch((e: unknown) => {
          if (cancelled) return;
          setState({ kind: 'error', message: e instanceof ApiError ? e.message : 'Unexpected error' });
        });
    };
    check();
    const timer = window.setInterval(check, 60_000); // keep the tile honest without a manual refresh
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);
  if (state.kind === 'loading') return <span className="pill">API: checking…</span>;
  if (state.kind === 'error') return <span className="pill error">API: {state.message}</span>;
  return <span className="pill ok">API: {state.status} · admin console</span>;
}

export function App(): ReactElement {
  const [tokens, setTokensState] = useState<Tokens | null>(getTokens());
  const [page, setPage] = useState<PageId>('dashboard');
  const [checking, setChecking] = useState<boolean>(() => getTokens() !== null);

  // A stale or non-admin session left in localStorage must never hide the
  // sign-in (it would silently 403 every call). Verify once, then drop it.
  useEffect(() => {
    if (!tokens) return;
    let cancelled = false;
    api
      .get<{ account: { role: string | null } }>('/me')
      .then((me) => {
        if (!cancelled && me.account.role !== 'admin') {
          setTokens(null);
          setTokensState(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTokens(null);
          setTokensState(null);
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tokens]);

  if (!tokens) {
    return <ConsoleSignIn onLogin={(t) => setTokensState(t)} />;
  }
  if (checking) {
    return (
      <div className="shell">
        <main className="content" style={{ maxWidth: 440, margin: '0 auto' }}>
          <p className="muted">Opening your console…</p>
        </main>
      </div>
    );
  }

  const current = NAV.find((n) => n.id === page)!;
  const logout = () => {
    // Best-effort server-side revoke first: POST /auth/logout kills the
    // refresh token server-side (it would otherwise stay valid ~30 days).
    // Failures are ignored — the local session must clear regardless.
    const tokens = getTokens();
    if (tokens) void api.post('/auth/logout', { refreshToken: tokens.refreshToken }).catch(() => undefined);
    setTokens(null);
    setTokensState(null);
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <strong>SWON</strong>
          <span>Admin</span>
        </div>
        <nav>
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === page ? 'nav active' : 'nav'}
              onClick={() => setPage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <HealthTile />
          <button type="button" className="nav" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="content">
        <header>
          <h1>{current.label}</h1>
          <p className="muted">{current.hint}</p>
        </header>
        {page === 'dashboard' ? (
          <DashboardPage />
        ) : page === 'kyc' ? (
          <KycQueuePage />
        ) : page === 'users' ? (
          <UsersPage />
        ) : page === 'jobs' ? (
          <JobsPage />
        ) : page === 'complaints' ? (
          <ComplaintsPage />
        ) : page === 'payments' ? (
          <PaymentsPage />
        ) : page === 'config' ? (
          <ConfigPage />
        ) : page === 'audit' ? (
          <AuditPage />
        ) : (
          <section className="placeholder">
            <p>No page for this id.</p>
          </section>
        )}
      </main>
    </div>
  );
}
