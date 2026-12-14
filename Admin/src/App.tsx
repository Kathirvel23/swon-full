import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';

import { ApiError, api, getTokens, onAuthLost, setTokens, type Tokens } from './api';
import { NAV_EVENT, ensureUrl, navigateTo, parseLocation, type AdminPageId, type AppRoute } from './lib/router';
import { GrowthPage, TrustPage, AnnouncementsPage, CommandPalette } from './ops-pages';
import { useToast } from './components/Toast';
import { FinancePhase2Page } from './FinancePhase2';
import { Button, Card, EmptyState, ErrorBanner, ErrorState, LoadingState, StatusPill, statusTone } from './ui';
import {
  AuditPage,
  ConfigPage,
  ComplaintsPage,
  DashboardPage,
  JobsPage,
  PaymentsPage,
  RoleChangesPage,
  UsersPage,
} from './pages';

/**
 * Admin shell + Wave 2 pages:
 * - Login: phone → OTP → tokens (role must be 'admin', #4 CONFIRMED), silent refresh.
 * - KYC queue: real /admin/kyc data — pick (K2), logged document views (bytes
 *   via authed blob), decide (K3/K4) with the view attestation + reject reason.
 * Every other page stays an explicit placeholder (never fabricate data).
 */

type PageId = AdminPageId;

type NavItem = { id: PageId; label: string; hint: string; icon: string; badge?: 'pendingKyc' | 'openComplaints' | 'heldEarnings' | 'hiddenJobs' | 'openJobs' };

/** Grouped so the rail reads monitor → act → verify → money → system. */
const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Monitor',
    items: [
      { id: 'dashboard', label: 'Dashboard', hint: 'Live queues & day counters', icon: '▦' },
      { id: 'growth', label: 'Growth', hint: 'Money in/out, signups, city & category mix (read-only)', icon: '↗' },
      { id: 'audit', label: 'Audit view', hint: 'append-only trail, before/after JSON', icon: '☰' },
    ],
  },
  {
    label: 'Act',
    items: [
      { id: 'users', label: 'Users', hint: 'Search, sanctions (warn/suspend/ban), sessions, delete', icon: '◍' },
      { id: 'trust', label: 'Trust desk', hint: 'Low ratings, repeat no-shows, dead referrals', icon: '⚠' },
      { id: 'roles', label: 'Role changes', hint: 'Switch-role requests: approve (role flips) or reject', icon: '⇄' },
      { id: 'jobs', label: 'Jobs moderation', hint: 'Hide/restore any job, with reason', icon: '▤', badge: 'openJobs' },
      { id: 'complaints', label: 'Complaints', hint: 'Case work: status moves + outcomes (M7)', icon: '⚑', badge: 'openComplaints' },
    ],
  },
  {
    label: 'Verify',
    items: [
      { id: 'kyc', label: 'KYC queue', hint: 'Review → verify/reject, document access audited', icon: '◫', badge: 'pendingKyc' },
      { id: 'hirers', label: 'Hirer verification', hint: 'MSME (Udyam) review before a hirer can publish', icon: '◈' },
    ],
  },
  {
    label: 'Money',
    items: [
      { id: 'payments', label: 'Payments oversight', hint: 'Payout queue, holds/releases, corrections', icon: '₹', badge: 'heldEarnings' },
      { id: 'finance', label: 'Ledger & reconciliation', hint: 'Double-entry ledger, settlement import, exceptions', icon: '∑' },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'announce', label: 'Announcements', hint: 'In-app broadcast to all / a city / a role', icon: '✉' },
      { id: 'config', label: 'Config & flags', hint: 'platform_config + match weights (sum = 1)', icon: '⚙' },
    ],
  },
];

const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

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
  // `||` not `??`: the deployed config.js ships an empty string when the server
  // has not set the number, and an empty string must fall through to the build
  // env instead of counting as "configured".
  (
    (typeof window !== 'undefined'
      ? (window as unknown as { __ADMIN_PHONE__?: string }).__ADMIN_PHONE__
      : undefined) ||
    (import.meta.env.VITE_ADMIN_PHONE as string | undefined) ||
    ''
  ).trim();

type OtpChallenge = {
  challengeId: string;
  cooldownSec: number;
  expiresSec: number;
  devCode?: string;
  /** Server-built mask, e.g. "+91 8*******11" — the dialog never sees the full number. */
  maskedPhone?: string;
  channel?: 'sms' | 'whatsapp';
  /** Digits the server generated (OTP_LENGTH=4 on our servers): sizes the field. */
  codeLength?: number;
};

/** Same mask the server builds (crypto.ts maskPhoneDisplay); used before the reply lands. */
const maskPhone = (phone: string): string => {
  const d = phone.replace(/\D/g, '');
  const n = d.length > 10 ? d.slice(-10) : d;
  return n.length === 10 ? `+91 ${n[0]}${'*'.repeat(7)}${n.slice(-2)}` : '+91 8*******11';
};

const signInError = (e: unknown): string =>
  e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Sign-in failed';

/**
 * Opening the console now means an OTP VERIFICATION dialog: as soon as
 * admin.swon.in loads, the server sends a 4-digit code to the console number
 * over WhatsApp and this modal asks for it. The old silent sign-in is kept
 * ONLY as an explicit fallback shown when the WhatsApp send fails, so a
 * misconfigured vendor cannot lock the operator out.
 */
function ConsoleSignIn({ onLogin }: { onLogin: (tokens: Tokens) => void }): ReactElement {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [masked, setMasked] = useState(() => (ADMIN_PHONE ? maskPhone(ADMIN_PHONE) : '+91 8*******11'));
  const [digits, setDigits] = useState(4);
  const [canFallback, setCanFallback] = useState(false);
  const submittedRef = useRef('');

  /** Verify the code (or the devCode in OTP_SIM) and open the session. */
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

  /**
   * Emergency path only: nginx adds x-console-secret for this one endpoint.
   * Offered as a link inside the modal when the WhatsApp send failed — never
   * attempted on its own, because the OTP dialog is the front door now.
   */
  const signInSilently = useCallback(async (): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/auth/admin/console-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-requested-with': 'swon-admin' },
        body: '{}',
      });
      const payload = (await res.json().catch(() => ({}))) as {
        data?: { accessToken: string; refreshToken: string; account: Account };
        error?: { code?: string; message?: string };
      };
      if (!res.ok || !payload.data) {
        throw new ApiError(
          payload.error?.code ?? 'FETCH_FAILED',
          payload.error?.message ?? `Sign-in failed (${res.status})`,
        );
      }
      if (payload.data.account.role !== 'admin') {
        throw new Error('This account is not an admin on the server.');
      }
      const tokens = {
        accessToken: payload.data.accessToken,
        refreshToken: payload.data.refreshToken,
      };
      setTokens(tokens);
      onLogin(tokens);
      return true;
    } catch (e) {
      setError(signInError(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, [onLogin]);

  /** Send the code over WhatsApp (dev builds auto-verify via devCode). */
  const requestOtp = useCallback(async () => {
    setBusy(true);
    setError(null);
    setCode('');
    submittedRef.current = '';
    setChallengeId(null);
    setCanFallback(false);
    try {
      if (!ADMIN_PHONE) throw new Error('Console is not configured (missing VITE_ADMIN_PHONE).');
      const sent = await api.post<OtpChallenge>('/auth/otp/request', {
        phone: ADMIN_PHONE,
        channel: 'whatsapp',
      });
      if (sent.devCode) {
        await completeSignIn(sent.challengeId, sent.devCode);
        return;
      }
      if (sent.maskedPhone) setMasked(sent.maskedPhone);
      if (sent.codeLength && sent.codeLength >= 4 && sent.codeLength <= 8) setDigits(sent.codeLength);
      setChallengeId(sent.challengeId);
      setCooldown(sent.cooldownSec);
      // cooldownSec 0 = the server fell back to the break-glass path because the
      // vendor refused the send. Say so instead of pretending the code arrived.
      if (sent.cooldownSec === 0) {
        setError('The WhatsApp code could not be delivered (MSG91 refused the send). Retry in a minute, or ask ops to check WhatsApp OTP settings.');
      }
    } catch (e) {
      setError(signInError(e));
      setCanFallback(true); // vendor/config failure → offer the explicit fallback link
    } finally {
      setBusy(false);
    }
  }, [completeSignIn]);

  const verify = useCallback(
    async (candidate?: string) => {
      const otp = candidate ?? code;
      if (!challengeId || otp.length !== digits) return;
      setBusy(true);
      setError(null);
      try {
        await completeSignIn(challengeId, otp);
      } catch (e) {
        setError(signInError(e)); // wrong/expired code → visible message, field cleared
        setCode('');
        submittedRef.current = '';
      } finally {
        setBusy(false);
      }
    },
    [challengeId, code, digits, completeSignIn],
  );

  // The dialog IS the login: ask for a WhatsApp code the moment the console opens.
  const autoTried = useRef(false);
  useEffect(() => {
    if (autoTried.current) return;
    autoTried.current = true;
    void requestOtp();
  }, [requestOtp]);

  // Auto-submit once the field holds the full code (4 digits on our servers).
  useEffect(() => {
    if (!challengeId || busy || code.length !== digits) return;
    if (submittedRef.current === code) return;
    submittedRef.current = code;
    void verify(code);
  }, [challengeId, busy, code, digits, verify]);

  // Resend cooldown countdown (the server enforces the same OTP_COOLDOWN window).
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => Math.max(c - 1, 0)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const sent = challengeId !== null;

  return (
    <div className="otp-backdrop">
      <div className="otp-modal" role="dialog" aria-modal="true" aria-labelledby="otp-title">
        <div className="otp-brand">
          <span className="otp-brand-mark" aria-hidden="true" />
          SWON <span className="otp-brand-sub">Admin</span>
        </div>
        <h2 id="otp-title" className="otp-title">
          OTP VERIFICATION
        </h2>
        <p className="otp-lead">
          {sent ? (
            <>
              OTP sent to <strong className="otp-phone">{masked}</strong> on WhatsApp. Enter the{' '}
              {digits}-digit code below.
            </>
          ) : busy ? (
            <>
              Sending OTP to <strong className="otp-phone">{masked}</strong> on WhatsApp…
            </>
          ) : (
            <>
              OTP will be sent to <strong className="otp-phone">{masked}</strong> on WhatsApp.
            </>
          )}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verify();
          }}
        >
          <input
            id="otp-code"
            className="otp-input"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            maxLength={digits}
            autoFocus
            disabled={!sent || busy}
            value={code}
            placeholder={sent ? '•'.repeat(digits) : ''}
            aria-label={`${digits}-digit OTP`}
            onChange={(e) => {
              submittedRef.current = '';
              setCode(e.target.value.replace(/\D/g, '').slice(0, digits));
            }}
          />
          <ErrorBanner error={error} />
          <Button
            variant="primary"
            className="btn-block"
            type="submit"
            disabled={!sent || busy || code.length !== digits}
          >
            {busy ? (sent ? 'Verifying…' : 'Sending OTP…') : 'Verify OTP'}
          </Button>
        </form>
        <div className="otp-foot">
          <button
            type="button"
            className="link-btn"
            disabled={busy || cooldown > 0}
            onClick={() => void requestOtp()}
          >
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
          </button>
          {canFallback && !sent ? (
            <button
              type="button"
              className="link-btn"
              disabled={busy}
              onClick={() => void signInSilently()}
            >
              Use console sign-in instead
            </button>
          ) : null}
        </div>
      </div>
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
    documents: { publicId: string; docType: string; sizeBytes: number; mime: string; uploaded?: boolean }[];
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

/**
 * A queue row can exist with no bytes: the upload ticket creates the document
 * row before the PUT arrives, so a worker who abandoned the photo step leaves an
 * empty row behind. Newer backends send `uploaded`; older ones only have size.
 */
const ALL_DOC_TYPES = ['ID_FRONT', 'ID_BACK', 'SELFIE'] as const;

function hasStoredFile(doc: { uploaded?: boolean; sizeBytes: number }): boolean {
  return doc.uploaded ?? doc.sizeBytes > 0;
}

type DocState =
  | { status: 'loading' }
  | { status: 'loaded'; url: string }
  | { status: 'missing' }
  | { status: 'error'; message: string };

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
          d.submission.documents.map((doc): [string, DocState] => [
            doc.publicId,
            hasStoredFile(doc) ? { status: 'loading' } : { status: 'missing' },
          ]),
        ),
      );
      for (const doc of d.submission.documents) {
        if (!hasStoredFile(doc)) continue; // nothing stored — asking the API only yields a 404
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
                      ) : docState?.status === 'missing' ? (
                        <div style={{ maxWidth: 220 }}>
                          <p className="muted" style={{ margin: '0 0 4px' }}>
                            No photo uploaded
                          </p>
                          <span className="pill">nothing stored</span>
                        </div>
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

              {(() => {
                const stored = detail.submission.documents.filter(hasStoredFile);
                if (stored.length > 0) return null;
                return (
                  <p className="alert-box" role="status">
                    This worker never finished uploading their ID photos, so there is nothing to review.
                    Ask them to reopen the app and complete the photo step, then review again.
                  </p>
                );
              })()}
              {(() => {
                const missing = ALL_DOC_TYPES.filter(
                  (docType) => !detail.submission.documents.some((d) => d.docType === docType && hasStoredFile(d)),
                );
                if (missing.length === 0) return null;
                return (
                  <p className="alert-box" role="status">
                    Missing photos: {missing.join(', ')}. All three (front, back, selfie) are required before
                    this ID can be verified.
                  </p>
                );
              })()}
              <label style={{ display: 'block', margin: '12px 0' }}>
                <input
                  type="checkbox"
                  checked={attested}
                  disabled={!detail.submission.documents.some(hasStoredFile)}
                  onChange={(e) => setAttested(e.target.checked)}
                />{' '}
                I viewed the documents above and the ID number matches
              </label>
              <Button
                variant="primary"
                disabled={
                  !attested ||
                  busy ||
                  detail.submission.status === 'VERIFIED' ||
                  ALL_DOC_TYPES.some((docType) => !detail.submission.documents.some((d) => d.docType === docType && hasStoredFile(d)))
                }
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

// -------------------------------------------------------------- hirer msme

type HirerRow = {
  publicId: string;
  kind: string;
  status: string;
  orgName: string;
  city: string;
  contactName: string;
  udyamNumber?: string | null;
  submittedAt?: string | null;
};

/**
 * Hirer verification queue — the MSME twin of the KYC queue above.
 *
 * KYC for a hirer is the SAME account-level submission the KYC page reviews, so
 * this page only owns the Udyam check. Admins approve/reject by hand; the API
 * refuses a publish until both checks are VERIFIED.
 */
function HirersPage(): ReactElement {
  const toast = useToast();
  const [rows, setRows] = useState<HirerRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRows(await api.get<HirerRow[]>('/admin/employer-verification'));
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load the hirer queue');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (row: HirerRow, decision: 'APPROVE' | 'REJECT') => {
    setBusy(row.publicId);
    try {
      await api.post(`/admin/employer-verification/${row.publicId}/decision`, {
        decision,
        ...(decision === 'REJECT' ? { reason: reason.trim() } : {}),
      });
      toast.success(
        decision === 'APPROVE' ? 'Hirer MSME verified' : 'Hirer MSME rejected',
        `${row.orgName} · ${row.udyamNumber ?? row.publicId}`,
      );
      setReason('');
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Decision failed');
    } finally {
      setBusy(null);
    }
  };

  if (error && !rows) {
    return (
      <section>
        <ErrorState message={error} onRetry={() => void load()} />
      </section>
    );
  }
  if (!rows) return <LoadingState label="Loading the hirer queue…" />;

  return (
    <section>
      <ErrorBanner error={error} />
      <p className="muted">{rows.length} waiting (oldest first)</p>
      {rows.length === 0 ? (
        <EmptyState
          title="Queue is empty"
          hint="Udyam submissions land here. KYC for the same hirer is reviewed on the KYC queue page."
        />
      ) : null}

      {rows.map((row) => (
        <Card key={row.publicId}>
          <div className="row-between">
            <h2 style={{ margin: 0 }}>{row.orgName}</h2>
            <StatusPill tone={statusTone(row.status)}>{row.status}</StatusPill>
          </div>
          <p className="muted">
            {row.city} · {row.contactName} · {row.kind} · Udyam {row.udyamNumber ?? '—'}
            {row.submittedAt ? ` · submitted ${new Date(row.submittedAt).toLocaleString()}` : ''}
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <Button disabled={busy !== null} onClick={() => void decide(row, 'APPROVE')}>
              {busy === row.publicId ? 'Saving…' : 'Approve (VERIFIED)'}
            </Button>
            <label className="field-label" htmlFor={`msme-reason-${row.publicId}`}>
              Rejection reason (required, min 3 chars)
            </label>
            <input
              id={`msme-reason-${row.publicId}`}
              className="full"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Udyam number does not match the firm name"
            />
            <Button
              variant="danger"
              disabled={reason.trim().length < 3 || busy !== null}
              onClick={() => void decide(row, 'REJECT')}
            >
              Reject (REJECTED)
            </Button>
          </div>
        </Card>
      ))}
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
  const [route, setRoute] = useState<AppRoute>(() =>
    parseLocation(window.location.pathname, window.location.search),
  );
  const page = route.page;
  const [checking, setChecking] = useState<boolean>(() => getTokens() !== null);
  const [collapsed, setCollapsed] = useState<boolean>(() => localStorage.getItem('swon.nav.collapsed') === '1');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [dense, setDense] = useState<boolean>(() => localStorage.getItem('swon.dense') === '1');
  const [stats, setStats] = useState<Record<string, number> | null>(null);

  // A session cleared inside the API client (expired/revoked token) must drop
  // the shell to the sign-in screen, which signs back in silently. Without
  // this the shell kept its in-memory token and every page showed
  // "UNAUTHENTICATED: Missing access token" until a manual reload.
  useEffect(() => {
    onAuthLost(() => setTokensState(null));
    return () => onAuthLost(null);
  }, []);

  // The URL is the source of truth for which page shows: popstate covers
  // Back/Forward, NAV_EVENT covers clicks inside the app (pushState alone never
  // fires popstate). ensureUrl() makes a reload of "/" keep the current page.
  useEffect(() => {
    ensureUrl(parseLocation(window.location.pathname, window.location.search));
    const sync = (): void => setRoute(parseLocation(window.location.pathname, window.location.search));
    window.addEventListener('popstate', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  // Queue counts on the rail stay fresh without a manual refresh.
  useEffect(() => {
    if (!tokens) return;
    let cancelled = false;
    const load = () =>
      api
        .get<Record<string, number>>('/admin/stats')
        .then((s) => !cancelled && setStats(s))
        .catch(() => undefined);
    void load();
    const timer = window.setInterval(load, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [tokens]);

  // Ctrl/⌘+K and "/" open the command palette from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Table density is a per-operator choice, not a per-page one.
  useEffect(() => {
    document.documentElement.classList.toggle('dense', dense);
    localStorage.setItem('swon.dense', dense ? '1' : '0');
  }, [dense]);

  const go = (id: string, prefill?: string): void => {
    navigateTo({ page: id as PageId, openId: null, status: null, query: prefill ?? null });
  };

  const toggleCollapsed = (): void => {
    setCollapsed((c) => {
      localStorage.setItem('swon.nav.collapsed', c ? '0' : '1');
      return !c;
    });
  };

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
      <aside className={collapsed ? 'sidebar collapsed' : 'sidebar'}>
        <div className="brand">
          <strong>SWON</strong>
          <span>Admin</span>
        </div>
        <nav>
          {NAV_GROUPS.map((group) => (
            <div className="side-group" key={group.label}>
              <span className="side-group-label">{group.label}</span>
              {group.items.map((item) => {
                const badgeValue = item.badge && stats ? stats[item.badge] : undefined;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={item.id === page ? 'nav active' : 'nav'}
                    title={item.hint}
                    onClick={() => go(item.id)}
                  >
                    <span className="nav-ico" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="nav-label">{item.label}</span>
                    {badgeValue ? (
                      <span className={item.badge === 'pendingKyc' || item.badge === 'openComplaints' ? 'side-badge warm' : 'side-badge'}>
                        {badgeValue}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <HealthTile />
          <button type="button" className="nav" onClick={logout}>
            <span className="nav-ico" aria-hidden="true">
              ⏻
            </span>
            <span className="nav-label">Sign out</span>
          </button>
          <button type="button" className="collapse-btn" onClick={toggleCollapsed} title="Collapse or expand the rail">
            {collapsed ? '»' : '« Collapse'}
          </button>
        </div>
      </aside>

      <main className="content">
        <header>
          <h1>{current.label}</h1>
          <p className="muted">{current.hint}</p>
        </header>

        <div className="topbar">
          <div className="searchbox">
            <span className="search-ico" aria-hidden="true">
              ⌕
            </span>
            <input
              readOnly
              value=""
              placeholder="Search users, jobs, pages…"
              onClick={() => setPaletteOpen(true)}
              onFocus={() => setPaletteOpen(true)}
              aria-label="Open the command palette"
            />
            <span className="kbd">Ctrl K</span>
          </div>
          <span className="env-badge">LIVE</span>
          <Button variant="ghost" size="sm" onClick={() => setDense((d) => !d)} title="Switch table density">
            {dense ? 'Comfortable' : 'Dense'}
          </Button>
        </div>

        {page === 'dashboard' ? (
          <DashboardPage />
        ) : page === 'growth' ? (
          <GrowthPage />
        ) : page === 'trust' ? (
          <TrustPage />
        ) : page === 'announce' ? (
          <AnnouncementsPage />
        ) : page === 'kyc' ? (
          <KycQueuePage />
        ) : page === 'hirers' ? (
          <HirersPage />
        ) : page === 'users' ? (
          <UsersPage openId={route.openId} initialQuery={route.query} />
        ) : page === 'roles' ? (
          <RoleChangesPage />
        ) : page === 'jobs' ? (
          <JobsPage openId={route.openId} initialQuery={route.query} />
        ) : page === 'complaints' ? (
          <ComplaintsPage openId={route.openId} />
        ) : page === 'payments' ? (
          <PaymentsPage />
        ) : page === 'finance' ? (
          <FinancePhase2Page />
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

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        pages={NAV.map((n) => ({ id: n.id, label: n.label }))}
        onNavigate={(id, prefill) => go(id, prefill)}
        onOpenAccount={(_publicId, query) => go('users', query)}
      />
    </div>
  );
}
